# frozen_string_literal: true

module Hypertube
  module Utils
    module Abstractions
      class HypertubeCallContext
        attr_reader :items

        def initialize
          @items = []
          @closed = false
        end

        def close
          return unless @closed == false

          @closed = true
          (items.length - 1).downto(0) do |index|
            item = items[index]
            item.close if item.respond_to?(:close)
          end
        end
      end
    end
  end
end
