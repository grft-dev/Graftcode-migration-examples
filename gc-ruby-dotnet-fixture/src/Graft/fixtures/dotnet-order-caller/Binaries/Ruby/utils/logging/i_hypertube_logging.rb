# frozen_string_literal: true

module Hypertube
  module Utils
    module Logging
      module IHypertubeLogging
        def requested?
          raise NotImplementedError
        end

        def on_log(level, message, properties, exception)
          raise NotImplementedError
        end
      end
    end
  end
end
