# frozen_string_literal: true

require "json"

# In-memory catalog + tax rules for the day-11 fixture.
# Public Graft surface stays primitives / strings (no Hash/Array returns).

module OrderPricing
  module Store
    module_function

    CATALOG = {
      "SKU-TEA" => { "name" => "Green tea", "unit_cents" => 450 },
      "SKU-MUG" => { "name" => "Ceramic mug", "unit_cents" => 1200 },
      "SKU-BOOK" => { "name" => "Ruby cookbook", "unit_cents" => 2999 }
    }.freeze

    TAX_BPS = {
      "PL" => 2300, # 23.00%
      "DE" => 1900,
      "US" => 0
    }.freeze

    def ping
      "order-pricing-ok"
    end

    def has_sku?(sku)
      CATALOG.key?(sku.to_s)
    end

    def unit_price_cents(sku)
      item = CATALOG[sku.to_s]
      raise ArgumentError, "unknown sku: #{sku}" if item.nil?

      item["unit_cents"]
    end

    def catalog_json
      CATALOG.map do |sku, meta|
        { "sku" => sku, "name" => meta["name"], "unitCents" => meta["unit_cents"] }
      end.to_json
    end

    # line: qty * unit; tax_bps applied on subtotal; returns JSON string.
    def quote_json(sku, qty, country)
      sku = sku.to_s
      qty = Integer(qty)
      country = country.to_s.upcase
      raise ArgumentError, "qty must be >= 1" if qty < 1

      item = CATALOG[sku]
      raise ArgumentError, "unknown sku: #{sku}" if item.nil?

      tax_bps = TAX_BPS.fetch(country) { raise ArgumentError, "unknown country: #{country}" }
      subtotal = item["unit_cents"] * qty
      tax = (subtotal * tax_bps) / 10_000
      total = subtotal + tax

      {
        "sku" => sku,
        "name" => item["name"],
        "qty" => qty,
        "country" => country,
        "unitCents" => item["unit_cents"],
        "subtotalCents" => subtotal,
        "taxBps" => tax_bps,
        "taxCents" => tax,
        "totalCents" => total
      }.to_json
    end

    def quote_total_cents(sku, qty, country)
      JSON.parse(quote_json(sku, qty, country)).fetch("totalCents")
    end

    def require_name_hint
      # Documents RubyGems hyphen->underscore normalization for scrapers/humans.
      "gem=order-pricing;require=order_pricing"
    end
  end
end
