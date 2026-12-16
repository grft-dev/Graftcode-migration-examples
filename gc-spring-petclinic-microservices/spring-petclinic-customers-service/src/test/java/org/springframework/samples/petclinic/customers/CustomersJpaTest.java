package org.springframework.samples.petclinic.customers;

import org.junit.jupiter.api.AfterAll;
import org.junit.jupiter.api.BeforeAll;
import org.junit.jupiter.api.Test;
import org.springframework.samples.petclinic.customers.web.dto.OwnerDto;
import org.springframework.samples.petclinic.customers.web.dto.PetDto;

import static org.assertj.core.api.Assertions.assertThat;

/** Real HSQLDB JPA path via {@link CustomersJpaHost} (upstream schema/data). */
class CustomersJpaTest {

    @BeforeAll
    static void startJpa() {
        CustomersJpaHost.ensureBound();
    }

    @AfterAll
    static void stopJpa() {
        CustomersJpaHost.shutdown();
    }

    @Test
    void seededOwnerIsReadable() {
        OwnerDto owner = Customers.findOwner(1);
        assertThat(owner.firstName).isNotBlank();
        assertThat(owner.pets).isNotEmpty();
    }

    @Test
    void pingAndFindPet() {
        assertThat(Customers.ping()).isTrue();
        OwnerDto owner = Customers.findOwner(1);
        int petId = owner.pets[0].id;
        PetDto pet = Customers.findPet(petId);
        assertThat(pet.id).isEqualTo(petId);
        assertThat(pet.name).isNotBlank();
    }
}
