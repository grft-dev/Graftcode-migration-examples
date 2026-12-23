namespace cartservice.services;

public sealed class CartItemDto
{
    public string ProductId { get; set; } = "";
    public int Quantity { get; set; }
}

public sealed class CartDto
{
    public string UserId { get; set; } = "";
    public CartItemDto[] Items { get; set; } = System.Array.Empty<CartItemDto>();
}
