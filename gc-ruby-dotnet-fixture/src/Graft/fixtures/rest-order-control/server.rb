# frozen_string_literal: true

# Minimal REST control for order-pricing — same catalog/tax arithmetic as Receiver.
# Config-only topology flip is N/A (needs new host / base URL).

require "json"
require "webrick"
require_relative "../../OrderPricingReceiver/lib/order_pricing/store"

PORT = Integer(ENV.fetch("REST_PORT", "7002"))

server = WEBrick::HTTPServer.new(
  Port: PORT,
  BindAddress: "127.0.0.1",
  AccessLog: [],
  Logger: WEBrick::Log.new($stderr, WEBrick::Log::WARN)
)

server.mount_proc "/ping" do |_req, res|
  res["Content-Type"] = "application/json"
  res.body = { "ok" => true, "ping" => OrderPricing::Store.ping }.to_json
end

server.mount_proc "/catalog" do |_req, res|
  res["Content-Type"] = "application/json"
  res.body = OrderPricing::Store.catalog_json
end

server.mount_proc "/quote" do |req, res|
  res["Content-Type"] = "application/json"
  begin
    j = JSON.parse(req.body.to_s.empty? ? "{}" : req.body)
    res.body = OrderPricing::Store.quote_json(j.fetch("sku"), j.fetch("qty"), j.fetch("country"))
  rescue StandardError => e
    res.status = 400
    res.body = { "error" => e.message }.to_json
  end
end

server.mount_proc "/quote-total" do |req, res|
  res["Content-Type"] = "application/json"
  begin
    j = JSON.parse(req.body.to_s.empty? ? "{}" : req.body)
    total = OrderPricing::Store.quote_total_cents(j.fetch("sku"), j.fetch("qty"), j.fetch("country"))
    res.body = { "totalCents" => total }.to_json
  rescue StandardError => e
    res.status = 400
    res.body = { "error" => e.message }.to_json
  end
end

trap("INT") { server.shutdown }
trap("TERM") { server.shutdown }
warn "REST order-pricing control on http://127.0.0.1:#{PORT}"
server.start
