package org.springframework.samples.petclinic.graft.customers;

import java.util.Map;

/**
 * Graftcode-authored portable façade over Petclinic customers (owners/pets).
 * Day-8 pair: Java/JVM Receiver → Node.js Caller.
 *
 * <p><b>Numeric surface (long → JS hazard):</b> Java {@code long} / values above
 * {@code Number.MAX_SAFE_INTEGER} (2^53−1) are unsafe as JavaScript {@code number}.
 * This façade keeps IDs as {@code int} and returns wide integers as {@link String}
 * ({@link #getDemoEpochMillisString()}) so Node Callers stay exact. Do not add a
 * public {@code long} return type for this pair without a string/decimal strategy.
 *
 * <p>Collections are returned as JSON strings (Unsupported map/List public surface).
 */
public final class CustomersReceiverFacade {

    private CustomersReceiverFacade() {}

    /** Owner + pets as JSON string (mirrors customers-service GET /owners/{id} payload shape). */
    public static String getOwnerJson(int ownerId) {
        return CustomersStore.findOwner(ownerId)
            .map(CustomersStore::ownerAsMap)
            .map(CustomersReceiverFacade::toJson)
            .orElse("");
    }

    /** True when petId exists. */
    public static boolean petExists(int petId) {
        return CustomersStore.petExists(petId);
    }

    /** Comma-separated pet ids for an owner (portable substitute for List&lt;Integer&gt;). */
    public static String getPetIdsCsv(int ownerId) {
        return CustomersStore.petIdsCsv(ownerId);
    }

    /** Pet details as JSON, or empty string when missing. */
    public static String getPetJson(int petId) {
        return CustomersStore.findPet(petId)
            .map(pet -> {
                Map<String, Object> m = new java.util.LinkedHashMap<>();
                m.put("id", pet.id());
                m.put("name", pet.name());
                m.put("birthDate", pet.birthDate());
                m.put("type", pet.type());
                return toJson(m);
            })
            .orElse("");
    }

    /**
     * Safe cross-language encoding of a Java {@code long}-width value (epoch millis).
     * Node Callers must treat the result as a string, not {@code Number(…)}.
     */
    public static String getDemoEpochMillisString() {
        return Long.toString(System.currentTimeMillis());
    }

    public static boolean ping() {
        CustomersStore.ensureSeeded();
        return true;
    }

    private static String toJson(Map<String, Object> map) {
        StringBuilder sb = new StringBuilder();
        writeValue(sb, map);
        return sb.toString();
    }

    private static void writeValue(StringBuilder sb, Object value) {
        if (value == null) {
            sb.append("null");
        } else if (value instanceof String s) {
            sb.append('"').append(escape(s)).append('"');
        } else if (value instanceof Number || value instanceof Boolean) {
            sb.append(value);
        } else if (value instanceof Map<?, ?> m) {
            sb.append('{');
            boolean first = true;
            for (Map.Entry<?, ?> e : m.entrySet()) {
                if (!first) {
                    sb.append(',');
                }
                first = false;
                sb.append('"').append(escape(String.valueOf(e.getKey()))).append('"').append(':');
                writeValue(sb, e.getValue());
            }
            sb.append('}');
        } else if (value instanceof Iterable<?> it) {
            sb.append('[');
            boolean first = true;
            for (Object o : it) {
                if (!first) {
                    sb.append(',');
                }
                first = false;
                writeValue(sb, o);
            }
            sb.append(']');
        } else {
            sb.append('"').append(escape(String.valueOf(value))).append('"');
        }
    }

    private static String escape(String s) {
        return s.replace("\\", "\\\\").replace("\"", "\\\"");
    }
}
