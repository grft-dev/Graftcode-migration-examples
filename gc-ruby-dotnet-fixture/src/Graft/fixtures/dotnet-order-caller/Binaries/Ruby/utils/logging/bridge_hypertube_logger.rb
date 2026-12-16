# frozen_string_literal: true

require_relative 'hypertube_log_settings'
require_relative 'hypertube_logger'
require_relative 'i_hypertube_logger'
require_relative 'logs_level'
require_relative 'logs_message_template'
require_relative 'log_line_formatter'
require_relative 'log_entry'
require_relative 'async_log_sink'

module Hypertube
  module Utils
    module Logging
      class BridgeHypertubeLogger
        include IHypertubeLogger

        @instance = new

        class << self
          def instance
            @instance
          end
        end

        private_class_method :new

        def log_with_level(level, message_template, *args)
          write(level, message_template, args, nil)
        end

        def log_exception(exception, message_template = nil, *args)
          write(LogsLevel::ERROR, message_template, args, exception)
        end

        private

        def write(level, message_template, args, exception)
          listeners = HypertubeLogger.listeners
          record_span_event = listeners.any?(&:requested?)
          write_to_console = LogsLevel.at_least?(level, HypertubeLogger.minimum_level)
          return unless record_span_event || write_to_console

          template = message_template || exception&.message.to_s || ''
          rendered = nil

          if record_span_event
            properties = {}
            rendered = LogsMessageTemplate.render(template, args, properties)
            listeners.each do |listener|
              next unless listener.requested?

              listener.on_log(level, rendered, properties, exception)
            end
          end

          return unless write_to_console

          if HypertubeLogSettings.async?
            AsyncLogSink.enqueue(LogEntry.new(level, template, args, exception, rendered))
          else
            rendered ||= LogsMessageTemplate.render(template, args, nil)
            $stdout.puts(LogLineFormatter.format(level, rendered, exception))
          end
        end
      end
    end
  end
end
