// Graftcode-authored portable façade over Online Boutique cartstore.
// Public surface uses only Graft-portable types (.NET → Node): string, int, bool.
// Money-like decimals / long are intentionally absent (JS number hazard).

using System.Text.Json;
using cartservice.cartstore;

namespace OnlineBoutique.Graft.CartReceiver;

/// <summary>
/// Unary Graft Receiver for cart Add / Get / Empty against real
/// <see cref="RedisCartStore"/> (protobuf-on-Redis bytes, same as upstream gRPC path).
/// </summary>
public static class CartReceiverFacade
{
    /// <summary>Adds quantity of productId to userId's cart. Returns true on success.</summary>
    public static bool AddItem(string userId, string productId, int quantity)
    {
        ValidateIds(userId, productId);
        if (quantity <= 0)
        {
            throw new ArgumentOutOfRangeException(nameof(quantity), "quantity must be > 0");
        }

        CartStoreHost.Store
            .AddItemAsync(userId, productId, quantity)
            .GetAwaiter()
            .GetResult();
        return true;
    }

    /// <summary>Empties the cart for userId. Returns true on success.</summary>
    public static bool EmptyCart(string userId)
    {
        if (string.IsNullOrWhiteSpace(userId))
        {
            throw new ArgumentException("userId required", nameof(userId));
        }

        CartStoreHost.Store
            .EmptyCartAsync(userId)
            .GetAwaiter()
            .GetResult();
        return true;
    }

    /// <summary>
    /// Returns cart as a JSON string: {"userId":"...","items":[{"productId":"...","quantity":N},...]}.
    /// String (not a map/List) keeps the public Graft surface portable for .NET→Node.
    /// </summary>
    public static string GetCartJson(string userId)
    {
        if (string.IsNullOrWhiteSpace(userId))
        {
            throw new ArgumentException("userId required", nameof(userId));
        }

        var cart = CartStoreHost.Store
            .GetCartAsync(userId)
            .GetAwaiter()
            .GetResult();

        var payload = new
        {
            userId = string.IsNullOrEmpty(cart.UserId) ? userId : cart.UserId,
            items = cart.Items.Select(i => new { productId = i.ProductId, quantity = i.Quantity }).ToArray()
        };

        return JsonSerializer.Serialize(payload);
    }

    /// <summary>Total item quantity across lines (audience metric helper).</summary>
    public static int GetItemCount(string userId)
    {
        if (string.IsNullOrWhiteSpace(userId))
        {
            throw new ArgumentException("userId required", nameof(userId));
        }

        var cart = CartStoreHost.Store
            .GetCartAsync(userId)
            .GetAwaiter()
            .GetResult();
        return cart.Items.Sum(i => i.Quantity);
    }

    /// <summary>Upstream store Ping (always true for RedisCartStore).</summary>
    public static bool Ping()
    {
        return CartStoreHost.Store.Ping();
    }

    private static void ValidateIds(string userId, string productId)
    {
        if (string.IsNullOrWhiteSpace(userId))
        {
            throw new ArgumentException("userId required", nameof(userId));
        }

        if (string.IsNullOrWhiteSpace(productId))
        {
            throw new ArgumentException("productId required", nameof(productId));
        }
    }
}
