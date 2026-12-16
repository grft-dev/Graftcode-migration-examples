namespace MyMeetings.Graft.PaymentsReceiver;

/// <summary>
/// Day-7 Graft Receiver — Payments-style portable surface for .NET → Python 3.
/// Inspired by day-1 <c>PaymentsReceiverFacade</c> ops from
/// kgrzybek/modular-monolith-with-ddd (MIT), but backed by an in-process store
/// (no SQL / Autofac) so the polyglot pip-install path stays surgical.
/// Money uses <see cref="double"/> (not <c>decimal</c>) for Graft portability.
/// </summary>
public static class PaymentsReceiverFacade
{
    public static string Ping() => PaymentStore.Ping();

    public static bool ResetStore()
    {
        PaymentStore.Reset();
        return true;
    }

    /// <summary>Buys a Month/PL or Month/US subscription; returns payment id.</summary>
    public static string BuySubscription(
        string subscriptionTypeCode,
        string countryCode,
        double value,
        string currency) =>
        PaymentStore.BuySubscription(subscriptionTypeCode, countryCode, value, currency);

    /// <summary>Creates a meeting-fee payment (harness helper for Mark*).</summary>
    public static string PrepareMeetingFeePayment(double feeValue, string currency) =>
        PaymentStore.PrepareMeetingFeePayment(feeValue, currency);

    /// <summary>Marks an existing meeting-fee payment as paid.</summary>
    public static bool MarkMeetingFeePaymentAsPaid(string meetingFeePaymentId) =>
        PaymentStore.MarkMeetingFeePaymentAsPaid(meetingFeePaymentId);

    /// <summary>JSON snapshot of a subscription payment, or empty string if missing.</summary>
    public static string GetSubscriptionJson(string paymentId) =>
        PaymentStore.GetSubscriptionJson(paymentId);

    /// <summary>JSON snapshot of a meeting-fee payment, or empty string if missing.</summary>
    public static string GetMeetingFeeJson(string paymentId) =>
        PaymentStore.GetMeetingFeeJson(paymentId);

    public static int CountSubscriptions() => PaymentStore.CountSubscriptions();

    public static int CountMeetingFees() => PaymentStore.CountMeetingFees();
}
