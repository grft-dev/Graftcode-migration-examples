# frozen_string_literal: true

require_relative 'hypertube_log_settings'
require_relative 'logs_level'
require_relative 'log_line_formatter'
require_relative 'log_entry'

module Hypertube
  module Utils
    module Logging
      class AsyncLogSink
        FLUSH_INTERVAL_SEC = 0.1
        MAX_BATCH_SIZE = 1024
        MAX_RETAINED_BATCH_CHARS = 256 * 1024

        @queue = Queue.new
        @stats_mutex = Mutex.new
        @wake = ConditionVariable.new
        @queued = 0
        @dropped = 0
        @enqueued_count = 0
        @written_count = 0
        @failures = 0
        @writer_parked = false
        @writer_started = false
        @exit_hook_installed = false

        class << self
          def enqueue(entry)
            ensure_writer!

            @stats_mutex.synchronize do
              if @queued + 1 > HypertubeLogSettings.queue_capacity
                @dropped += 1
                return false
              end
              @queued += 1
              @enqueued_count += 1
            end

            @queue << entry

            @stats_mutex.synchronize do
              @wake.signal if @writer_parked
            end
            true
          end

          def flush(timeout_sec)
            deadline = Process.clock_gettime(Process::CLOCK_MONOTONIC) + timeout_sec
            target = @stats_mutex.synchronize { @enqueued_count }

            loop do
              written = @stats_mutex.synchronize { @written_count }
              return true if written >= target
              return false if Process.clock_gettime(Process::CLOCK_MONOTONIC) >= deadline

              @stats_mutex.synchronize do
                @wake.signal if @writer_parked
              end
              Thread.pass
            end
          end

          def failure_count
            @stats_mutex.synchronize { @failures }
          end

          private

          def ensure_writer!
            return if @writer_started

            @stats_mutex.synchronize do
              return if @writer_started

              Thread.new { writer_loop }.tap do |thread|
                thread.name = 'hypertube-log-writer' if thread.respond_to?(:name=)
                thread.abort_on_exception = false
              end
              @writer_started = true
              install_exit_hook unless @exit_hook_installed
            end
          end

          def install_exit_hook
            @exit_hook_installed = true
            at_exit { flush(2) }
          end

          def writer_loop
            batch = +''
            loop do
              begin
                drained = drain_once(batch)
                park if drained.zero?
              rescue StandardError => e
                batch.clear
                report_failure(e)
                sleep(FLUSH_INTERVAL_SEC)
              end
            end
          end

          def drain_once(batch)
            batch.clear
            batch = +'' if batch.bytesize > MAX_RETAINED_BATCH_CHARS

            dropped_now = @stats_mutex.synchronize do
              value = @dropped
              @dropped = 0
              value
            end

            if dropped_now.positive?
              LogLineFormatter.append(
                batch,
                LogsLevel::WARNING,
                "Hypertube log queue overflowed, dropped #{dropped_now} messages",
                nil
              )
              batch << "\n"
            end

            count = 0
            while count < MAX_BATCH_SIZE
              begin
                entry = @queue.pop(true)
              rescue ThreadError
                break
              end

              @stats_mutex.synchronize { @queued -= 1 }
              entry.append_to(batch)
              batch << "\n"
              count += 1
            end

            if batch.length.positive?
              $stdout.write(batch)
              $stdout.flush
            end

            @stats_mutex.synchronize { @written_count += count } if count.positive?
            count
          end

          def park
            @stats_mutex.synchronize do
              @writer_parked = true
              @wake.wait(@stats_mutex, FLUSH_INTERVAL_SEC) if @queue.empty?
              @writer_parked = false
            end
          end

          def report_failure(exception)
            @stats_mutex.synchronize do
              @failures += 1
              return if @failures > 1
            end

            warn "[Graftcode:Error] hypertube log writer failed, messages may be lost: #{exception}"
          rescue StandardError
            nil
          end
        end
      end
    end
  end
end
