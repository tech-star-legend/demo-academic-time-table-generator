
package com.academic.timetable.entity;

import jakarta.persistence.*;
import java.util.Locale;

@Entity
@Table(name = "faculties")
public class Faculty {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(nullable = false, unique = true, length = 13)
    private String staffId;

    @Column(nullable = false, length = 100)
    private String name;

    @Column(nullable = false, length = 80)
    private String designation;

    public Faculty() {
    }

    public Long getId() {
        return id;
    }

    public String getStaffId() {
        return staffId;
    }

    public void setStaffId(String staffId) {
        if (staffId == null || staffId.isBlank()) {
            throw new IllegalArgumentException("Staff ID is required.");
        }

        String number = staffId.trim().toUpperCase(Locale.ROOT);

        if (number.startsWith("BHC-STE-")) {
            number = number.substring(8);
        }

        if (!number.matches("[0-9]{1,5}")) {
            throw new IllegalArgumentException(
                "Staff ID must contain 1 to 5 digits."
            );
        }

        this.staffId = "BHC-STE-" +
                String.format("%05d", Integer.parseInt(number));
    }

    public String getName() {
        return name;
    }

    public void setName(String name) {
        this.name = name;
    }

    public String getDesignation() {
        return designation;
    }

    public void setDesignation(String designation) {
        this.designation = designation;
    }
}
