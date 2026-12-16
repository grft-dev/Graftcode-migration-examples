# frozen_string_literal: true

require_relative 'logs_redactor'

module Hypertube
  module Utils
    module Logging
      class LogsMessageTemplate
        class << self
          def render(template, args, properties = nil)
            return template if args.nil? || args.empty?
            return template if template.nil? || template.empty?

            args = args.dup
            buffer = +''
            arg_index = 0
            i = 0

            while i < template.length
              char = template[i]

              if (char == '{' || char == '}') && i + 1 < template.length && template[i + 1] == char
                buffer << char
                i += 2
                next
              end

              if char != '{'
                buffer << char
                i += 1
                next
              end

              closing = template.index('}', i + 1)
              if closing.nil? || arg_index >= args.length
                buffer << char
                i += 1
                next
              end

              name_start, name_len = placeholder_name(template, i + 1, closing)
              value = format_arg(args[arg_index])
              arg_index += 1

              if name_len.positive? && !value.nil? && !value.empty? &&
                 LogsRedactor.sensitive_key_slice?(template, name_start, name_len)
                value = LogsRedactor::PLACEHOLDER
              else
                value = LogsRedactor.redact_value_only(value) || ''
              end

              buffer << value

              if properties && name_len.positive?
                properties[template[name_start, name_len]] = value
              end

              i = closing + 1
            end

            if properties
              while arg_index < args.length
                formatted = LogsRedactor.redact_value_only(format_arg(args[arg_index])) || ''
                properties["arg#{arg_index}"] = formatted
                arg_index += 1
              end
            end

            buffer
          end

          private

          def format_arg(value)
            return nil if value.nil?

            value.to_s
          rescue StandardError
            value.class.name
          end

          def placeholder_name(template, start, ending)
            name_end = ending
            (start...ending).each do |scan|
              char = template[scan]
              if char == ',' || char == ':'
                name_end = scan
                break
              end
            end

            while start < name_end && template[start].match?(/\s/)
              start += 1
            end
            while name_end > start && template[name_end - 1].match?(/\s/)
              name_end -= 1
            end

            [start, name_end - start]
          end
        end
      end
    end
  end
end
