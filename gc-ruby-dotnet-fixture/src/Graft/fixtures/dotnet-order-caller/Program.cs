using System.Diagnostics;
using System.Text.Json;
using graft.rubygems.order_pricing;

static string DefaultReceiverModule()
{
    var here = AppContext.BaseDirectory;
    var cwd = Directory.GetCurrentDirectory();
    var candidates = new[]
    {
        Environment.GetEnvironmentVariable("GRAFT_MODULE_PATH"),
        // OrderPricingReceiver gem root (directory with gemspec)
        Path.GetFullPath(Path.Combine(here, "..", "..", "..", "..", "..", "OrderPricingReceiver")),
        Path.GetFullPath(Path.Combine(cwd, "..", "..", "OrderPricingReceiver")),
        Path.GetFullPath(Path.Combine(cwd, "OrderPricingReceiver")),
        Path.GetFullPath(Path.Combine(cwd, "src", "Graft", "OrderPricingReceiver")),
    };
    foreach (var c in candidates)
    {
        if (!string.IsNullOrWhiteSpace(c) && File.Exists(Path.Combine(c!, "order-pricing.gemspec")))
        {
            return c!;
        }
    }

    throw new InvalidOperationException(
        "OrderPricingReceiver gem root not found. Set GRAFT_MODULE_PATH to the absolute path of the gem directory.");
}

static void Configure(string mode)
{
    if (mode is "remote")
    {
        GraftConfig.Host = Environment.GetEnvironmentVariable("GRAFT_HOST") ?? "ws://127.0.0.1:9080/ws";
        GraftConfig.Module = Environment.GetEnvironmentVariable("GRAFT_MODULE_ID") ?? "order-pricing";
        GraftConfig.Stateless = true;
    }
    else if (mode is "inmemory" or "in-memory")
    {
        GraftConfig.Host = "inmemory";
        GraftConfig.Module = Environment.GetEnvironmentVariable("GRAFT_MODULE_PATH") ?? DefaultReceiverModule();
        GraftConfig.Stateless = true;
    }
    else
    {
        throw new ArgumentException($"Unknown mode: {mode} (use remote|inmemory)");
    }
}

static void Smoke(string mode)
{
    Configure(mode);
    Console.WriteLine($"MODE={mode}");
    Console.WriteLine($"Host={GraftConfig.Host}");
    Console.WriteLine($"Module={GraftConfig.Module}");

    // Generated Graft surface may return object for cross-language; cast explicitly.
    var ping = global::System.Convert.ToString(OrderPricingReceiver.Ping());
    Console.WriteLine($"Ping => {ping}");
    if (ping != "order-pricing-ok")
    {
        throw new Exception($"unexpected ping: {ping}");
    }

    // Ruby snake_case → .NET PascalCase on the generated Graft.
    var hint = global::System.Convert.ToString(OrderPricingReceiver.RequireNameHint())
               ?? throw new Exception("null RequireNameHint");
    Console.WriteLine($"RequireNameHint => {hint}");
    if (!hint.Contains("order-pricing", StringComparison.Ordinal)
        || !hint.Contains("order_pricing", StringComparison.Ordinal))
    {
        throw new Exception($"unexpected RequireNameHint: {hint}");
    }

    if (!global::System.Convert.ToBoolean(OrderPricingReceiver.HasSku("SKU-TEA")))
    {
        throw new Exception("HasSku(SKU-TEA) false");
    }

    var unit = global::System.Convert.ToInt32(OrderPricingReceiver.UnitPriceCents("SKU-TEA"));
    Console.WriteLine($"UnitPriceCents SKU-TEA => {unit}");
    if (unit != 450)
    {
        throw new Exception($"unexpected unit price: {unit}");
    }

    var catalog = global::System.Convert.ToString(OrderPricingReceiver.CatalogJson())
                  ?? throw new Exception("null CatalogJson");
    Console.WriteLine($"CatalogJson len => {catalog.Length}");
    using (var doc = JsonDocument.Parse(catalog))
    {
        if (doc.RootElement.GetArrayLength() < 3)
        {
            throw new Exception($"unexpected catalog: {catalog}");
        }
    }

    // 2 x SKU-TEA in PL (23% VAT): subtotal 900, tax 207, total 1107
    var quote = global::System.Convert.ToString(OrderPricingReceiver.QuoteJson("SKU-TEA", 2, "PL"))
                ?? throw new Exception("null QuoteJson");
    Console.WriteLine($"QuoteJson => {quote}");
    using (var doc = JsonDocument.Parse(quote))
    {
        if (doc.RootElement.GetProperty("totalCents").GetInt32() != 1107)
        {
            throw new Exception($"unexpected totalCents: {quote}");
        }
    }

    // QuoteTotalCents is typed string on this Graft — parse as int.
    var total = global::System.Convert.ToInt32(OrderPricingReceiver.QuoteTotalCents("SKU-TEA", 2, "PL"));
    Console.WriteLine($"QuoteTotalCents => {total}");
    if (total != 1107)
    {
        throw new Exception($"unexpected total: {total}");
    }

    Console.WriteLine("SMOKE OK");
}

