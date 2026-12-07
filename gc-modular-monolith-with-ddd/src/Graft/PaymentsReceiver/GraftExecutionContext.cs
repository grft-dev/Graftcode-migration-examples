using CompanyName.MyMeetings.BuildingBlocks.Application;

namespace CompanyName.MyMeetings.Graft.PaymentsReceiver;

/// <summary>
/// Fixed execution context for Gateway-hosted Payments calls.
/// Defaults to the seeded demo payer from SeedDatabase.sql.
/// </summary>
internal sealed class GraftExecutionContext : IExecutionContextAccessor
{
    public GraftExecutionContext(Guid userId)
    {
        UserId = userId;
        CorrelationId = Guid.NewGuid();
        IsAvailable = true;
    }

    public Guid UserId { get; private set; }

    public Guid CorrelationId { get; }

    public bool IsAvailable { get; }

    public void SetUserId(Guid userId) => UserId = userId;
}
