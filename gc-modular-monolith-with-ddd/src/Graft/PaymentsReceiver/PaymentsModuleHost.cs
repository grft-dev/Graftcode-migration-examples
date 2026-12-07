using CompanyName.MyMeetings.BuildingBlocks.Infrastructure.Emails;
using CompanyName.MyMeetings.BuildingBlocks.Infrastructure.EventBus;
using CompanyName.MyMeetings.Modules.Payments.Application.Contracts;
using CompanyName.MyMeetings.Modules.Payments.Application.PriceListItems.CreatePriceListItem;
using CompanyName.MyMeetings.Modules.Payments.Application.PriceListItems.GetPriceListItems;
using CompanyName.MyMeetings.Modules.Payments.Domain.PriceListItems;
using CompanyName.MyMeetings.Modules.Payments.Domain.Subscriptions;
using CompanyName.MyMeetings.Modules.Payments.Infrastructure;
using CompanyName.MyMeetings.Modules.Payments.Infrastructure.Configuration;
using Serilog;

namespace CompanyName.MyMeetings.Graft.PaymentsReceiver;

/// <summary>
/// Boots Payments Autofac composition root once per process for Gateway / in-memory Graft.
/// </summary>
internal static class PaymentsModuleHost
{
    /// <summary>Seeded payer from Scripts/SeedDatabase.sql.</summary>
    public static readonly Guid DemoPayerId = Guid.Parse("2EBFECFC-ED13-43B8-B516-6AC89D51C510");

    private static readonly object Gate = new();
    private static bool _started;
    private static IPaymentsModule? _module;
    private static GraftExecutionContext? _executionContext;

    public static IPaymentsModule Module
    {
        get
        {
            EnsureStarted();
            return _module!;
        }
    }

    public static GraftExecutionContext ExecutionContext
    {
        get
        {
            EnsureStarted();
            return _executionContext!;
        }
    }

    public static void EnsureStarted()
    {
        if (_started)
        {
            return;
        }

        lock (Gate)
        {
            if (_started)
            {
                return;
            }

            var connectionString = ResolveConnectionString();
            // GRAFT_PAYMENTS_LOG_LEVEL=Warning|Error|Fatal keeps benches comparable (less console I/O).
            var minLevel = ResolveLogLevel();
            var logger = new LoggerConfiguration()
                .Enrich.FromLogContext()
                .MinimumLevel.Is(minLevel)
                .WriteTo.Console(
                    outputTemplate:
                    "[{Timestamp:HH:mm:ss} {Level:u3}] [PaymentsGraft] {Message:lj}{NewLine}{Exception}")
                .CreateLogger();

            _executionContext = new GraftExecutionContext(DemoPayerId);
            var emails = new EmailsConfiguration("graft-demo@mymeetings.local");
            var eventsBus = new InMemoryEventBusClient(logger);

            // Quartz on: matches integration-test host; needed for outbox/internal-command processing.
            PaymentsStartup.Initialize(
                connectionString,
                _executionContext,
                logger,
                emails,
                eventsBus,
                runQuartz: true);

            _module = new PaymentsModule();
            SeedPriceList(_module).GetAwaiter().GetResult();
            _started = true;
            logger.Information(
                "Payments module started for Graft. PayerId={PayerId}",
                DemoPayerId);
        }
    }

    private static Serilog.Events.LogEventLevel ResolveLogLevel()
    {
        var raw = Environment.GetEnvironmentVariable("GRAFT_PAYMENTS_LOG_LEVEL");
        if (Enum.TryParse<Serilog.Events.LogEventLevel>(raw, ignoreCase: true, out var level))
        {
            return level;
        }

        return Serilog.Events.LogEventLevel.Information;
    }

    private static string ResolveConnectionString()
    {
        var candidates = new[]
        {
            Environment.GetEnvironmentVariable("GRAFT_PAYMENTS_CONNECTION_STRING"),
            Environment.GetEnvironmentVariable("Meetings_MeetingsConnectionString"),
            Environment.GetEnvironmentVariable("ASPNETCORE_MyMeetings_IntegrationTests_ConnectionString"),
        };

        foreach (var c in candidates)
        {
            if (!string.IsNullOrWhiteSpace(c))
            {
                return c;
            }
        }

        throw new InvalidOperationException(
            "Set GRAFT_PAYMENTS_CONNECTION_STRING (or Meetings_MeetingsConnectionString) to the MyMeetings SQL connection string. " +
            "Do not commit secrets; local docker-compose documents the demo SA password for port 1445.");
    }

    private static async Task SeedPriceList(IPaymentsModule module)
    {
        // PriceForSubscriptionMustBeDefinedRule requires exactly ONE matching row
        // (country + period + category). Skip seed if PL Month/New already present.
        var existing = await module.ExecuteQueryAsync(new GetPriceListItemsQuery());
        var hasPlMonth = existing.Count(x =>
            x.CountryCode == "PL" &&
            x.SubscriptionPeriodCode == SubscriptionPeriod.Month.Code &&
            x.CategoryCode == PriceListItemCategory.New.Code) == 1;
        if (hasPlMonth)
        {
            return;
        }

        if (existing.Any(x =>
                x.CountryCode == "PL" &&
                x.SubscriptionPeriodCode == SubscriptionPeriod.Month.Code &&
                x.CategoryCode == PriceListItemCategory.New.Code))
        {
            throw new InvalidOperationException(
                "Duplicate PL/Month/New price list rows detected. Deduplicate payments.PriceListItems " +
                "(rule requires exactly one match).");
        }

        await module.ExecuteCommandAsync(new CreatePriceListItemCommand(
            SubscriptionPeriod.Month.Code,
            PriceListItemCategory.New.Code,
            "PL",
            60m,
            "PLN"));

        await module.ExecuteCommandAsync(new CreatePriceListItemCommand(
            SubscriptionPeriod.Month.Code,
            PriceListItemCategory.New.Code,
            "US",
            15m,
            "USD"));

        await WaitForPriceListAsync(module, minCount: 2, timeoutMs: 15000);
    }

    private static async Task WaitForPriceListAsync(IPaymentsModule module, int minCount, int timeoutMs)
    {
        var deadline = DateTime.UtcNow.AddMilliseconds(timeoutMs);
        while (DateTime.UtcNow < deadline)
        {
            var items = await module.ExecuteQueryAsync(new GetPriceListItemsQuery());
            if (items.Count >= minCount)
            {
                return;
            }

            await Task.Delay(250);
        }

        throw new TimeoutException(
            $"Price list read model not ready after {timeoutMs}ms (need >= {minCount} active items). " +
            "Check SqlStreamStore projectors / payments.SubscriptionCheckpoints.");
    }
}
