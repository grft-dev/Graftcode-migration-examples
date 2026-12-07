using System.Diagnostics;
using System.Text.Json;
using CompanyName.MyMeetings.Graft.PaymentsReceiver;
using CompanyName.MyMeetings.Modules.Payments.Application.MeetingFees.CreateMeetingFee;
using CompanyName.MyMeetings.Modules.Payments.Application.MeetingFees.CreateMeetingFeePayment;
using CompanyName.MyMeetings.Modules.Payments.Application.MeetingFees.MarkMeetingFeePaymentAsPaid;
using CompanyName.MyMeetings.Modules.Payments.Application.Subscriptions.BuySubscription;
using PaymentsBench;
using GraftFacade = graft.nuget.CompanyName.MyMeetings.Graft.PaymentsReceiver.PaymentsReceiverFacade;
using GraftConfig = graft.nuget.CompanyName.MyMeetings.Graft.PaymentsReceiver.GraftConfig;

BenchArgs.Parse(args);

if (BenchArgs.Lane is "graft-inmemory" or "graft-remote")
{
    ConfigureGraft(BenchArgs.Lane);
}

if (BenchArgs.Lane == "direct")
{
    PaymentsModuleHost.EnsureStarted();
}

Console.WriteLine(
    $"lane={BenchArgs.Lane} op={BenchArgs.Op} warmup={BenchArgs.Warmup} iterations={BenchArgs.Iterations} concurrency={BenchArgs.Concurrency}");

var results = new Dictionary<string, OpResult>(StringComparer.Ordinal);
if (BenchArgs.Op is "buy" or "both")
{
    results["BuySubscription"] = await RunOpAsync(TimedBuyAsync);
}

if (BenchArgs.Op is "mark" or "both")
{
    results["MarkMeetingFeePaymentAsPaid"] = await RunOpAsync(TimedMarkAsync);
}

var proc = Process.GetCurrentProcess();
proc.Refresh();
var summary = new
{
    utc = DateTime.UtcNow.ToString("o"),
    lane = BenchArgs.Lane,
    warmup = BenchArgs.Warmup,
    iterations = BenchArgs.Iterations,
    concurrency = BenchArgs.Concurrency,
    payload = new { subscriptionTypeCode = "Month", countryCode = "PL", value = 60d, currency = "PLN", feeValue = 100d },
    client = new
    {
        pid = proc.Id,
        workingSetBytes = proc.WorkingSet64,
        privateMemoryBytes = proc.PrivateMemorySize64,
        peakWorkingSetBytes = proc.PeakWorkingSet64,
        totalProcessorTimeMs = proc.TotalProcessorTime.TotalMilliseconds,
    },
    ops = results.ToDictionary(
        kv => kv.Key,
        kv => new
        {
            kv.Value.Count,
            kv.Value.Errors,
            errorRate = kv.Value.Count + kv.Value.Errors == 0
                ? 0
                : (double)kv.Value.Errors / (kv.Value.Count + kv.Value.Errors),
            meanMs = Round(kv.Value.MeanMs),
            p50Ms = Round(Percentile(kv.Value.SamplesMs, 0.50)),
            p90Ms = Round(Percentile(kv.Value.SamplesMs, 0.90)),
            p99Ms = Round(Percentile(kv.Value.SamplesMs, 0.99)),
            minMs = Round(kv.Value.SamplesMs.DefaultIfEmpty(0).Min()),
            maxMs = Round(kv.Value.SamplesMs.DefaultIfEmpty(0).Max()),
            samplesMs = kv.Value.SamplesMs,
        }),
};

var json = JsonSerializer.Serialize(summary, new JsonSerializerOptions { WriteIndented = true });
Console.WriteLine(json);
if (!string.IsNullOrWhiteSpace(BenchArgs.OutPath))
{
    Directory.CreateDirectory(Path.GetDirectoryName(Path.GetFullPath(BenchArgs.OutPath))!);
    await File.WriteAllTextAsync(BenchArgs.OutPath, json);
}

static void ConfigureGraft(string lane)
{
    if (lane == "graft-remote")
    {
        GraftConfig.Host = "ws://127.0.0.1:9080/ws";
        GraftConfig.Module = "companyname.mymeetings.graft.paymentsreceiver";
        GraftConfig.Stateless = true;
    }
    else
    {
        GraftConfig.Host = "inmemory";
        GraftConfig.Module = BenchArgs.PublishDll;
        GraftConfig.Stateless = true;
    }
}

