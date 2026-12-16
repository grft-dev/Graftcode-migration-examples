# frozen_string_literal: true

require_relative 'i_hypertube_invocation'
require_relative 'i_hypertube_handling'
require_relative 'hypertube_call_context'

module Hypertube
  module Utils
    module Abstractions
      class HypertubeBroker
        @listeners = [].freeze
        @listeners_mutex = Mutex.new

        class << self
          def listeners
            @listeners_mutex.synchronize { @listeners }
          end

          def attach(listener)
            raise ArgumentError, 'listener' if listener.nil?

            @listeners_mutex.synchronize do
              return if @listeners.any? { |item| item.equal?(listener) }

              @listeners = (@listeners + [listener]).freeze
            end
          end

          def detach(listener = nil)
            @listeners_mutex.synchronize do
              @listeners = if listener.nil?
                             [].freeze
                           else
                             @listeners.reject { |item| item.equal?(listener) }.freeze
                           end
            end
          end

          def on_execute(context, command, connection_data)
            listeners.each do |listener|
              next unless listener.is_a?(IHypertubeInvocation)

              listener.on_execute(context, command, connection_data)
            end
          end

          def on_response(context, response)
            listeners.each do |listener|
              next unless listener.is_a?(IHypertubeInvocation)

              listener.on_response(context, response)
            end
          end

          def on_invocation_error(context, exception)
            listeners.each do |listener|
              next unless listener.is_a?(IHypertubeInvocation)

              listener.on_invocation_error(context, exception)
            end
          end

          def on_process(context, command)
            listeners.each do |listener|
              next unless listener.is_a?(IHypertubeHandling)

              listener.on_process(context, command)
            end
          end

          def on_processed(context, response)
            listeners.each do |listener|
              next unless listener.is_a?(IHypertubeHandling)

              listener.on_processed(context, response)
            end
          end

          def on_handling_error(context, exception)
            listeners.each do |listener|
              next unless listener.is_a?(IHypertubeHandling)

              listener.on_handling_error(context, exception)
            end
          end
        end
      end
    end
  end
end
