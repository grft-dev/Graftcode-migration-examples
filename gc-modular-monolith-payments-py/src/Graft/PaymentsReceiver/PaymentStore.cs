using System.Collections.Concurrent;
using System.Text.Json;

namespace MyMeetings.Graft.PaymentsReceiver;

/// <summary>
/// In-process payments store for the Day-7 surgical fixture.
/// Mirrors the day-1 Payments façade ops without SQL / Autofac / Quartz.
/// Shared semantics with the REST control lane (see fixtures/rest-payments-control).
/// </summary>
internal static class PaymentStore
{
    private static readonly ConcurrentDictionary<string, SubscriptionPayment> Subscriptions = new();
    private static readonly ConcurrentDictionary<string, MeetingFeePayment> MeetingFees = new();

    // Seeded price list (PL/US Month) — same shape the day-1 monolith relied on.
    private static readonly HashSet<string> AllowedPlans = new(StringComparer.OrdinalIgnoreCase)
    {
        "Month|PL|PLN",
        "Month|US|USD",
    };

    public static string Ping() => "payments-ok";

    public static void Reset()
    {
        Subscriptions.Clear();
        MeetingFees.Clear();
    }

    public static string BuySubscription(
        string subscriptionTypeCode,
        string countryCode,
        double value,
        string currency)
    {
        if (string.IsNullOrWhiteSpace(subscriptionTypeCode))
        {
            throw new ArgumentException("subscriptionTypeCode required", nameof(subscriptionTypeCode));
        }

        if (string.IsNullOrWhiteSpace(countryCode))
        {
            throw new ArgumentException("countryCode required", nameof(countryCode));
        }

        if (string.IsNullOrWhiteSpace(currency))
        {
            throw new ArgumentException("currency required", nameof(currency));
        }

        if (value <= 0)
        {
            throw new ArgumentOutOfRangeException(nameof(value));
        }

        var planKey = $"{subscriptionTypeCode}|{countryCode}|{currency}";
        if (!AllowedPlans.Contains(planKey))
        {
            throw new InvalidOperationException($"Unknown price-list plan: {planKey}");
        }

        var id = Guid.NewGuid().ToString("D");
        var row = new SubscriptionPayment(
            id,
            subscriptionTypeCode,
            countryCode,
            value,
            currency,
            "WaitingForPayment",
            DateTimeOffset.UtcNow);
        if (!Subscriptions.TryAdd(id, row))
        {
            throw new InvalidOperationException("failed to record subscription payment");
        }

        return id;
    }

    public static string PrepareMeetingFeePayment(double feeValue, string currency)
    {
        if (feeValue <= 0)
        {
            throw new ArgumentOutOfRangeException(nameof(feeValue));
        }

        if (string.IsNullOrWhiteSpace(currency))
        {
            throw new ArgumentException("currency required", nameof(currency));
        }

        var id = Guid.NewGuid().ToString("D");
        var row = new MeetingFeePayment(
            id,
            feeValue,
            currency,
            "WaitingForPayment",
            DateTimeOffset.UtcNow);
        if (!MeetingFees.TryAdd(id, row))
        {
            throw new InvalidOperationException("failed to record meeting-fee payment");
        }

        return id;
    }

    public static bool MarkMeetingFeePaymentAsPaid(string meetingFeePaymentId)
    {
        if (!Guid.TryParse(meetingFeePaymentId, out _))
        {
            throw new ArgumentException("meetingFeePaymentId must be a Guid string", nameof(meetingFeePaymentId));
        }

        if (!MeetingFees.TryGetValue(meetingFeePaymentId, out var existing))
        {
            throw new InvalidOperationException($"meeting-fee payment not found: {meetingFeePaymentId}");
        }

        var updated = existing with { Status = "Paid" };
        if (!MeetingFees.TryUpdate(meetingFeePaymentId, updated, existing))
        {
            throw new InvalidOperationException("concurrent update on meeting-fee payment");
        }

        return true;
    }

    public static string GetSubscriptionJson(string paymentId)
    {
        if (!Subscriptions.TryGetValue(paymentId, out var row))
        {
            return "";
        }

        return JsonSerializer.Serialize(new
        {
            id = row.Id,
            subscriptionTypeCode = row.SubscriptionTypeCode,
            countryCode = row.CountryCode,
            value = row.Value,
            currency = row.Currency,
            status = row.Status,
        });
    }

    public static string GetMeetingFeeJson(string paymentId)
    {
        if (!MeetingFees.TryGetValue(paymentId, out var row))
        {
            return "";
        }

        return JsonSerializer.Serialize(new
        {
            id = row.Id,
            feeValue = row.FeeValue,
            currency = row.Currency,
            status = row.Status,
        });
    }

    public static int CountSubscriptions() => Subscriptions.Count;

    public static int CountMeetingFees() => MeetingFees.Count;

    private sealed record SubscriptionPayment(
        string Id,
        string SubscriptionTypeCode,
        string CountryCode,
        double Value,
        string Currency,
        string Status,
        DateTimeOffset CreatedAt);

    private sealed record MeetingFeePayment(
        string Id,
        double FeeValue,
        string Currency,
        string Status,
        DateTimeOffset CreatedAt);
}
