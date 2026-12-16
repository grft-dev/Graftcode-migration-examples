# frozen_string_literal: true

module Hypertube
  module Utils
    module Logging
      class LogsRedactor
        PLACEHOLDER = '[REDACTED]'

        SENSITIVE_KEY_MARKERS = %w[
          authorization auth-token authtoken access-token accesstoken id-token idtoken
          refresh-token refreshtoken bearer jwt password passwd pwd secret apikey api-key api_key
          accesskey access-key sharedaccesskey sharedaccesskeyname connectionstring connection-string
          connstring connstr credential cookie x-api-key sas-token sastoken signature privatekey
          private-key client-secret clientsecret
        ].freeze

        SENSITIVE_VALUE_MARKERS = %w[
          sharedaccesskey= accountkey= password= pwd= accesskey= endpoint=sb:// accountendpoint=
          usersecretsid x-amz- aws_secret
        ].freeze

        BEARER_PREFIX = 'Bearer '

        class << self
          def redact_target(target)
            return target if target.nil? || target.empty?

            scheme_index = target.index('://')
            search_start = scheme_index ? scheme_index + 3 : 0
            at_index = target.index('@', search_start)
            return target if at_index.nil? || at_index <= search_start

            if scheme_index
              target[0, scheme_index + 3] + target[(at_index + 1)..]
            else
              target[(at_index + 1)..]
            end
          end

          def sensitive_key?(key)
            !key.nil? && !key.empty? && sensitive_key_slice?(key, 0, key.length)
          end

          def sensitive_key_slice?(source, start, length)
            slice = source[start, length]
            return false if slice.nil? || slice.empty?

            down = slice.downcase
            SENSITIVE_KEY_MARKERS.any? { |marker| down.include?(marker) }
          end

          def redact_value(key_or_value, value = nil)
            if value.nil?
              return redact_value_only(key_or_value)
            end

            return value if value.empty?
            return PLACEHOLDER if sensitive_key?(key_or_value)

            redact_value_only(value)
          end

          def redact_value_only(value)
            return value if value.nil? || value.empty?
            return PLACEHOLDER if looks_like_jwt?(value) || looks_like_bearer?(value)
            return PLACEHOLDER if SENSITIVE_VALUE_MARKERS.any? { |m| value.downcase.include?(m.downcase) }

            value
          end

          def redact_body(body)
            return body if body.nil? || body.empty?

            out = nil
            index = 0
            copied_up_to = 0

            while index < body.length
              token_length = measure_sensitive_token(body, index)
              if token_length <= 0
                index += 1
                next
              end

              out ||= +''
              out << body[copied_up_to, index - copied_up_to] << PLACEHOLDER
              index += token_length
              copied_up_to = index
            end

            return body if out.nil?

            out << body[copied_up_to..]
          end

          private

          def looks_like_jwt?(value)
            value.start_with?('eyJ') && value.count('.') == 2 && value.length > 20
          end

          def looks_like_bearer?(value)
            value.length > BEARER_PREFIX.length + 8 &&
              value[0, BEARER_PREFIX.length].casecmp?(BEARER_PREFIX)
          end

          def token_boundary?(char)
            !char.match?(/[[:alnum:].\-_]/)
          end

          def measure_sensitive_token(value, start)
            return 0 if start.positive? && !token_boundary?(value[start - 1])

            bearer = measure_bearer_token(value, start)
            return bearer if bearer.positive?

            measure_jwt(value, start)
          end

          def measure_bearer_token(value, start)
            return 0 unless value[start, BEARER_PREFIX.length]&.casecmp?(BEARER_PREFIX)

            ending = start + BEARER_PREFIX.length
            ending += 1 while ending < value.length && !token_boundary?(value[ending])

            length = ending - start
            length > BEARER_PREFIX.length + 8 ? length : 0
          end

          def measure_jwt(value, start)
            return 0 unless value[start, 3] == 'eyJ'

            ending = start
            dots = 0
            while ending < value.length && !token_boundary?(value[ending])
              dots += 1 if value[ending] == '.'
              ending += 1
            end

            length = ending - start
            dots == 2 && length > 20 ? length : 0
          end
        end
      end
    end
  end
end
