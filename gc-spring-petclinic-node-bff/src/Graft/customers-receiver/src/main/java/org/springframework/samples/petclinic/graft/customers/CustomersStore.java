package org.springframework.samples.petclinic.graft.customers;

import java.util.ArrayList;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.Optional;
import java.util.concurrent.ConcurrentHashMap;
import java.util.concurrent.atomic.AtomicInteger;

/**
 * In-memory customers domain shaped after spring-petclinic-microservices
 * owners/pets sample data (Apache-2.0 upstream). Shared by Graft façade and REST control.
 * Surgical reuse of Day-3 store for Day-8 Java → Node BFF.
 */
public final class CustomersStore {

    public record Pet(int id, String name, String birthDate, String type) {}

    public record Owner(int id, String firstName, String lastName, String city, List<Pet> pets) {}

    private static final ConcurrentHashMap<Integer, Owner> OWNERS = new ConcurrentHashMap<>();
    private static final ConcurrentHashMap<Integer, Integer> PET_TO_OWNER = new ConcurrentHashMap<>();
    private static final AtomicInteger NEXT_OWNER = new AtomicInteger(10);
    private static final AtomicInteger NEXT_PET = new AtomicInteger(20);
    private static volatile boolean seeded;

    private CustomersStore() {}

    public static synchronized void ensureSeeded() {
        if (seeded) {
            return;
        }
        putOwner(1, "George", "Franklin", "Madison",
            List.of(new Pet(1, "Leo", "2010-09-07", "cat")));
        putOwner(2, "Betty", "Davis", "Sun Prairie",
            List.of(new Pet(2, "Basil", "2012-08-06", "hamster")));
        putOwner(3, "Eduardo", "Rodriquez", "McFarland",
            List.of(
                new Pet(3, "Rosy", "2011-04-17", "dog"),
                new Pet(4, "Jewel", "2010-03-07", "dog")));
        putOwner(4, "Harold", "Davis", "Windsor",
            List.of(new Pet(5, "Iggy", "2010-11-30", "lizard")));
        putOwner(5, "Peter", "McTavish", "Madison",
            List.of(new Pet(6, "George", "2010-01-20", "crocodile")));
        putOwner(6, "Jean", "Coleman", "Monona",
            List.of(
                new Pet(7, "Samantha", "2012-09-04", "cat"),
                new Pet(8, "Max", "2012-09-04", "cat")));
        seeded = true;
    }

    private static void putOwner(int id, String first, String last, String city, List<Pet> pets) {
        OWNERS.put(id, new Owner(id, first, last, city, List.copyOf(pets)));
        for (Pet pet : pets) {
            PET_TO_OWNER.put(pet.id(), id);
        }
        NEXT_OWNER.updateAndGet(v -> Math.max(v, id + 1));
        for (Pet pet : pets) {
            NEXT_PET.updateAndGet(v -> Math.max(v, pet.id() + 1));
        }
    }

    public static Optional<Owner> findOwner(int ownerId) {
        ensureSeeded();
        return Optional.ofNullable(OWNERS.get(ownerId));
    }

    public static Optional<Pet> findPet(int petId) {
        ensureSeeded();
        Integer ownerId = PET_TO_OWNER.get(petId);
        if (ownerId == null) {
            return Optional.empty();
        }
        Owner owner = OWNERS.get(ownerId);
        if (owner == null) {
            return Optional.empty();
        }
        return owner.pets().stream().filter(p -> p.id() == petId).findFirst();
    }

    public static boolean petExists(int petId) {
        return findPet(petId).isPresent();
    }

    public static String petIdsCsv(int ownerId) {
        return findOwner(ownerId)
            .map(o -> o.pets().stream().map(p -> Integer.toString(p.id())).reduce((a, b) -> a + "," + b).orElse(""))
            .orElse("");
    }

    public static Map<String, Object> ownerAsMap(Owner owner) {
        Map<String, Object> map = new LinkedHashMap<>();
        map.put("id", owner.id());
        map.put("firstName", owner.firstName());
        map.put("lastName", owner.lastName());
        map.put("city", owner.city());
        List<Map<String, Object>> pets = new ArrayList<>();
        for (Pet pet : owner.pets()) {
            Map<String, Object> p = new LinkedHashMap<>();
            p.put("id", pet.id());
            p.put("name", pet.name());
            p.put("birthDate", pet.birthDate());
            p.put("type", pet.type());
            pets.add(p);
        }
        map.put("pets", pets);
        return map;
    }
}
