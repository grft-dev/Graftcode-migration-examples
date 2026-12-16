package org.springframework.samples.petclinic.customers.web.dto;

public class PetTypeDto {
    public int id;
    public String name;
    public PetTypeDto() {}
    public PetTypeDto(int id, String name) { this.id = id; this.name = name; }
}
