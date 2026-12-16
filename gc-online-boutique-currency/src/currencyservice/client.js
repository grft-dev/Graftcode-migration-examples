/*
 *
 * Copyright 2015 gRPC authors.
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
 * In-place Graft conversion: gRPC CurrencyServiceClient → CurrencyService
 * Receiver surface (same CHF→EUR smoke as upstream client.js).
 */

"use strict";

const { CurrencyService } = require("./CurrencyService");

function _moneyToString(m) {
  return `${m.units}.${String(m.nanos).padStart(9, "0")} ${m.currencyCode}`;
}

function main() {
  const supported = CurrencyService.getSupportedCurrencies();
  console.log(`Currency codes: ${supported.currencyCodes.join(",")}`);

  const from = { currencyCode: "CHF", units: 300, nanos: 0 };
  const converted = CurrencyService.convert(
    from.currencyCode,
    "EUR",
    from.units,
    from.nanos
  );
  console.log(
    `Convert: ${_moneyToString(from)} to ${_moneyToString(converted)}`
  );
}

if (require.main === module) {
  main();
}

module.exports = { main, _moneyToString };
