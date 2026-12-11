// Graftcode-authored slim gRPC host for fair control lane.
// Uses upstream RedisCartStore + CartService (Apache-2.0) — no Spanner/Alloy.

using cartservice.cartstore;
using cartservice.services;
using Microsoft.AspNetCore.Server.Kestrel.Core;

var builder = WebApplication.CreateBuilder(args);
var redisAddr = Environment.GetEnvironmentVariable("REDIS_ADDR");
var port = int.Parse(Environment.GetEnvironmentVariable("CART_GRPC_PORT") ?? "7070");

builder.WebHost.ConfigureKestrel(options =>
{
    // gRPC over HTTP/2 cleartext for local A/B (not production TLS).
    options.ListenAnyIP(port, listen => listen.Protocols = HttpProtocols.Http2);
});

if (!string.IsNullOrWhiteSpace(redisAddr))
{
    builder.Services.AddStackExchangeRedisCache(o => o.Configuration = redisAddr);
    Console.Error.WriteLine($"GrpcCartHost: Redis at {redisAddr}");
}
else
{
    builder.Services.AddDistributedMemoryCache();
    Console.Error.WriteLine("GrpcCartHost: REDIS_ADDR unset — DistributedMemoryCache");
}

builder.Services.AddSingleton<ICartStore, RedisCartStore>();
builder.Services.AddGrpc();

var app = builder.Build();
app.MapGrpcService<CartService>();
app.MapGet("/", () => "gRPC CartService control host (Online Boutique surgical)");
Console.Error.WriteLine($"GrpcCartHost listening on :{port} (h2c)");
app.Run();
