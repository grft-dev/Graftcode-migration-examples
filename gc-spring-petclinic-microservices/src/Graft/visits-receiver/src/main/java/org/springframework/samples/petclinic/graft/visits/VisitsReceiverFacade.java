package org.springframework.samples.petclinic.graft.visits;

import java.util.ArrayList;
import java.util.Arrays;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.stream.Collectors;

/**
 * Graftcode-authored portable façade over Petclinic visits.
 * petIds arrive as CSV string (portable); visits returned as JSON string.
 */
public final class VisitsReceiverFacade {

    private VisitsReceiverFacade() {}

    /**
     * Visits for pet ids as JSON: {"items":[{"id":N,"petId":N,"date":"...","description":"..."},...]}.
     * Mirrors visits-service GET /pets/visits?petId=…
     */
    public static String getVisitsJsonForPets(String petIdsCsv) {
        List<Integer> petIds = parseCsv(petIdsCsv);
        List<VisitsStore.Visit> visits = VisitsStore.findByPetIds(petIds);
        Map<String, Object> root = new LinkedHashMap<>();
        List<Map<String, Object>> items = new ArrayList<>();
        for (VisitsStore.Visit v : visits) {
            Map<String, Object> m = new LinkedHashMap<>();
            m.put("id", v.id());
            m.put("petId", v.petId());
            m.put("date", v.date());
            m.put("description", v.description());
            items.add(m);
        }
        root.put("items", items);
        return toJson(root);
    }

    /** Create a visit; returns new visit id. Does not validate pet (callers may use Customers.petExists). */
    public static int createVisit(int petId, String description) {
        if (petId < 1) {
            throw new IllegalArgumentException("petId must be >= 1");
        }
        return VisitsStore.create(petId, description);
    }

    public static boolean ping() {
        VisitsStore.ensureSeeded();
        return true;
    }

    private static List<Integer> parseCsv(String petIdsCsv) {
        if (petIdsCsv == null || petIdsCsv.isBlank()) {
            return List.of();
        }
        return Arrays.stream(petIdsCsv.split(","))
            .map(String::trim)
            .filter(s -> !s.isEmpty())
            .map(Integer::parseInt)
            .collect(Collectors.toList());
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
