/**
 * Portable list of supported ISO codes (was GetSupportedCurrenciesResponse).
 * Graft Node GMA discovers class fields with JSDoc `@type`.
 */
"use strict";

class SupportedCurrenciesDto {
  /** @type {string[]} */
  currencyCodes = [];

  /**
   * @param {string[]} [currencyCodes]
   */
  constructor(currencyCodes) {
    this.currencyCodes = currencyCodes || [];
  }
}

module.exports = { SupportedCurrenciesDto };
