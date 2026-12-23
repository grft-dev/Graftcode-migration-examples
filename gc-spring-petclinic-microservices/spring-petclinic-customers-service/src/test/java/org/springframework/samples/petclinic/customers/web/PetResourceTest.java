package org.springframework.samples.petclinic.customers.web;

import java.time.LocalDate;
import java.util.Optional;

import org.junit.jupiter.api.AfterEach;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.mockito.Mockito;
import org.springframework.samples.petclinic.customers.Customers;
import org.springframework.samples.petclinic.customers.model.Owner;
import org.springframework.samples.petclinic.customers.model.OwnerRepository;
import org.springframework.samples.petclinic.customers.model.Pet;
import org.springframework.samples.petclinic.customers.model.PetRepository;
import org.springframework.samples.petclinic.customers.model.PetType;
import org.springframework.samples.petclinic.customers.web.dto.PetDto;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.BDDMockito.given;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;

/** Converted from @WebMvcTest MockMvc → Graft Customers surface. */
class PetResourceTest {

    PetRepository petRepository;
    OwnerRepository ownerRepository;

    @BeforeEach
    void setUp() {
        petRepository = Mockito.mock(PetRepository.class);
        ownerRepository = Mockito.mock(OwnerRepository.class);
        Customers.bind(ownerRepository, petRepository);
    }

    @AfterEach
    void tearDown() {
        Customers.unbind();
    }

    @Test
    void shouldGetAPetInJSonFormat() {
        given(petRepository.findById(2)).willReturn(Optional.of(setupPet()));
        PetDto dto = Customers.findPet(2);
        assertThat(dto.id).isEqualTo(2);
        assertThat(dto.name).isEqualTo("Basil");
        assertThat(dto.type.id).isEqualTo(6);
    }

    @Test
    void shouldReturnNotFoundWhenPetDoesNotExist() {
        given(petRepository.findById(99)).willReturn(Optional.empty());
        assertThatThrownBy(() -> Customers.findPet(99))
            .isInstanceOf(ResourceNotFoundException.class)
            .hasMessageContaining("99");
    }

    @Test
    void shouldRejectFuturePetBirthdayOnUpdate() {
        String future = LocalDate.now().plusYears(1).toString();
        assertThatThrownBy(() -> Customers.updatePet(2, "Basil", future, 6))
            .isInstanceOf(IllegalArgumentException.class)
            .hasMessageContaining("past or present");
    }

    @Test
    void shouldRejectFuturePetBirthdayOnPost() {
        String future = LocalDate.now().plusYears(1).toString();
        assertThatThrownBy(() -> Customers.createPet(2, "Basil", future, 6))
            .isInstanceOf(IllegalArgumentException.class)
            .hasMessageContaining("past or present");
    }

    @Test
    void shouldUpdatePetUsingPathIdWithoutBodyId() {
        Pet pet = setupPet();
        given(petRepository.findById(2)).willReturn(Optional.of(pet));
        given(petRepository.findPetTypeById(6)).willReturn(Optional.of(pet.getType()));
        given(petRepository.save(any(Pet.class))).willAnswer(i -> i.getArgument(0));
        assertThat(Customers.updatePet(2, "Updated", "2020-01-01", 6)).isTrue();
        verify(petRepository).save(pet);
        assertThat(pet.getName()).isEqualTo("Updated");
    }

    @Test
    void shouldReturnNotFoundWhenUpdatingNonexistentPathPet() {
        given(petRepository.findById(99)).willReturn(Optional.empty());
        assertThatThrownBy(() -> Customers.updatePet(99, "Basil", "2020-01-01", 6))
            .isInstanceOf(ResourceNotFoundException.class);
        verify(petRepository, never()).save(any(Pet.class));
    }

    @Test
    void shouldCreatePetWithoutBodyId() {
        Pet existing = setupPet();
        given(ownerRepository.findById(2)).willReturn(Optional.of(existing.getOwner()));
        given(petRepository.findPetTypeById(6)).willReturn(Optional.of(existing.getType()));
        given(petRepository.save(any(Pet.class))).willAnswer(i -> i.getArgument(0));
        PetDto created = Customers.createPet(2, "New pet", "2020-01-01", 6);
        assertThat(created.name).isEqualTo("New pet");
        assertThat(created.type.id).isEqualTo(6);
    }

    private Pet setupPet() {
        Owner owner = new Owner();
        owner.setFirstName("George");
        owner.setLastName("Bush");
        Pet pet = new Pet();
        pet.setName("Basil");
        pet.setId(2);
        PetType type = new PetType();
        type.setId(6);
        pet.setType(type);
        owner.addPet(pet);
        return pet;
    }
}
