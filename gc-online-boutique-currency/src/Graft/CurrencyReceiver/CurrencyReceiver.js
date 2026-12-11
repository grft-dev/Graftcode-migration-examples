/**
 * Graftcode Node Receiver façade for Online Boutique **currencyservice**.
 *
 * Portable public surface only (string / bool / number). Currency-code lists
 * and Money results are JSON strings — Graft docs reject collections/maps on
 * the public surface (HTTP 422).
 *
 * CommonJS class with static methods for Gateway discovery.
 * Pair: Node.js Receiver → .NET Caller (rotation day 5 / reverse of day-2 cart).
 */
"use strict";

const { CurrencyStore } = require("../domain/CurrencyStore");

class CurrencyReceiver {
  static ping() {
    return CurrencyStore.ping();
  }

  /** Supported ISO codes as a JSON string array, e.g. ["EUR","USD",…]. */
  static getSupportedCurrenciesJson() {
    return CurrencyStore.listCodesJson();
  }

  /** @param {string} code */
  static hasCurrency(code) {
    return CurrencyStore.hasCode(code);
  }

  /**
   * Convert Money(fromCode, units, nanos) → toCode.
   * Returns JSON: {"currencyCode":"…","units":N,"nanos":N}.
   *
   * @param {string} fromCode
   * @param {string} toCode
   * @param {number} units  integer major units (int32-safe demo amounts)
   * @param {number} nanos  fractional (0..1e9-1)
   */
  static convertJson(fromCode, toCode, units, nanos) {
    return CurrencyStore.convertJson(
      String(fromCode),
      String(toCode),
      Number(units),
      Number(nanos)
    );
  }

  /**
   * Convenience: convert a whole decimal amount (units + nanos/1e9) as double.
   * Useful for smoke/bench; production demos should prefer convertJson.
   *
   * @param {string} fromCode
   * @param {string} toCode
   * @param {number} amount
   */
  static convertAmount(fromCode, toCode, amount) {
    const units = Math.trunc(amount);
    const nanos = Math.round((amount - units) * 1e9);
    const r = CurrencyStore.convert(fromCode, toCode, units, nanos);
    return r.units + r.nanos / 1e9;
  }
}

module.exports = { CurrencyReceiver };
