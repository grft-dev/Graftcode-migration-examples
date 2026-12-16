# frozen_string_literal: true

require_relative 'logs_message_template'
require_relative 'log_line_formatter'

module Hypertube
  module Utils
    module Logging
      class LogEntry
        def initialize(level, template, args, exception, rendered)
          @level = level
          @template = template
          @args = args&.dup
          @exception = exception
          @rendered = rendered
        end

        def append_to(buffer)
          message = @rendered || LogsMessageTemplate.render(
            @template || @exception&.message.to_s,
            @args,
            nil
          )
          LogLineFormatter.append(buffer, @level, message, @exception)
        end
      end
    end
  end
end
