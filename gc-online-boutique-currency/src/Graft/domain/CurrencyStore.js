/**
 * Domain logic for Online Boutique currency conversion.
 * Rates from upstream ECB-derived currency_conversion.json (Apache-2.0).
 * Same arithmetic as src/currencyservice/server.js @ c7cb6d5…
 */
"use strict";

const path = require("path");
const rates = require("./currency_conversion.json");

function carry(amount) {
  const fractionSize = Math.pow(10, 9);
  amount.nanos += (amount.units % 1) * fractionSize;
  amount.units = Math.floor(amount.units) + Math.floor(amount.nanos / fractionSize);
  amount.nanos = amount.nanos % fractionSize;
  return amount;
}

const CurrencyStore = {
  ping() {
    return "currency-ok";
  },

  /** @returns {string[]} */
  listCodes() {
    return Object.keys(rates);
  },

  listCodesJson() {
    return JSON.stringify(Object.keys(rates));
  },

  /** @param {string} code */
  hasCode(code) {
    return Object.prototype.hasOwnProperty.call(rates, code);
  },

  /**
   * @param {string} fromCode
   * @param {string} toCode
   * @param {number} units
   * @param {number} nanos
   */
  convert(fromCode, toCode, units, nanos) {
    if (!this.hasCode(fromCode)) {
      throw new Error(`unknown from currency: ${fromCode}`);
    }
    if (!this.hasCode(toCode)) {
      throw new Error(`unknown to currency: ${toCode}`);
    }
    const fromRate = rates[fromCode];
    const toRate = rates[toCode];

    const euros = carry({
      units: units / fromRate,
      nanos: nanos / fromRate,
    });
    euros.nanos = Math.round(euros.nanos);

    const result = carry({
      units: euros.units * toRate,
      nanos: euros.nanos * toRate,
    });
    result.units = Math.floor(result.units);
    result.nanos = Math.floor(result.nanos);
    result.currency_code = toCode;
    return result;
  },

  /**
   * Portable JSON string for Graft public surface.
   * @param {string} fromCode
   * @param {string} toCode
   * @param {number} units
   * @param {number} nanos
   */
  convertJson(fromCode, toCode, units, nanos) {
    const r = this.convert(fromCode, toCode, units, nanos);
    return JSON.stringify({
      currencyCode: r.currency_code,
      units: r.units,
      nanos: r.nanos,
    });
  },

  ratesPath() {
    return path.join(__dirname, "currency_conversion.json");
  },
};

module.exports = { CurrencyStore, rates };