static double Percentile(List<double> sortedMs, double p)
{
    if (sortedMs.Count == 0) return double.NaN;
    var idx = (int)Math.Clamp(Math.Ceiling(p / 100.0 * sortedMs.Count) - 1, 0, sortedMs.Count - 1);
    return sortedMs[idx];
}

static void Bench(string mode, int concurrency, int iterations, int warmup)
{
    Configure(mode);
    for (var i = 0; i < warmup; i++)
    {
        _ = global::System.Convert.ToInt32(OrderPricingReceiver.QuoteTotalCents("SKU-TEA", 2, "PL"));
    }

    var samples = new List<double>(iterations);
    var sw = Stopwatch.StartNew();
    if (concurrency <= 1)
    {
        for (var i = 0; i < iterations; i++)
        {
            var t0 = Stopwatch.GetTimestamp();
            _ = global::System.Convert.ToInt32(OrderPricingReceiver.QuoteTotalCents("SKU-TEA", 2, "PL"));
            var ms = (Stopwatch.GetTimestamp() - t0) * 1000.0 / Stopwatch.Frequency;
            samples.Add(ms);
        }
    }
    else
    {
        var bag = new System.Collections.Concurrent.ConcurrentBag<double>();
        var remaining = iterations;
        var tasks = Enumerable.Range(0, concurrency).Select(__ => Task.Run(() =>
        {
            while (true)
            {
                var n = Interlocked.Decrement(ref remaining);
                if (n < 0) break;
                var t0 = Stopwatch.GetTimestamp();
                _ = global::System.Convert.ToInt32(OrderPricingReceiver.QuoteTotalCents("SKU-TEA", 2, "PL"));
                var ms = (Stopwatch.GetTimestamp() - t0) * 1000.0 / Stopwatch.Frequency;
                bag.Add(ms);
            }
        })).ToArray();
        Task.WaitAll(tasks);
        samples.AddRange(bag);
    }

    sw.Stop();
    samples.Sort();
    var payload = new Dictionary<string, object?>
    {
        ["when"] = DateTime.UtcNow.ToString("o"),
        ["mode"] = mode,
        ["lane"] = "graft",
        ["pair"] = "Ruby→.NET",
        ["op"] = "QuoteTotalCents(SKU-TEA,2,PL)",
        ["concurrency"] = concurrency,
        ["iterations"] = samples.Count,
        ["warmup"] = warmup,
        ["wallMs"] = sw.Elapsed.TotalMilliseconds,
        ["p50Ms"] = Percentile(samples, 50),
        ["p90Ms"] = Percentile(samples, 90),
        ["p99Ms"] = Percentile(samples, 99),
        ["minMs"] = samples.First(),
        ["maxMs"] = samples.Last(),
        ["host"] = GraftConfig.Host,
        ["module"] = GraftConfig.Module,
    };
    var json = JsonSerializer.Serialize(payload, new JsonSerializerOptions { WriteIndented = true });
    Console.WriteLine(json);
    var outPath = Environment.GetEnvironmentVariable("BENCH_OUT");
    if (!string.IsNullOrWhiteSpace(outPath))
    {
        Directory.CreateDirectory(Path.GetDirectoryName(outPath)!);
        File.WriteAllText(outPath, json);
        Console.WriteLine($"Wrote {outPath}");
    }
}

