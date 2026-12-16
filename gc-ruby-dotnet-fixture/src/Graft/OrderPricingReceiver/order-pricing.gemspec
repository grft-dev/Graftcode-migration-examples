# frozen_string_literal: true

# Gem name uses a hyphen (order-pricing); the require path uses underscores
# (order_pricing). That mismatch is intentional: RubyGems and Graftcode docs
# warn that package name and require name may differ.

Gem::Specification.new do |spec|
  spec.name = "order-pricing"
  spec.version = "1.0.0"
  spec.authors = ["Graftcode contributors"]
  spec.summary = "Day-11 Graftcode Ruby Receiver fixture (order pricing)"
  spec.description = "Unary order-pricing facade for Ruby to .NET Graft demos"
  spec.license = "MIT"
  spec.files = Dir["lib/**/*.rb"]
  spec.require_paths = ["lib"]
  spec.required_ruby_version = ">= 3.2.0"
end
