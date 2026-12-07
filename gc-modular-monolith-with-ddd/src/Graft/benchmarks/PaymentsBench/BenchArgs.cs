using System.Globalization;

namespace PaymentsBench;

internal static class BenchArgs
{
    public static string Lane = "direct";
    public static string Op = "both";
    public static int Warmup = 20;
    public static int Iterations = 100;
    public static int Concurrency = 1;
    public static string OutPath = "";
    public static string PublishDll = ResolveDefaultPublishDll();

    public static void Parse(string[] argv)
    {
        for (var i = 0; i < argv.Length; i++)
        {
            string Next() => i + 1 < argv.Length ? argv[++i] : throw new ArgumentException($"Missing value for {argv[i]}");
            switch (argv[i])
            {
                case "--lane": Lane = Next(); break;
                case "--op": Op = Next(); break;
                case "--warmup": Warmup = int.Parse(Next(), CultureInfo.InvariantCulture); break;
                case "--iterations": Iterations = int.Parse(Next(), CultureInfo.InvariantCulture); break;
                case "--concurrency": Concurrency = int.Parse(Next(), CultureInfo.InvariantCulture); break;
                case "--out": OutPath = Next(); break;
                case "--publish-dll": PublishDll = Next(); break;
                default: throw new ArgumentException($"Unknown arg {argv[i]}");
            }
        }
    }

    private static string ResolveDefaultPublishDll()
    {
        var fromEnv = Environment.GetEnvironmentVariable("GRAFT_PAYMENTS_PUBLISH_DLL");
        if (!string.IsNullOrWhiteSpace(fromEnv))
        {
            return fromEnv;
        }

        // benchmarks/PaymentsBench → ../../PaymentsReceiver/publish/...
        var rel = Path.Combine("..", "..", "PaymentsReceiver", "publish",
            "CompanyName.MyMeetings.Graft.PaymentsReceiver.dll");
        return Path.GetFullPath(Path.Combine(Directory.GetCurrentDirectory(), rel));
    }
}
