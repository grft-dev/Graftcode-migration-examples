package org.springframework.samples.petclinic.graft.visits;

import java.util.ArrayList;
import java.util.List;
import java.util.concurrent.ConcurrentHashMap;
import java.util.concurrent.atomic.AtomicInteger;
import java.util.stream.Collectors;

/**
 * In-memory visits store shaped after spring-petclinic-microservices visits-service.
 */
public final class VisitsStore {

    public record Visit(int id, int petId, String date, String description) {}

    private static final ConcurrentHashMap<Integer, Visit> VISITS = new ConcurrentHashMap<>();
    private static final AtomicInteger NEXT_ID = new AtomicInteger(1);
    private static volatile boolean seeded;

    private VisitsStore() {}

    public static synchronized void ensureSeeded() {
        if (seeded) {
            return;
        }
        // Sample visits aligned with seeded pets 1..8
        addSeed(1, "2013-01-01", "rabies shot");
        addSeed(1, "2013-01-02", "neutered");
        addSeed(2, "2013-01-03", "spayed");
        addSeed(3, "2013-01-04", "rabies shot");
        addSeed(7, "2013-01-05", "spayed");
        addSeed(8, "2013-01-06", "neutered");
        seeded = true;
    }

    private static void addSeed(int petId, String date, String description) {
        int id = NEXT_ID.getAndIncrement();
        VISITS.put(id, new Visit(id, petId, date, description));
    }

    public static List<Visit> findByPetIds(List<Integer> petIds) {
        ensureSeeded();
        return VISITS.values().stream()
            .filter(v -> petIds.contains(v.petId()))
            .sorted((a, b) -> Integer.compare(a.id(), b.id()))
            .collect(Collectors.toCollection(ArrayList::new));
    }

    public static int create(int petId, String description) {
        ensureSeeded();
        int id = NEXT_ID.getAndIncrement();
        String date = java.time.LocalDate.now().toString();
        VISITS.put(id, new Visit(id, petId, date, description == null ? "" : description));
        return id;
    }
}
