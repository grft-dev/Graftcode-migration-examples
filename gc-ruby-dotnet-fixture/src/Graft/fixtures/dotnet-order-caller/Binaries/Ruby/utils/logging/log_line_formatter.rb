# frozen_string_literal: true

require_relative 'logs_level'

module Hypertube
  module Utils
    module Logging
      class LogLineFormatter
        class << self
          def append(buffer, level, message, exception = nil)
            start = buffer.length
            buffer << "[Graftcode:#{LogsLevel.name_for(level)}] operationId=- parentSpanId=-"

            if message && !message.empty?
              buffer << ' ' << message
            end

            if exception
              buffer << " exception=#{exception.class.name.split('::').last}: #{exception.message}"
            end

            buffer.chop! while buffer.length > start && buffer[-1].match?(/\s/)
            buffer
          end

          def format(level, message, exception = nil)
            append(+'', level, message, exception)
          end
        end
      end
    end
  end
end
