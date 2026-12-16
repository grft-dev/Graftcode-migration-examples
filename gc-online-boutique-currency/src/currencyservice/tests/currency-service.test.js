/*
 * In-place Graft conversion: upstream client.js gRPC smoke → node:test
 * exercising the CurrencyService Graft Receiver surface.
 * Upstream package.json had no real test suite ("Error: no test specified").
 */

"use strict";

const { describe, it } = require("node:test");
const assert = require("node:assert/strict");
const { CurrencyService } = require("../CurrencyService");

describe("CurrencyService (Graft surface)", () => {
  it("ping returns true", () => {
    assert.equal(CurrencyService.ping(), true);
  });

  it("getSupportedCurrencies lists ISO codes including EUR and USD", () => {
    const dto = CurrencyService.getSupportedCurrencies();
    assert.ok(Array.isArray(dto.currencyCodes));
    assert.ok(dto.currencyCodes.includes("EUR"));
    assert.ok(dto.currencyCodes.includes("USD"));
    assert.ok(dto.currencyCodes.includes("CHF"));
  });

  it("convert CHF 300 → EUR returns MoneyDto (upstream client.js scenario)", () => {
    const result = CurrencyService.convert("CHF", "EUR", 300, 0);
    assert.equal(result.currencyCode, "EUR");
    assert.equal(typeof result.units, "number");
    assert.equal(typeof result.nanos, "number");
    assert.ok(result.units > 0 || result.nanos > 0);
  });

  it("convert 100 USD → EUR is deterministic", () => {
    const a = CurrencyService.convert("USD", "EUR", 100, 0);
    const b = CurrencyService.convert("USD", "EUR", 100, 0);
    assert.equal(a.currencyCode, "EUR");
    assert.equal(a.units, b.units);
    assert.equal(a.nanos, b.nanos);
  });

  it("convert rejects unknown currency", () => {
    assert.throws(
      () => CurrencyService.convert("ZZZ", "EUR", 1, 0),
      /unknown from currency/
    );
  });
});
