package petclinic.graft.rest;

import com.sun.net.httpserver.HttpExchange;
import com.sun.net.httpserver.HttpServer;
import org.springframework.samples.petclinic.graft.customers.CustomersReceiverFacade;

import java.io.IOException;
import java.io.OutputStream;
import java.net.InetSocketAddress;
import java.nio.charset.StandardCharsets;
import java.util.concurrent.Executors;

/**
 * Fair REST control: same CustomersReceiverFacade over JDK HttpServer —
 * Node BFF would otherwise call this via HTTP instead of Graft.
 * Uses a thread pool (not single-thread default) for fair A/B vs Gateway.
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
            String path = exchange.getRequestURI().getPath();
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

        server.createContext("/pets/ids/", exchange -> {
            String path = exchange.getRequestURI().getPath();
            String[] parts = path.split("/");
            int ownerId = Integer.parseInt(parts[parts.length - 1]);
            String csv = CustomersReceiverFacade.getPetIdsCsv(ownerId);
            respondJson(exchange, 200, "{\"petIds\":\"" + csv + "\"}");
        });

        server.createContext("/demo/epoch-millis", exchange ->
            respondJson(exchange, 200,
                "{\"epochMillis\":\"" + CustomersReceiverFacade.getDemoEpochMillisString() + "\"}"));

        server.createContext("/ping", exchange ->
            respondJson(exchange, 200, "{\"customers\":" + CustomersReceiverFacade.ping() + "}"));

        // Aggregate shape matching Node BFF smoke/bench (owner + petIds + petExists).
        server.createContext("/bff/owners/", exchange -> {
            String path = exchange.getRequestURI().getPath();
            String[] parts = path.split("/");
            int ownerId = Integer.parseInt(parts[parts.length - 1]);
            String ownerJson = CustomersReceiverFacade.getOwnerJson(ownerId);
            if (ownerJson.isEmpty()) {
                respond(exchange, 404, "owner not found");
                return;
            }
            String petIds = CustomersReceiverFacade.getPetIdsCsv(ownerId);
            boolean petOk = CustomersReceiverFacade.petExists(1);
            String epoch = CustomersReceiverFacade.getDemoEpochMillisString();
            String merged = "{\"owner\":" + ownerJson
                + ",\"petIds\":\"" + petIds + "\""
                + ",\"petExists1\":" + petOk
                + ",\"epochMillis\":\"" + epoch + "\"}";
            respondJson(exchange, 200, merged);
        });

        int threads = Integer.parseInt(System.getenv().getOrDefault("REST_THREADS", "16"));
        server.setExecutor(Executors.newFixedThreadPool(threads));
        server.start();
        System.out.println("REST control listening on http://127.0.0.1:" + port + " threads=" + threads);
        System.out.println("READY");
        Thread.currentThread().join();
    }

    private static void respondJson(HttpExchange exchange, int code, String body) throws IOException {
        byte[] bytes = body.getBytes(StandardCharsets.UTF_8);
        exchange.getResponseHeaders().set("Content-Type", "application/json; charset=utf-8");
        exchange.sendResponseHeaders(code, bytes.length);
        try (OutputStream os = exchange.getResponseBody()) {
            os.write(bytes);
        }
    }

    private static void respond(HttpExchange exchange, int code, String body) throws IOException {
        byte[] bytes = body.getBytes(StandardCharsets.UTF_8);
        exchange.getResponseHeaders().set("Content-Type", "text/plain; charset=utf-8");
        exchange.sendResponseHeaders(code, bytes.length);
        try (OutputStream os = exchange.getResponseBody()) {
            os.write(bytes);
        }
    }
}
