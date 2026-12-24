package dev.roster;

import java.time.OffsetDateTime;

public record Candidate(long id, String name, String email, String phone, String jobTitle,
                        String location, int experience, Stage stage, String skills, String notes,
                        boolean starred, OffsetDateTime createdAt, long version) {}
