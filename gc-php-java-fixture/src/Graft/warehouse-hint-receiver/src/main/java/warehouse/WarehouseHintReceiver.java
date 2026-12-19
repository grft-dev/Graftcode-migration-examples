package warehouse;

/**
 * Tiny Java Receiver used only for the Day-14 reverse smoke (Java → PHP).
 * First-party language-coverage fixture — not a migration.
 */
public final class WarehouseHintReceiver {
    private WarehouseHintReceiver() {}

    public static String ping() {
        return "warehouse-ok";
    }

    public static int binCount() {
        return 3;
    }

    public static String hintForSku(String sku) {
        if (sku == null || sku.isBlank()) {
            return "ERR_EMPTY_SKU";
        }
        return "BIN-" + sku.toUpperCase();
    }
}
