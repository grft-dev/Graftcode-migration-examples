using CompanyName.MyMeetings.Modules.Payments.Application.MeetingFees.CreateMeetingFee;
using CompanyName.MyMeetings.Modules.Payments.Application.MeetingFees.CreateMeetingFeePayment;
using CompanyName.MyMeetings.Modules.Payments.Application.MeetingFees.MarkMeetingFeePaymentAsPaid;
using CompanyName.MyMeetings.Modules.Payments.Application.Subscriptions.BuySubscription;

namespace CompanyName.MyMeetings.Graft.PaymentsReceiver;

/// <summary>
/// Week-1 Graft Receiver for the Payments module boundary.
/// Portable surface only — maps to real <c>IPaymentsModule</c> commands.
/// Money uses <see cref="double"/> on the Graft surface (not <c>decimal</c>):
/// .NET→.NET Graft generation exposes Caller <c>double</c>, and Hypertube fails
/// converting Double→Decimal when the Receiver signature uses decimal.
/// </summary>
public static class PaymentsReceiverFacade
{
    /// <summary>
    /// Buys a subscription for the demo payer (seeded UserId).
    /// Maps Graft <paramref name="value"/> double → command decimal.
    /// </summary>
    /// <returns>Subscription payment id as Guid string.</returns>
    public static string BuySubscription(
        string subscriptionTypeCode,
        string countryCode,
        double value,
        string currency)
    {
        PaymentsModuleHost.EnsureStarted();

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

        var money = Convert.ToDecimal(value);
        var paymentId = PaymentsModuleHost.Module
            .ExecuteCommandAsync(new BuySubscriptionCommand(
                subscriptionTypeCode,
                countryCode,
                money,
                currency))
            .GetAwaiter()
            .GetResult();

        return paymentId.ToString("D");
    }

    /// <summary>
    /// Creates a meeting fee + payment for the demo payer (harness helper for Mark*).
    /// Not part of the minimal API dual-path; used so E2E can exercise MarkMeetingFeePaymentAsPaid.
    /// </summary>
    public static string PrepareMeetingFeePayment(double feeValue, string currency)
    {
        PaymentsModuleHost.EnsureStarted();

        if (feeValue <= 0)
        {
            throw new ArgumentOutOfRangeException(nameof(feeValue));
        }

        if (string.IsNullOrWhiteSpace(currency))
        {
            throw new ArgumentException("currency required", nameof(currency));
        }

        var payerId = PaymentsModuleHost.DemoPayerId;
        var meetingId = Guid.NewGuid();
        var money = Convert.ToDecimal(feeValue);

        var meetingFeeId = PaymentsModuleHost.Module
            .ExecuteCommandAsync(new CreateMeetingFeeCommand(
                Guid.NewGuid(),
                payerId,
                meetingId,
                money,
                currency))
            .GetAwaiter()
            .GetResult();

        var meetingFeePaymentId = PaymentsModuleHost.Module
            .ExecuteCommandAsync(new CreateMeetingFeePaymentCommand(meetingFeeId))
            .GetAwaiter()
            .GetResult();

        return meetingFeePaymentId.ToString("D");
    }

    /// <summary>Marks an existing meeting-fee payment as paid.</summary>
    public static bool MarkMeetingFeePaymentAsPaid(string meetingFeePaymentId)
    {
        PaymentsModuleHost.EnsureStarted();

        if (!Guid.TryParse(meetingFeePaymentId, out var id))
        {
            throw new ArgumentException("meetingFeePaymentId must be a Guid string", nameof(meetingFeePaymentId));
        }

        PaymentsModuleHost.Module
            .ExecuteCommandAsync(new MarkMeetingFeePaymentAsPaidCommand(id))
            .GetAwaiter()
            .GetResult();

        return true;
    }
}
