package org.springframework.samples.petclinic.customers;

import org.springframework.samples.petclinic.customers.model.Owner;
import org.springframework.samples.petclinic.customers.model.OwnerRepository;
import org.springframework.samples.petclinic.customers.model.Pet;
import org.springframework.samples.petclinic.customers.model.PetRepository;
import org.springframework.samples.petclinic.customers.model.PetType;
import org.springframework.samples.petclinic.customers.web.ResourceNotFoundException;
import org.springframework.samples.petclinic.customers.web.dto.OwnerDto;
import org.springframework.samples.petclinic.customers.web.dto.PetDto;
import org.springframework.samples.petclinic.customers.web.dto.PetTypeDto;

import java.text.ParseException;
import java.text.SimpleDateFormat;
import java.util.Date;
import java.util.List;

/** Graft Receiver — was OwnerResource + PetResource. Portable DTOs (arrays, not List). */
public final class Customers {

    private static final ThreadLocal<SimpleDateFormat> ISO =
        ThreadLocal.withInitial(() -> new SimpleDateFormat("yyyy-MM-dd"));

    private static volatile OwnerRepository owners;
    private static volatile PetRepository pets;

    private Customers() {}

    public static void bind(OwnerRepository ownerRepo, PetRepository petRepo) {
        owners = ownerRepo;
        pets = petRepo;
    }

    public static void unbind() {
        owners = null;
        pets = null;
    }

    private static void ensure() {
        if (owners == null || pets == null) {
            CustomersJpaHost.ensureBound();
        }
    }

    public static boolean ping() {
        ensure();
        return true;
    }

    public static OwnerDto createOwner(String firstName, String lastName, String address,
                                       String city, String telephone) {
        ensure();
        Owner owner = applyOwner(new Owner(), firstName, lastName, address, city, telephone);
        return toOwnerDto(owners.save(owner));
    }

    public static OwnerDto findOwner(int ownerId) {
        ensure();
        return toOwnerDto(owners.findById(ownerId)
            .orElseThrow(() -> new ResourceNotFoundException("Owner " + ownerId + " not found")));
    }

    public static OwnerDto[] findAllOwners() {
        ensure();
        List<Owner> all = owners.findAll();
        OwnerDto[] out = new OwnerDto[all.size()];
        for (int i = 0; i < all.size(); i++) {
            out[i] = toOwnerDto(all.get(i));
        }
        return out;
    }

    public static boolean updateOwner(int ownerId, String firstName, String lastName,
                                      String address, String city, String telephone) {
        ensure();
        Owner owner = owners.findById(ownerId)
            .orElseThrow(() -> new ResourceNotFoundException("Owner " + ownerId + " not found"));
        applyOwner(owner, firstName, lastName, address, city, telephone);
        owners.save(owner);
        return true;
    }

    public static PetTypeDto[] getPetTypes() {
        ensure();
        List<PetType> types = pets.findPetTypes();
        PetTypeDto[] items = new PetTypeDto[types.size()];
        for (int i = 0; i < types.size(); i++) {
            PetType t = types.get(i);
            items[i] = new PetTypeDto(t.getId(), t.getName());
        }
        return items;
    }

    public static PetDto createPet(int ownerId, String name, String birthDate, int typeId) {
        ensure();
        Date birth = parseBirth(birthDate); // validate before lookup (upstream @PastOrPresent)
        Owner owner = owners.findById(ownerId)
            .orElseThrow(() -> new ResourceNotFoundException("Owner " + ownerId + " not found"));
        Pet pet = new Pet();
        owner.addPet(pet);
        return savePet(pet, name, birth, typeId);
    }

    public static boolean updatePet(int petId, String name, String birthDate, int typeId) {
        ensure();
        Date birth = parseBirth(birthDate);
        Pet pet = pets.findById(petId)
            .orElseThrow(() -> new ResourceNotFoundException("Pet " + petId + " not found"));
        savePet(pet, name, birth, typeId);
        return true;
    }

    public static PetDto findPet(int petId) {
        ensure();
        return toPetDto(pets.findById(petId)
            .orElseThrow(() -> new ResourceNotFoundException("Pet " + petId + " not found")));
    }

    private static Owner applyOwner(Owner owner, String firstName, String lastName,
                                    String address, String city, String telephone) {
        owner.setFirstName(firstName);
        owner.setLastName(lastName);
        owner.setAddress(address);
        owner.setCity(city);
        owner.setTelephone(telephone);
        return owner;
    }

    private static PetDto savePet(Pet pet, String name, Date birthDate, int typeId) {
        if (name == null || name.isBlank()) {
            throw new IllegalArgumentException("name must not be blank");
        }
        pet.setName(name);
        pet.setBirthDate(birthDate);
        pets.findPetTypeById(typeId).ifPresent(pet::setType);
        return toPetDto(pets.save(pet));
    }

    private static Date parseBirth(String birthDate) {
        if (birthDate == null || birthDate.isBlank()) {
            throw new IllegalArgumentException("birthDate required (yyyy-MM-dd)");
        }
        try {
            Date parsed = ISO.get().parse(birthDate);
            Date today = ISO.get().parse(ISO.get().format(new Date()));
            if (parsed.after(today)) {
                throw new IllegalArgumentException("birthDate must be past or present");
            }
            return parsed;
        } catch (ParseException e) {
            throw new IllegalArgumentException("birthDate must be yyyy-MM-dd", e);
        }
    }

    private static OwnerDto toOwnerDto(Owner owner) {
        OwnerDto dto = new OwnerDto();
        dto.id = owner.getId() == null ? 0 : owner.getId();
        dto.firstName = owner.getFirstName();
        dto.lastName = owner.getLastName();
        dto.address = owner.getAddress();
        dto.city = owner.getCity();
        dto.telephone = owner.getTelephone();
        List<Pet> petList = owner.getPets();
        dto.pets = new PetDto[petList.size()];
        for (int i = 0; i < petList.size(); i++) {
            dto.pets[i] = toPetDto(petList.get(i));
        }
        return dto;
    }

    private static PetDto toPetDto(Pet pet) {
        PetDto dto = new PetDto();
        dto.id = pet.getId() == null ? 0 : pet.getId();
        dto.name = pet.getName();
        dto.birthDate = pet.getBirthDate() == null ? "" : ISO.get().format(pet.getBirthDate());
        dto.owner = pet.getOwner() == null ? ""
            : pet.getOwner().getFirstName() + " " + pet.getOwner().getLastName();
        if (pet.getType() != null) {
            dto.type = new PetTypeDto(pet.getType().getId(), pet.getType().getName());
        }
        return dto;
    }
}
