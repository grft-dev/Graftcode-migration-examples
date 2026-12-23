package org.springframework.samples.petclinic.visits;

import org.springframework.boot.WebApplicationType;
import org.springframework.boot.builder.SpringApplicationBuilder;
import org.springframework.context.ConfigurableApplicationContext;
import org.springframework.samples.petclinic.visits.model.VisitRepository;

/** Boots Spring Data JPA for visits without WebMVC. */
public final class VisitsJpaHost {

    private static final Object GATE = new Object();
    private static ConfigurableApplicationContext ctx;

    private VisitsJpaHost() {}

    public static void ensureBound() {
        if (ctx != null) {
            return;
        }
        synchronized (GATE) {
            if (ctx != null) {
                return;
            }
            ctx = new SpringApplicationBuilder(VisitsServiceApplication.class)
                .web(WebApplicationType.NONE).profiles("graft").run();
            Visits.bind(ctx.getBean(VisitRepository.class));
        }
    }

    public static void shutdown() {
        synchronized (GATE) {
            Visits.unbind();
            if (ctx != null) {
                ctx.close();
                ctx = null;
            }
        }
    }
}
