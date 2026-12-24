package dev.roster;

import jakarta.validation.constraints.AssertTrue;
import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.Size;

import static dev.roster.CandidateInput.clean;

public record CandidateQuery(
        @Size(max = 120) String q,
        @Size(max = 100) String location,
        @Size(max = 100) String role,
        @Size(max = 100) String skill,
        Stage stage, Boolean starred,
        @Min(0) @Max(80) Integer minYears,
        @Min(0) @Max(80) Integer maxYears,
        Sort sort,
        @Min(1) @Max(1000000) Integer page,
        @Min(1) @Max(100) Integer size) {

    public CandidateQuery {
        q = clean(q);
        location = clean(location);
        role = clean(role);
        skill = clean(skill);
        sort = sort == null ? Sort.NEWEST : sort;
        page = page == null ? 1 : page;
        size = size == null ? 10 : size;
    }

    @AssertTrue(message = "Minimum experience cannot exceed maximum experience")
    public boolean isRangeValid() {
        return minYears == null || maxYears == null || minYears <= maxYears;
    }

    public enum Sort {
        NEWEST("created_at DESC, id DESC"), OLDEST("created_at, id"),
        NAME("LOWER(name), id"), EXPERIENCE("experience DESC, id DESC");

        final String sql;
        Sort(String sql) { this.sql = sql; }
    }
}
