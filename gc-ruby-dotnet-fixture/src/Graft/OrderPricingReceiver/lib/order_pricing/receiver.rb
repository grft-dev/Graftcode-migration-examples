# frozen_string_literal: true

require "json"
require_relative "store"

# Graftcode Ruby Receiver facade.
# Public class methods only - portable primitives / strings (no Hash/Array returns).
# Pair: Ruby Receiver -> .NET Caller (rotation day 11).

class OrderPricingReceiver
  def self.ping
    OrderPricing::Store.ping
  end

  def self.has_sku(sku)
    OrderPricing::Store.has_sku?(sku)
  end

  def self.unit_price_cents(sku)
    OrderPricing::Store.unit_price_cents(sku)
  end

  def self.catalog_json
    OrderPricing::Store.catalog_json
  end

  def self.quote_json(sku, qty, country)
    OrderPricing::Store.quote_json(sku, qty, country)
  end

  def self.quote_total_cents(sku, qty, country)
    OrderPricing::Store.quote_total_cents(sku, qty, country)
  end

  def self.require_name_hint
    OrderPricing::Store.require_name_hint
  end
end
