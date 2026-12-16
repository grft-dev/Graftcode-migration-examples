package org.springframework.samples.petclinic.visits.web;

import org.junit.jupiter.api.AfterEach;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.mockito.Mockito;
import org.springframework.samples.petclinic.visits.Visits;
import org.springframework.samples.petclinic.visits.model.Visit;
import org.springframework.samples.petclinic.visits.model.VisitRepository;
import org.springframework.samples.petclinic.visits.web.dto.VisitDto;

import static java.util.Arrays.asList;
import static org.assertj.core.api.Assertions.assertThat;
import static org.mockito.BDDMockito.given;

/** Converted from @WebMvcTest MockMvc → Graft Visits surface. */
class VisitResourceTest {

    VisitRepository visitRepository;

    @BeforeEach
    void setUp() {
        visitRepository = Mockito.mock(VisitRepository.class);
        Visits.bind(visitRepository);
    }

    @AfterEach
    void tearDown() {
        Visits.unbind();
    }

    @Test
    void shouldFetchVisits() {
        given(visitRepository.findByPetIdIn(asList(111, 222))).willReturn(asList(
            Visit.VisitBuilder.aVisit().id(1).petId(111).build(),
            Visit.VisitBuilder.aVisit().id(2).petId(222).build(),
            Visit.VisitBuilder.aVisit().id(3).petId(222).build()
        ));
        VisitDto[] items = Visits.readForPets("111,222");
        assertThat(items).hasSize(3);
        assertThat(items[0].id).isEqualTo(1);
        assertThat(items[1].petId).isEqualTo(222);
        assertThat(items[2].petId).isEqualTo(222);
    }
}
