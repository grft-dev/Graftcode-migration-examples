package org.springframework.samples.petclinic.customers;

import org.springframework.boot.WebApplicationType;
import org.springframework.boot.builder.SpringApplicationBuilder;
import org.springframework.context.ConfigurableApplicationContext;
import org.springframework.samples.petclinic.customers.model.OwnerRepository;
import org.springframework.samples.petclinic.customers.model.PetRepository;

/** Boots Spring Data JPA (graft profile / MYSQL_URL) without WebMVC for gg hosting. */
public final class CustomersJpaHost {

    private static final Object GATE = new Object();
    private static ConfigurableApplicationContext ctx;

    private CustomersJpaHost() {}

    public static void ensureBound() {
        if (ctx != null) {
            return;
        }
        synchronized (GATE) {
            if (ctx != null) {
                return;
            }
            ctx = new SpringApplicationBuilder(CustomersServiceApplication.class)
                .web(WebApplicationType.NONE).profiles("graft").run();
            Customers.bind(ctx.getBean(OwnerRepository.class), ctx.getBean(PetRepository.class));
        }
    }

    public static void shutdown() {
        synchronized (GATE) {
            Customers.unbind();
            if (ctx != null) {
                ctx.close();
                ctx = null;
            }
        }
    }
}
