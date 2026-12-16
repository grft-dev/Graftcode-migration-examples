# frozen_string_literal: true

require_relative 'i_hypertube_pipeline'

module Hypertube
  module Utils
    module Abstractions
      module IHypertubeInvocation
        include IHypertubePipeline

        def on_execute(_context, _command, _connection_data)
          raise NotImplementedError
        end

        def on_response(_context, _response)
          raise NotImplementedError
        end

        def on_invocation_error(_context, _exception)
          raise NotImplementedError
        end
      end
    end
  end
end
