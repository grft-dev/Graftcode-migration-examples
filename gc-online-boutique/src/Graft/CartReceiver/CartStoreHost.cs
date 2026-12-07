// Graftcode-authored host bootstrap for Online Boutique cartstore.
// Upstream RedisCartStore / ICartStore remain Apache-2.0 (see NOTICE).

using cartservice.cartstore;
using Microsoft.Extensions.Caching.Distributed;
using Microsoft.Extensions.DependencyInjection;

namespace OnlineBoutique.Graft.CartReceiver;

/// <summary>
/// Boots the upstream <see cref="RedisCartStore"/> against Redis (preferred) or
/// an in-process distributed memory cache when <c>REDIS_ADDR</c> is unset —
/// matching upstream <c>Startup</c> fallback behavior.
/// </summary>
public static class CartStoreHost
{
    private static readonly object Gate = new();
    private static ICartStore? _store;
    private static ServiceProvider? _provider;

    public static ICartStore Store
    {
        get
        {
            EnsureStarted();
            return _store!;
        }
    }

    public static void EnsureStarted()
    {
        if (_store != null)
        {
            return;
        }

        lock (Gate)
        {
            if (_store != null)
            {
                return;
            }

            var services = new ServiceCollection();
            var redisAddr = Environment.GetEnvironmentVariable("REDIS_ADDR");

            if (!string.IsNullOrWhiteSpace(redisAddr))
            {
                services.AddStackExchangeRedisCache(options =>
                {
                    options.Configuration = redisAddr;
                });
                Console.Error.WriteLine($"CartStoreHost: Redis at {redisAddr}");
            }
            else
            {
                services.AddDistributedMemoryCache();
                Console.Error.WriteLine("CartStoreHost: REDIS_ADDR unset — using in-process DistributedMemoryCache (upstream fallback).");
            }

            services.AddSingleton<ICartStore, RedisCartStore>();
            _provider = services.BuildServiceProvider();
            _store = _provider.GetRequiredService<ICartStore>();

            if (!_store.Ping())
            {
                throw new InvalidOperationException("Cart store Ping() failed.");
            }
        }
    }
}
