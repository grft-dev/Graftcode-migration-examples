# frozen_string_literal: true

require_relative 'logs_level'

module Hypertube
  module Utils
    module Logging
      module IHypertubeLogger
        def log(message_template, *args)
          log_with_level(LogsLevel::INFO, message_template, *args)
        end

        def log_with_level(level, message_template, *args)
          raise NotImplementedError
        end

        def log_exception(exception, message_template = nil, *args)
          raise NotImplementedError
        end
      end
    end
  end
end
