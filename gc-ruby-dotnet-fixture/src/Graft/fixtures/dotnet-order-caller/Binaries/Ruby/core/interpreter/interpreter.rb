require_relative '../protocol/command_serializer'
require_relative '../protocol/command_deserializer'
require_relative '../handler/handler'
require_relative '../../utils/command'
require_relative '../../utils/command_type'
require_relative '../../utils/runtime_name_handler'
require_relative '../../utils/logging/hypertube_logger'
require_relative '../../utils/logging/logs_command_resolver'
require_relative '../../utils/logging/logs_level'
require_relative '../../utils/abstractions/hypertube_broker'
require_relative '../../utils/abstractions/hypertube_call_context'
require_relative '../../utils/connection_type'
require_relative '../../utils/in_memory_connection_data'

module Hypertube
  module Core
    module Interpreter
      class Interpreter
        def self.execute(command, connection_data)
          logger = Hypertube::Utils::Logging::HypertubeLogger.get_logger
          context = Hypertube::Utils::Abstractions::HypertubeCallContext.new
          command_to_report = Hypertube::Utils::Logging::LogsCommandResolver.resolve_for_invoke(command)
          logged_type = command_type_label(command_to_report.command_type)
          logged_runtime = runtime_label(command_to_report.runtime_name)

          begin
            Hypertube::Utils::Abstractions::HypertubeBroker.on_execute(context, command, connection_data)

            begin
              logger.log_with_level(
                Hypertube::Utils::Logging::LogsLevel::INFO,
                'Hypertube invoking {CommandType} on the {RuntimeName} runtime',
                logged_type,
                logged_runtime
              )
              log_debug(logger, 'Command sent from calling side', command)

              message_byte_array = Hypertube::Core::Protocol::CommandSerializer.serialize(command, connection_data)
              case connection_data.connection_type
              when Hypertube::Utils::ConnectionType::WEB_SOCKET
                require_relative '../web_socket_client/web_socket_client'
                response_byte_array = Hypertube::Core::WebSocketClient::WebSocketClient.send_message(connection_data, message_byte_array)
              when Hypertube::Utils::ConnectionType::HTTP2
                require_relative '../http2_client/http2_client'
                response_byte_array = Hypertube::Core::Http2Client::Http2Client.send_message(connection_data, message_byte_array)
              else
                if connection_data.get_headers.length.positive?
                  context_metadata_payload = build_context_metadata_payload(command, connection_data)
                  command = Hypertube::Utils::Command.new(
                    command.runtime_name,
                    Hypertube::Utils::CommandType::CONTEXT_METADATA,
                    [context_metadata_payload, command]
                  )
                  message_byte_array = Hypertube::Core::Protocol::CommandSerializer.serialize(command, connection_data)
                end
                if command.runtime_name == Hypertube::Utils::RuntimeNameHt::RUBY &&
                   connection_data.connection_type == Hypertube::Utils::ConnectionType::IN_MEMORY
                  require_relative '../receiver/receiver'
                  response_byte_array = Hypertube::Core::Receiver::Receiver.send_command(message_byte_array)[1]
                else
                  require_relative '../transmitter/transmitter'
                  response_byte_array = Hypertube::Core::Transmitter::Transmitter.send_command(
                    message_byte_array,
                    message_byte_array.length,
                    connection_data.get_config
                  )
                end
              end

              response_command = Hypertube::Core::Protocol::CommandDeserializer.deserialize(response_byte_array)
              log_debug(logger, 'Command received on calling side', response_command)

              response_type = command_type_label(response_command.command_type)
              logger.log_with_level(
                Hypertube::Utils::Logging::LogsLevel::INFO,
                'Hypertube completed {CommandType} on the {RuntimeName} runtime with a {ResponseType} response',
                logged_type,
                logged_runtime,
                response_type
              )

              Hypertube::Utils::Abstractions::HypertubeBroker.on_response(context, response_command)

              response_command
            rescue StandardError => e
              logger.log_exception(
                e,
                'Hypertube failed invoking {CommandType} on the {RuntimeName} runtime',
                logged_type,
                runtime_label(command.runtime_name)
              )
              Hypertube::Utils::Abstractions::HypertubeBroker.on_invocation_error(context, e)
              raise
            end
          ensure
            context.close
          end
        end

        def self.process(byte_array)
          received_command = Hypertube::Core::Protocol::CommandDeserializer.deserialize(byte_array)
          logger = Hypertube::Utils::Logging::HypertubeLogger.get_logger
          context = Hypertube::Utils::Abstractions::HypertubeCallContext.new
          command_to_report = Hypertube::Utils::Logging::LogsCommandResolver.resolve_for_handle(received_command)
          logged_type = command_type_label(command_to_report.command_type)
          logged_runtime = runtime_label(command_to_report.runtime_name)

          begin
            Hypertube::Utils::Abstractions::HypertubeBroker.on_process(context, received_command)

            log_debug(logger, 'Command received on called side', received_command)

            begin
              logger.log_with_level(
                Hypertube::Utils::Logging::LogsLevel::INFO,
                'Hypertube handling {CommandType} on the {RuntimeName} runtime',
                logged_type,
                logged_runtime
              )

              response_command = Hypertube::Core::Handler::Handler.handle_command(received_command)
              log_debug(logger, 'Response sent from called side', response_command)

              logger.log_with_level(
                Hypertube::Utils::Logging::LogsLevel::INFO,
                'Hypertube handled {CommandType} on the {RuntimeName} runtime',
                logged_type,
                logged_runtime
              )

              Hypertube::Utils::Abstractions::HypertubeBroker.on_processed(context, response_command)

              response_command
            rescue StandardError => e
              logger.log_exception(
                e,
                'Hypertube failed handling {CommandType} on the {RuntimeName} runtime',
                logged_type,
                logged_runtime
              )
              Hypertube::Utils::Abstractions::HypertubeBroker.on_handling_error(context, e)
              raise
            end
          ensure
            context.close
          end
        end

        def self.build_context_metadata_payload(command, connection_data)
          metadata_payload = []
          headers = connection_data.get_headers

          headers.each do |key, value|
            metadata_payload << key
            metadata_payload << value
          end

          Hypertube::Utils::Command.new(command.runtime_name, Hypertube::Utils::CommandType::ARRAY, metadata_payload)
        end

        def self.log_debug(logger, message, details)
          return unless debug_mode?

          logger.log_with_level(
            Hypertube::Utils::Logging::LogsLevel::DEBUG,
            '{Message} {Details}',
            message,
            details.to_s
          )
        end
        private_class_method :log_debug

        def self.debug_mode?
          ENV['HYPERTUBE_DEBUG']&.casecmp('true')&.zero?
        end
        private_class_method :debug_mode?

        def self.runtime_label(runtime_name)
          Hypertube::Utils::RuntimeNameHandler.get_name(runtime_name).capitalize
        end
        private_class_method :runtime_label

        def self.command_type_label(command_type)
          Hypertube::Utils::CommandType.get_name(command_type)
        end
        private_class_method :command_type_label
      end
    end
  end
end
