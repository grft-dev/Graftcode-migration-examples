/**
 * Portable Money DTO (was hipstershop.Money on the gRPC wire).
 * Graft Node GMA discovers **class fields** with JSDoc `@type` (not constructor assigns).
 */
"use strict";

class MoneyDto {
  /** @type {string} */
  currencyCode = "";
  /** @type {number} */
  units = 0;
  /** @type {number} */
  nanos = 0;

  /**
   * @param {string} [currencyCode]
   * @param {number} [units]
   * @param {number} [nanos]
   */
  constructor(currencyCode, units, nanos) {
    this.currencyCode = currencyCode || "";
    this.units = units || 0;
    this.nanos = nanos || 0;
  }
}

module.exports = { MoneyDto };
