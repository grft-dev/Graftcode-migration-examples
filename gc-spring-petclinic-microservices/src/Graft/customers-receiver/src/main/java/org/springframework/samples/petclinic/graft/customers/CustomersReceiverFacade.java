package org.springframework.samples.petclinic.graft.customers;

import java.util.Map;

/**
 * Graftcode-authored portable façade over Petclinic customers (owners/pets).
 * Public surface uses only Graft-portable types (Java → Java): string, int, bool.
 * Collections are returned as JSON strings to avoid Unsupported map/List public surface.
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

    /** True when petId exists (visits/gateway can validate before recording a visit). */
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

    public static boolean ping() {
        CustomersStore.ensureSeeded();
        return true;
    }

    private static String toJson(Map<String, Object> map) {
        StringBuilder sb = new StringBuilder();
        writeValue(sb, map);
        return sb.toString();
    }

    @SuppressWarnings("unchecked")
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
