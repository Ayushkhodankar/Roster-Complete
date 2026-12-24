package dev.roster;

import jakarta.validation.constraints.*;
import java.util.Locale;

public record CandidateInput(
        @NotBlank @Size(max = 100) String name,
        @NotBlank @Email @Pattern(regexp = "[^\\s@]+@[^\\s@]+\\.[^\\s@]+", message = "Enter a valid email address")
        @Size(max = 254) String email,
        @Size(max = 30)
        @Pattern(regexp = "(?:|(?=(?:\\D*\\d){7,15}\\D*$)\\+?[0-9 ().-]+)", message = "Use 7 to 15 digits with optional spaces, +, dots, dashes or parentheses")
        String phone,
        @NotBlank @Size(max = 100) String jobTitle,
        @NotBlank @Size(max = 100) String location,
        @NotNull @Min(0) @Max(80) Integer experience,
        @NotNull Stage stage,
        @Size(max = 300) String skills,
        @Size(max = 2000) String notes,
        Boolean starred) {

    public CandidateInput {
        name = clean(name);
        email = clean(email).toLowerCase(Locale.ROOT);
        phone = clean(phone);
        jobTitle = clean(jobTitle);
        location = clean(location);
        skills = clean(skills);
        notes = clean(notes);
        starred = Boolean.TRUE.equals(starred);
    }

    static String clean(String value) {
        return value == null ? "" : value.strip();
    }
}
