/*
 * Copyright 2018 Google LLC.
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *     http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 *
 * In-place Graft conversion: gRPC CurrencyService handlers → public static
 * Receiver methods + DTOs. Same ECB rates JSON + convert/carry arithmetic.
 */

"use strict";

const path = require("path");
const { MoneyDto } = require("./MoneyDto");
const { SupportedCurrenciesDto } = require("./SupportedCurrenciesDto");

const rates = require("./data/currency_conversion.json");

/**
 * Helper that handles decimal/fractional carrying (unchanged from upstream).
 * @param {{units: number, nanos: number}} amount
 */
function _carry(amount) {
  const fractionSize = Math.pow(10, 9);
  amount.nanos += (amount.units % 1) * fractionSize;
  amount.units = Math.floor(amount.units) + Math.floor(amount.nanos / fractionSize);
  amount.nanos = amount.nanos % fractionSize;
  return amount;
}

/**
 * Graft Receiver surface for Online Boutique currencyservice.
 * Hosted by Graftcode Gateway `gg` (no gRPC / Kestrel-equivalent host).
 */
class CurrencyService {
  /** Health-style probe (upstream gRPC Health was removed with the host). */
  static ping() {
    return true;
  }

  /** Lists supported currency codes (was getSupportedCurrencies RPC). */
  static getSupportedCurrencies() {
    return new SupportedCurrenciesDto(Object.keys(rates));
  }

  /**
   * Converts Money(fromCode, units, nanos) → toCode (was convert RPC).
   * @param {string} fromCode
   * @param {string} toCode
   * @param {number} units
   * @param {number} nanos
   * @returns {MoneyDto}
   */
  static convert(fromCode, toCode, units, nanos) {
    fromCode = String(fromCode);
    toCode = String(toCode);
    units = Number(units);
    nanos = Number(nanos);

    if (!Object.prototype.hasOwnProperty.call(rates, fromCode)) {
      throw new Error(`unknown from currency: ${fromCode}`);
    }
    if (!Object.prototype.hasOwnProperty.call(rates, toCode)) {
      throw new Error(`unknown to currency: ${toCode}`);
    }

    const fromRate = rates[fromCode];
    const toRate = rates[toCode];

    // Convert: from_currency --> EUR
    const euros = _carry({
      units: units / fromRate,
      nanos: nanos / fromRate,
    });
    euros.nanos = Math.round(euros.nanos);

    // Convert: EUR --> to_currency
    const result = _carry({
      units: euros.units * toRate,
      nanos: euros.nanos * toRate,
    });
    result.units = Math.floor(result.units);
    result.nanos = Math.floor(result.nanos);

    return new MoneyDto(toCode, result.units, result.nanos);
  }

  /** Absolute path to the rates file (upstream intent: static JSON fixture). */
  static ratesPath() {
    return path.join(__dirname, "data", "currency_conversion.json");
  }
}

module.exports = { CurrencyService, MoneyDto, SupportedCurrenciesDto, _carry };
