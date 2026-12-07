using graft.nuget.CompanyName.MyMeetings.Graft.PaymentsReceiver;

static string DefaultPublishDll()
{
    // fixtures/payments-caller → ../../PaymentsReceiver/publish/...
    var here = AppContext.BaseDirectory;
    var candidates = new[]
    {
        Environment.GetEnvironmentVariable("GRAFT_PAYMENTS_PUBLISH_DLL"),
        Path.GetFullPath(Path.Combine(here, "..", "..", "..", "..", "PaymentsReceiver", "publish",
            "CompanyName.MyMeetings.Graft.PaymentsReceiver.dll")),
        Path.GetFullPath(Path.Combine(Directory.GetCurrentDirectory(), "..", "PaymentsReceiver", "publish",
            "CompanyName.MyMeetings.Graft.PaymentsReceiver.dll")),
        Path.GetFullPath(Path.Combine(Directory.GetCurrentDirectory(), "PaymentsReceiver", "publish",
            "CompanyName.MyMeetings.Graft.PaymentsReceiver.dll")),
    };
    foreach (var c in candidates)
    {
        if (!string.IsNullOrWhiteSpace(c) && File.Exists(c))
        {
            return c;
        }
    }

    throw new InvalidOperationException(
        "Publish DLL not found. Run: dotnet publish -c Release -o src/Graft/PaymentsReceiver/publish src/Graft/PaymentsReceiver " +
        "or set GRAFT_PAYMENTS_PUBLISH_DLL.");
}

static void Configure(string mode, string? publishDll)
{
    if (mode == "remote")
    {
        GraftConfig.Host = "ws://127.0.0.1:9080/ws";
        GraftConfig.Module = "companyname.mymeetings.graft.paymentsreceiver";
        GraftConfig.Stateless = true;
    }
    else
    {
        GraftConfig.Host = "inmemory";
        GraftConfig.Module = publishDll ?? DefaultPublishDll();
        GraftConfig.Stateless = true;
    }
}

var mode = args.Length > 0 ? args[0] : "remote";
var dll = args.Length > 1 ? args[1] : null;
Configure(mode, dll);
Console.WriteLine($"MODE={mode}");
var paymentId = PaymentsReceiverFacade.BuySubscription("Month", "PL", 60d, "PLN");
Console.WriteLine($"BuySubscription => {paymentId}");
var feePaymentId = PaymentsReceiverFacade.PrepareMeetingFeePayment(100d, "PLN");
Console.WriteLine($"PrepareMeetingFeePayment => {feePaymentId}");
var ok = PaymentsReceiverFacade.MarkMeetingFeePaymentAsPaid(feePaymentId);
Console.WriteLine($"MarkMeetingFeePaymentAsPaid => {ok}");
