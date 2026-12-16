# frozen_string_literal: true

require_relative '../command'
require_relative '../command_type'

module Hypertube
  module Utils
    module Logging
      class LogsCommandResolver
        class << self
          def resolve_for_invoke(command)
            if command.command_type == Hypertube::Utils::CommandType::PASS_BY_VALUE &&
               command.payload[0].is_a?(Hypertube::Utils::Command)
              command.payload[0]
            else
              command
            end
          end

          def resolve_for_handle(command, headers = nil)
            reported = command
            wrapper_types = [
              Hypertube::Utils::CommandType::PLUGIN_WRAPPER,
              Hypertube::Utils::CommandType::CONTEXT_METADATA
            ]

            while reported.payload.length > 1 &&
                  reported.payload[1].is_a?(Hypertube::Utils::Command) &&
                  wrapper_types.include?(reported.command_type)
              if headers && reported.command_type == Hypertube::Utils::CommandType::CONTEXT_METADATA
                read_headers(reported, headers)
              end
              reported = reported.payload[1]
            end

            resolve_for_invoke(reported)
          end

          private

          def read_headers(metadata, headers)
            pairs = metadata.payload[0]
            return unless pairs.is_a?(Hypertube::Utils::Command)

            payload = pairs.payload
            i = 0
            while i + 1 < payload.length
              key = payload[i]
              value = payload[i + 1]
              headers[key] = value if key.is_a?(String) && value.is_a?(String)
              i += 2
            end
          end
        end
      end
    end
  end
end
