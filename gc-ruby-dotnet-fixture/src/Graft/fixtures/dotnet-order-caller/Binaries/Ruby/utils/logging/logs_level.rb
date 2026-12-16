# frozen_string_literal: true

module Hypertube
  module Utils
    module Logging
      module LogsLevel
        TRACE = 0
        DEBUG = 1
        INFO = 2
        WARNING = 3
        ERROR = 4
        OFF = 1_000_000_000

        NAME_BY_VALUE = {
          TRACE => 'Trace',
          DEBUG => 'Debug',
          INFO => 'Info',
          WARNING => 'Warning',
          ERROR => 'Error'
        }.freeze

        module_function

        def name_for(level)
          NAME_BY_VALUE.fetch(level) { 'Info' }
        end

        def parse(raw)
          return nil if raw.nil? || raw.strip.empty?

          token = raw.strip
          NAME_BY_VALUE.each do |value, label|
            return value if label.casecmp?(token)
          end
          nil
        end

        def at_least?(level, minimum)
          level != OFF && level >= minimum
        end
      end
    end
  end
end