static async Task<OpResult> RunOpAsync(Func<Task<double>> timed)
{
    for (var i = 0; i < BenchArgs.Warmup; i++)
    {
        await timed();
    }

    var samples = new List<double>(BenchArgs.Iterations);
    var errors = 0;
    var gate = new SemaphoreSlim(BenchArgs.Concurrency);
    var tasks = new List<Task>(BenchArgs.Iterations);
    for (var i = 0; i < BenchArgs.Iterations; i++)
    {
        await gate.WaitAsync();
        tasks.Add(Task.Run(async () =>
        {
            try
            {
                var ms = await timed();
                lock (samples)
                {
                    samples.Add(ms);
                }
            }
            catch (Exception ex)
            {
                Interlocked.Increment(ref errors);
                Console.Error.WriteLine($"iter fail: {ex.GetType().Name}: {ex.Message}");
            }
            finally
            {
                gate.Release();
            }
        }));
    }

    await Task.WhenAll(tasks);
    samples.Sort();
    return new OpResult(samples, errors);
}

static async Task<double> TimedBuyAsync()
{
    var sw = Stopwatch.StartNew();
    if (BenchArgs.Lane == "direct")
    {
        var id = await PaymentsModuleHost.Module.ExecuteCommandAsync(
            new BuySubscriptionCommand("Month", "PL", 60m, "PLN"));
        if (id == Guid.Empty)
        {
            throw new InvalidOperationException("empty payment id");
        }
    }
    else
    {
        var paymentId = GraftFacade.BuySubscription("Month", "PL", 60d, "PLN");
        if (string.IsNullOrWhiteSpace(paymentId))
        {
            throw new InvalidOperationException("empty payment id");
        }
    }

    sw.Stop();
    return sw.Elapsed.TotalMilliseconds;
}

static async Task<double> TimedMarkAsync()
{
    // Prepare is setup (same prerequisite on every lane); only Mark is timed.
    string feePaymentId;
    if (BenchArgs.Lane == "direct")
    {
        var payerId = PaymentsModuleHost.DemoPayerId;
        var meetingFeeId = await PaymentsModuleHost.Module.ExecuteCommandAsync(
            new CreateMeetingFeeCommand(Guid.NewGuid(), payerId, Guid.NewGuid(), 100m, "PLN"));
        var paymentId = await PaymentsModuleHost.Module.ExecuteCommandAsync(
            new CreateMeetingFeePaymentCommand(meetingFeeId));
        feePaymentId = paymentId.ToString("D");
    }
    else
    {
        feePaymentId = GraftFacade.PrepareMeetingFeePayment(100d, "PLN");
    }

    var sw = Stopwatch.StartNew();
    if (BenchArgs.Lane == "direct")
    {
        await PaymentsModuleHost.Module.ExecuteCommandAsync(
            new MarkMeetingFeePaymentAsPaidCommand(Guid.Parse(feePaymentId)));
    }
    else
    {
        var ok = GraftFacade.MarkMeetingFeePaymentAsPaid(feePaymentId);
        if (!ok)
        {
            throw new InvalidOperationException("Mark returned false");
        }
    }

    sw.Stop();
    return sw.Elapsed.TotalMilliseconds;
}

static double Percentile(IReadOnlyList<double> sorted, double p)
{
    if (sorted.Count == 0)
    {
        return 0;
    }

    if (sorted.Count == 1)
    {
        return sorted[0];
    }

    var idx = (sorted.Count - 1) * p;
    var lo = (int)Math.Floor(idx);
    var hi = (int)Math.Ceiling(idx);
    if (lo == hi)
    {
        return sorted[lo];
    }

    var w = idx - lo;
    return sorted[lo] * (1 - w) + sorted[hi] * w;
}

static double Round(double v) => Math.Round(v, 3, MidpointRounding.AwayFromZero);

sealed record OpResult(List<double> SamplesMs, int Errors)
{
    public int Count => SamplesMs.Count;
    public double MeanMs => SamplesMs.Count == 0 ? 0 : SamplesMs.Average();
}