var cmd = args.Length > 0 ? args[0].ToLowerInvariant() : "smoke";
if (cmd is "smoke")
{
    var mode = args.Length > 1 ? args[1].ToLowerInvariant() : "remote";
    Smoke(mode);
}
else if (cmd is "bench")
{
    var mode = args.Length > 1 ? args[1].ToLowerInvariant() : "remote";
    var c = args.Length > 2 && int.TryParse(args[2], out var cc) ? cc : 1;
    var n = args.Length > 3 && int.TryParse(args[3], out var nn) ? nn : 200;
    var w = args.Length > 4 && int.TryParse(args[4], out var ww) ? ww : 20;
    Bench(mode, c, n, w);
}
else if (cmd is "flip")
{
    var filesTouched = 0;
    var locTouched = 0;
    Console.WriteLine("=== Mode A (inmemory) ===");
    var a0 = Stopwatch.StartNew();
    try { Smoke("inmemory"); }
    catch (Exception ex)
    {
        Console.Error.WriteLine($"inmemory smoke failed: {ex}");
        Environment.ExitCode = 1;
        return;
    }
    var aMs = a0.Elapsed.TotalMilliseconds;

    Console.WriteLine("=== Flip stopwatch: inmemory → remote ===");
    var flipSw = Stopwatch.StartNew();
    try { Smoke("remote"); }
    catch (Exception ex)
    {
        Console.Error.WriteLine($"remote smoke failed: {ex}");
        Environment.ExitCode = 1;
        return;
    }
    var flipMs = flipSw.Elapsed.TotalMilliseconds;

    Console.WriteLine("=== Reverse: remote → inmemory ===");
    var revSw = Stopwatch.StartNew();
    try { Smoke("inmemory"); }
    catch (Exception ex)
    {
        Console.Error.WriteLine($"reverse inmemory failed: {ex}");
        Environment.ExitCode = 1;
        return;
    }
    var revMs = revSw.Elapsed.TotalMilliseconds;

    object? hostRetarget = null;
    var hostB = Environment.GetEnvironmentVariable("GRAFT_FLIP_HOST_B");
    if (!string.IsNullOrWhiteSpace(hostB))
    {
        Console.WriteLine("=== Gateway host retarget ===");
        var prev = Environment.GetEnvironmentVariable("GRAFT_HOST");
        Environment.SetEnvironmentVariable("GRAFT_HOST", hostB);
        var hrSw = Stopwatch.StartNew();
        var ok = true;
        try { Smoke("remote"); }
        catch (Exception ex)
        {
            ok = false;
            Console.Error.WriteLine(ex.Message);
        }
        hostRetarget = new
        {
            wallMs = Math.Round(hrSw.Elapsed.TotalMilliseconds),
            wallSec = Math.Round(hrSw.Elapsed.TotalSeconds, 3),
            from = prev ?? "ws://127.0.0.1:9080/ws",
            to = hostB,
            ok,
            filesTouched = 0,
            locTouched = 0,
        };
        Environment.SetEnvironmentVariable("GRAFT_HOST", prev);
    }

    var result = new Dictionary<string, object?>
    {
        ["when"] = DateTime.UtcNow.ToString("o"),
        ["pair"] = "Ruby→.NET",
        ["modeA"] = new { ok = true, wallMs = Math.Round(aMs), note = "inmemory Ruby Receiver from .NET Caller (Hypertube)" },
        ["flip"] = new
        {
            wallMs = Math.Round(flipMs),
            wallSec = Math.Round(flipMs / 1000.0, 3),
            filesTouched,
            locTouched,
            method = "Same-process GraftConfig.Host retarget (inmemory→ws://…) with 0 source edits; Hypertube already warm from Mode A.",
        },
        ["reverse"] = new
        {
            wallMs = Math.Round(revMs),
            wallSec = Math.Round(revMs / 1000.0, 3),
            ok = true,
            filesTouched = 0,
            locTouched = 0,
        },
        ["modeB"] = new { ok = true, host = Environment.GetEnvironmentVariable("GRAFT_HOST") ?? "ws://127.0.0.1:9080/ws" },
        ["hostRetarget"] = hostRetarget,
        ["restControl"] = new
        {
            status = "Config-only flip N/A for REST — needs new base URL / host process.",
        },
        ["grpcControl"] = new
        {
            status = "N/A — fixture uses REST control only (no gRPC surface).",
        },
    };
    var outDir = Environment.GetEnvironmentVariable("FLIP_OUT_DIR")
                 ?? Path.GetFullPath(Path.Combine(Directory.GetCurrentDirectory(), "..", "..", "..", "..", "benchmarks", "results"));
    Directory.CreateDirectory(outDir);
    var outFile = Path.Combine(outDir, "topology-flip.json");
    var json = JsonSerializer.Serialize(result, new JsonSerializerOptions { WriteIndented = true });
    File.WriteAllText(outFile, json);
    Console.WriteLine($"Wrote {outFile}");
    Console.WriteLine($"FLIP inmemory→remote wallMs={flipMs:F0} files={filesTouched} loc={locTouched}");
}
else
{
    Console.Error.WriteLine("Usage: OrderCaller smoke|bench|flip [mode] [c] [n] [warmup]");
    Environment.ExitCode = 2;
}
