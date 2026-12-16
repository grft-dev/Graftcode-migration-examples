# frozen_string_literal: true

require_relative 'i_hypertube_pipeline'

module Hypertube
  module Utils
    module Abstractions
      module IHypertubeHandling
        include IHypertubePipeline

        def on_process(_context, _command)
          raise NotImplementedError
        end

        def on_processed(_context, _response)
          raise NotImplementedError
        end

        def on_handling_error(_context, _exception)
          raise NotImplementedError
        end
      end
    end
  end
end
