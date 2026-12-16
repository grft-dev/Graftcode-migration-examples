# frozen_string_literal: true

require_relative 'hypertube_log_settings'
require_relative 'i_hypertube_logging'
require_relative 'async_log_sink'

module Hypertube
  module Utils
    module Logging
      class HypertubeLogger
        @listeners = [].freeze
        @listeners_mutex = Mutex.new
        @minimum_level = HypertubeLogSettings.minimum_level

        class << self
          def get_logger
            @logger ||= begin
              require_relative 'bridge_hypertube_logger'
              BridgeHypertubeLogger.instance
            end
          end

          def minimum_level
            @minimum_level
          end

          def minimum_level=(level)
            @minimum_level = level
          end

          def listeners
            @listeners_mutex.synchronize { @listeners }
          end

          def attach(listener)
            raise ArgumentError, 'listener' if listener.nil?

            @listeners_mutex.synchronize do
              return if @listeners.any? { |item| item.equal?(listener) }

              @listeners = (@listeners + [listener]).freeze
            end
          end

          def detach(listener = nil)
            @listeners_mutex.synchronize do
              @listeners = if listener.nil?
                             [].freeze
                           else
                             @listeners.reject { |item| item.equal?(listener) }.freeze
                           end
            end
          end

          def enabled?(level)
            return true if LogsLevel.at_least?(level, @minimum_level)

            listeners.any?(&:requested?)
          end

          def flush(timeout_sec = 5)
            return true unless HypertubeLogSettings.async?

            AsyncLogSink.flush(timeout_sec)
          end
        end
      end
    end
  end
end
