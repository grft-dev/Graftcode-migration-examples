// Copyright 2018 Google LLC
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
// In-place Graft conversion: GrpcChannel + CartServiceClient + TestServer → CartService Graft surface.

using System;
using cartservice.services;
using Xunit;

namespace cartservice.tests
{
    public class CartServiceTests
    {
        [Fact]
        public void GetCart_NoAddItemBefore_EmptyCartReturned()
        {
            string userId = Guid.NewGuid().ToString();
            var cart = CartService.GetCart(userId);
            Assert.NotNull(cart);
            Assert.Empty(cart.Items);
        }

        [Fact]
        public void AddItem_ItemExists_Updated()
        {
            string userId = Guid.NewGuid().ToString();
            Assert.True(CartService.AddItem(userId, "1", 1));
            Assert.True(CartService.AddItem(userId, "1", 1));
            var cart = CartService.GetCart(userId);
            Assert.NotNull(cart);
            Assert.Equal(userId, cart.UserId);
            Assert.Single(cart.Items);
            Assert.Equal(2, cart.Items[0].Quantity);
            Assert.True(CartService.EmptyCart(userId));
        }

        [Fact]
        public void AddItem_New_Inserted()
        {
            string userId = Guid.NewGuid().ToString();
            Assert.True(CartService.AddItem(userId, "1", 1));
            var cart = CartService.GetCart(userId);
            Assert.NotNull(cart);
            Assert.Equal(userId, cart.UserId);
            Assert.Single(cart.Items);
            Assert.True(CartService.EmptyCart(userId));
            cart = CartService.GetCart(userId);
            Assert.Empty(cart.Items);
        }
    }
}
