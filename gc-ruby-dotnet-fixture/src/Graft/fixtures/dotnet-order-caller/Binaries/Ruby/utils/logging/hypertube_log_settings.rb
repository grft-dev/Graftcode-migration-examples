# frozen_string_literal: true

require_relative 'logs_level'

module Hypertube
  module Utils
    module Logging
      module HypertubeLogSettings
        MINIMUM_QUEUE_CAPACITY = 256
        DEFAULT_QUEUE_CAPACITY = 16_384

        module_function

        def minimum_level
          @minimum_level ||= read_minimum_level
        end

        def async?
          return @async unless @async.nil?

          @async = read_flag('HYPERTUBE_LOG_ASYNC', true)
        end

        def queue_capacity
          @queue_capacity ||= read_queue_capacity
        end

        def reset!
          @minimum_level = nil
          @async = nil
          @queue_capacity = nil
        end

        def read_minimum_level
          parsed = LogsLevel.parse(ENV['HYPERTUBE_LOG_LEVEL'])
          return parsed unless parsed.nil?

          debug = ENV['HYPERTUBE_DEBUG']&.casecmp('true')&.zero?
          debug ? LogsLevel::DEBUG : LogsLevel::WARNING
        end

        def read_queue_capacity
          raw = ENV['HYPERTUBE_LOG_QUEUE_CAPACITY']
          return DEFAULT_QUEUE_CAPACITY if raw.nil? || raw.strip.empty?

          parsed = Integer(raw, 10)
          parsed >= MINIMUM_QUEUE_CAPACITY ? parsed : DEFAULT_QUEUE_CAPACITY
        rescue ArgumentError
          DEFAULT_QUEUE_CAPACITY
        end

        def read_flag(name, default_value)
          value = ENV[name]
          return default_value if value.nil? || value.strip.empty?

          !value.strip.casecmp?('false') && value.strip != '0'
        end
      end
    end
  end
end
