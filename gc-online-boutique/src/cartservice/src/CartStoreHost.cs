using System;
using cartservice.cartstore;
using Microsoft.Extensions.DependencyInjection;

namespace cartservice;

/// <summary>Boots upstream RedisCartStore (REDIS_ADDR) — same store selection intent as original Startup.</summary>
public static class CartStoreHost
{
    private static readonly object Gate = new();
    private static ICartStore _store;

    public static ICartStore Store
    {
        get
        {
            if (_store != null) return _store;
            lock (Gate)
            {
                if (_store != null) return _store;
                var services = new ServiceCollection();
                var redisAddr = Environment.GetEnvironmentVariable("REDIS_ADDR");
                if (!string.IsNullOrWhiteSpace(redisAddr))
                    services.AddStackExchangeRedisCache(o => o.Configuration = redisAddr);
                else
                    services.AddDistributedMemoryCache();
                services.AddSingleton<ICartStore, RedisCartStore>();
                _store = services.BuildServiceProvider().GetRequiredService<ICartStore>();
                if (!_store.Ping()) throw new InvalidOperationException("Cart store Ping() failed.");
                return _store;
            }
        }
    }
}
