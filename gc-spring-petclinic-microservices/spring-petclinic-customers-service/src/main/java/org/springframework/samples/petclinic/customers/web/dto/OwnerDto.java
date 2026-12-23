package org.springframework.samples.petclinic.customers.web.dto;

public class OwnerDto {
    public int id;
    public String firstName;
    public String lastName;
    public String address;
    public String city;
    public String telephone;
    public PetDto[] pets = new PetDto[0];
}
