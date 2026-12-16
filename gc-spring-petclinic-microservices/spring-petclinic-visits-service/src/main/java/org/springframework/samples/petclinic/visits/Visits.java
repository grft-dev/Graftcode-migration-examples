package org.springframework.samples.petclinic.visits;

import org.springframework.samples.petclinic.visits.model.Visit;
import org.springframework.samples.petclinic.visits.model.VisitRepository;
import org.springframework.samples.petclinic.visits.web.dto.VisitDto;

import java.text.SimpleDateFormat;
import java.util.ArrayList;
import java.util.Date;
import java.util.List;

/** Graft Receiver — was VisitResource. */
public final class Visits {

    private static final ThreadLocal<SimpleDateFormat> ISO =
        ThreadLocal.withInitial(() -> new SimpleDateFormat("yyyy-MM-dd"));

    private static volatile VisitRepository visits;

    private Visits() {}

    public static void bind(VisitRepository repo) {
        visits = repo;
    }

    public static void unbind() {
        visits = null;
    }

    private static void ensure() {
        if (visits == null) {
            VisitsJpaHost.ensureBound();
        }
    }

    public static boolean ping() {
        ensure();
        return true;
    }

    public static VisitDto createVisit(int petId, String description, String date) {
        ensure();
        if (petId < 1) {
            throw new IllegalArgumentException("petId must be >= 1");
        }
        Visit visit = new Visit();
        visit.setPetId(petId);
        visit.setDescription(description == null ? "" : description);
        if (date != null && !date.isBlank()) {
            try {
                visit.setDate(ISO.get().parse(date));
            } catch (Exception e) {
                throw new IllegalArgumentException("date must be yyyy-MM-dd", e);
            }
        }
        return toDto(visits.save(visit));
    }

    public static VisitDto[] readForPet(int petId) {
        ensure();
        if (petId < 1) {
            throw new IllegalArgumentException("petId must be >= 1");
        }
        return toArray(visits.findByPetId(petId));
    }

    /** CSV pet ids — Graft baseline has no List/varargs on public surface. */
    public static VisitDto[] readForPets(String petIdsCsv) {
        ensure();
        return toArray(visits.findByPetIdIn(parseCsv(petIdsCsv)));
    }

    private static List<Integer> parseCsv(String csv) {
        if (csv == null || csv.isBlank()) {
            throw new IllegalArgumentException("petIdsCsv required");
        }
        String[] parts = csv.split(",");
        List<Integer> ids = new ArrayList<>(parts.length);
        for (String p : parts) {
            String t = p.trim();
            if (!t.isEmpty()) {
                ids.add(Integer.parseInt(t));
            }
        }
        if (ids.isEmpty()) {
            throw new IllegalArgumentException("petIdsCsv required");
        }
        return ids;
    }

    private static VisitDto[] toArray(List<Visit> list) {
        VisitDto[] items = new VisitDto[list.size()];
        for (int i = 0; i < list.size(); i++) {
            items[i] = toDto(list.get(i));
        }
        return items;
    }

    private static VisitDto toDto(Visit visit) {
        VisitDto dto = new VisitDto();
        dto.id = visit.getId() == null ? 0 : visit.getId();
        dto.petId = visit.getPetId();
        Date d = visit.getDate();
        dto.date = d == null ? "" : ISO.get().format(d);
        dto.description = visit.getDescription() == null ? "" : visit.getDescription();
        return dto;
    }
}
