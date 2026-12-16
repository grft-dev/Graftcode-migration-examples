# frozen_string_literal: true

require "json"
require "net/http"
require "uri"
require "fileutils"
require "time"

base = ENV.fetch("REST_BASE", "http://127.0.0.1:7002")
concurrency = Integer(ARGV[0] || ENV.fetch("BENCH_C", "1"))
iterations = Integer(ARGV[1] || ENV.fetch("BENCH_N", "200"))
warmup = Integer(ARGV[2] || ENV.fetch("BENCH_W", "20"))
out_path = ENV["BENCH_OUT"]

uri = URI("#{base}/quote-total")
payload = { "sku" => "SKU-TEA", "qty" => 2, "country" => "PL" }.to_json

def post_once(uri, payload)
  http = Net::HTTP.new(uri.host, uri.port)
  req = Net::HTTP::Post.new(uri)
  req["Content-Type"] = "application/json"
  req.body = payload
  t0 = Process.clock_gettime(Process::CLOCK_MONOTONIC)
  res = http.request(req)
  ms = (Process.clock_gettime(Process::CLOCK_MONOTONIC) - t0) * 1000.0
  raise "HTTP #{res.code}: #{res.body}" unless res.is_a?(Net::HTTPSuccess)

  total = JSON.parse(res.body).fetch("totalCents")
  raise "bad total #{total}" unless total == 1107

  ms
end

warmup.times { post_once(uri, payload) }

samples = []
wall0 = Process.clock_gettime(Process::CLOCK_MONOTONIC)
if concurrency <= 1
  iterations.times { samples << post_once(uri, payload) }
else
  queue = Queue.new
  iterations.times { |i| queue << i }
  concurrency.times { queue << :done }
  mutex = Mutex.new
  threads = Array.new(concurrency) do
    Thread.new do
      loop do
        job = queue.pop
        break if job == :done

        ms = post_once(uri, payload)
        mutex.synchronize { samples << ms }
      end
    end
  end
  threads.each(&:join)
end
wall_ms = (Process.clock_gettime(Process::CLOCK_MONOTONIC) - wall0) * 1000.0
samples.sort!

def pct(sorted, p)
  return Float::NAN if sorted.empty?

  idx = [[(p / 100.0 * sorted.length).ceil - 1, 0].max, sorted.length - 1].min
  sorted[idx]
end

result = {
  "when" => Time.now.utc.iso8601(3),
  "mode" => "rest",
  "lane" => "rest-http",
  "pair" => "Ruby→.NET fixture control",
  "op" => "POST /quote-total SKU-TEA x2 PL",
  "concurrency" => concurrency,
  "iterations" => samples.length,
  "warmup" => warmup,
  "wallMs" => wall_ms,
  "p50Ms" => pct(samples, 50),
  "p90Ms" => pct(samples, 90),
  "p99Ms" => pct(samples, 99),
  "minMs" => samples.first,
  "maxMs" => samples.last,
  "base" => base
}

json = JSON.pretty_generate(result)
puts json
if out_path && !out_path.empty?
  FileUtils.mkdir_p(File.dirname(out_path))
  File.write(out_path, json)
  warn "Wrote #{out_path}"
end
