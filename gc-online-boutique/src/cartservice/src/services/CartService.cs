// Copyright 2020 Google LLC
//
// Licensed under the Apache License, Version 2.0 (the "License");
// you may not use this file except in compliance with the License.
// You may obtain a copy of the License at
//
//      http://www.apache.org/licenses/LICENSE-2.0
//
// Unless required by applicable law or agreed to in writing, software
// distributed under the License is distributed on an "AS IS" BASIS,
// WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
// See the License for the specific language governing permissions and
// limitations under the License.
//
// In-place Graft conversion: gRPC CartServiceBase overrides → public static Receiver methods + DTOs.

using System;
using System.Linq;
using cartservice.cartstore;

namespace cartservice.services
{
    public static class CartService
    {
        public static bool AddItem(string userId, string productId, int quantity)
        {
            if (string.IsNullOrWhiteSpace(userId)) throw new ArgumentException("userId required", nameof(userId));
            if (string.IsNullOrWhiteSpace(productId)) throw new ArgumentException("productId required", nameof(productId));
            if (quantity <= 0) throw new ArgumentOutOfRangeException(nameof(quantity), "quantity must be > 0");

            CartStoreHost.Store.AddItemAsync(userId, productId, quantity).GetAwaiter().GetResult();
            return true;
        }

        public static CartDto GetCart(string userId)
        {
            if (string.IsNullOrWhiteSpace(userId)) throw new ArgumentException("userId required", nameof(userId));

            var cart = CartStoreHost.Store.GetCartAsync(userId).GetAwaiter().GetResult();
            return new CartDto
            {
                UserId = string.IsNullOrEmpty(cart.UserId) ? userId : cart.UserId,
                Items = cart.Items
                    .Select(i => new CartItemDto { ProductId = i.ProductId, Quantity = i.Quantity })
                    .ToArray()
            };
        }

        public static bool EmptyCart(string userId)
        {
            if (string.IsNullOrWhiteSpace(userId)) throw new ArgumentException("userId required", nameof(userId));
            CartStoreHost.Store.EmptyCartAsync(userId).GetAwaiter().GetResult();
            return true;
        }

        public static bool Ping() => CartStoreHost.Store.Ping();
    }
}
