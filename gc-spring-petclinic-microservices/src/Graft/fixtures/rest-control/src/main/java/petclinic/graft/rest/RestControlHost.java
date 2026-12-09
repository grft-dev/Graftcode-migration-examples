package petclinic.graft.rest;

import com.sun.net.httpserver.HttpExchange;
import com.sun.net.httpserver.HttpServer;
import org.springframework.samples.petclinic.graft.customers.CustomersReceiverFacade;
import org.springframework.samples.petclinic.graft.visits.VisitsReceiverFacade;

import java.io.IOException;
import java.io.OutputStream;
import java.net.InetSocketAddress;
import java.net.URLDecoder;
import java.nio.charset.StandardCharsets;
import java.util.HashMap;
import java.util.Map;
import java.util.concurrent.Executors;

/**
 * Fair REST control: same CustomersReceiverFacade / VisitsReceiverFacade domain
 * over JDK HttpServer — mirrors Spring Cloud WebClient glue targets without Eureka.
 */
public final class RestControlHost {

    public static void main(String[] args) throws Exception {
        int port = Integer.parseInt(System.getenv().getOrDefault("REST_PORT", "7070"));
        HttpServer server = HttpServer.create(new InetSocketAddress("127.0.0.1", port), 0);

        server.createContext("/owners/", exchange -> {
            if (!"GET".equalsIgnoreCase(exchange.getRequestMethod())) {
                respond(exchange, 405, "method not allowed");
                return;
            }
            String path = exchange.getRequestURI().getPath(); // /owners/{id}
            String[] parts = path.split("/");
            if (parts.length < 3) {
                respond(exchange, 400, "owner id required");
                return;
            }
            int ownerId = Integer.parseInt(parts[2]);
            String json = CustomersReceiverFacade.getOwnerJson(ownerId);
            if (json.isEmpty()) {
                respond(exchange, 404, "owner not found");
                return;
            }
            respondJson(exchange, 200, json);
        });

        server.createContext("/pets/exists/", exchange -> {
            String path = exchange.getRequestURI().getPath();
            String[] parts = path.split("/");
            int petId = Integer.parseInt(parts[parts.length - 1]);
            boolean exists = CustomersReceiverFacade.petExists(petId);
            respondJson(exchange, 200, "{\"exists\":" + exists + "}");
        });

        server.createContext("/pets/visits", exchange -> {
            Map<String, String> q = query(exchange.getRequestURI().getRawQuery());
            String petId = q.getOrDefault("petId", "");
            String json = VisitsReceiverFacade.getVisitsJsonForPets(petId);
            respondJson(exchange, 200, json);
        });

        server.createContext("/owners/x/pets/", exchange -> {
            // POST /owners/*/pets/{petId}/visits?description=
            if (!"POST".equalsIgnoreCase(exchange.getRequestMethod())) {
                respond(exchange, 405, "method not allowed");
                return;
            }
            String path = exchange.getRequestURI().getPath();
            // /owners/x/pets/{petId}/visits
            String[] parts = path.split("/");
            int petId = Integer.parseInt(parts[4]);
            Map<String, String> q = query(exchange.getRequestURI().getRawQuery());
            String description = q.getOrDefault("description", "checkup");
            if (!CustomersReceiverFacade.petExists(petId)) {
                respond(exchange, 404, "pet not found");
                return;
            }
            int id = VisitsReceiverFacade.createVisit(petId, description);
            respondJson(exchange, 201, "{\"id\":" + id + "}");
        });

        server.createContext("/ping", exchange ->
            respondJson(exchange, 200, "{\"customers\":" + CustomersReceiverFacade.ping()
                + ",\"visits\":" + VisitsReceiverFacade.ping() + "}"));

        server.createContext("/aggregate/owners/", exchange -> {
            String path = exchange.getRequestURI().getPath();
            String[] parts = path.split("/");
            int ownerId = Integer.parseInt(parts[parts.length - 1]);
            String ownerJson = CustomersReceiverFacade.getOwnerJson(ownerId);
            if (ownerJson.isEmpty()) {
                respond(exchange, 404, "owner not found");
                return;
            }
            String petIds = CustomersReceiverFacade.getPetIdsCsv(ownerId);
            String visitsJson = VisitsReceiverFacade.getVisitsJsonForPets(petIds);
            String merged = "{\"owner\":" + ownerJson + ",\"visits\":" + visitsJson + "}";
            respondJson(exchange, 200, merged);
        });

        // Cached pool — avoid default single-thread executor (unfair vs Gateway).
        int threads = Integer.parseInt(System.getenv().getOrDefault("REST_THREADS", "16"));
        server.setExecutor(Executors.newFixedThreadPool(threads));
        server.start();
        System.out.println("REST control listening on http://127.0.0.1:" + port + " threads=" + threads);
        System.out.println("READY");
        Thread.currentThread().join();
    }

    private static Map<String, String> query(String raw) {
        Map<String, String> map = new HashMap<>();
        if (raw == null || raw.isBlank()) {
            return map;
        }
        for (String pair : raw.split("&")) {
            int eq = pair.indexOf('=');
            if (eq < 0) {
                map.put(URLDecoder.decode(pair, StandardCharsets.UTF_8), "");
            } else {
                map.put(
                    URLDecoder.decode(pair.substring(0, eq), StandardCharsets.UTF_8),
                    URLDecoder.decode(pair.substring(eq + 1), StandardCharsets.UTF_8));
            }
        }
        return map;
    }

    private static void respondJson(HttpExchange exchange, int code, String body) throws IOException {
        byte[] bytes = body.getBytes(StandardCharsets.UTF_8);
        exchange.getResponseHeaders().add("Content-Type", "application/json; charset=utf-8");
        exchange.sendResponseHeaders(code, bytes.length);
        try (OutputStream os = exchange.getResponseBody()) {
            os.write(bytes);
        }
    }

    private static void respond(HttpExchange exchange, int code, String body) throws IOException {
        byte[] bytes = body.getBytes(StandardCharsets.UTF_8);
        exchange.getResponseHeaders().add("Content-Type", "text/plain; charset=utf-8");
        exchange.sendResponseHeaders(code, bytes.length);
        try (OutputStream os = exchange.getResponseBody()) {
            os.write(bytes);
        }
    }
}
