package dev.roster;

import org.springframework.jdbc.core.simple.JdbcClient;
import org.springframework.jdbc.support.GeneratedKeyHolder;
import org.springframework.stereotype.Repository;

import java.util.*;

@Repository
class CandidateRepository {
    private final JdbcClient db;

    CandidateRepository(JdbcClient db) { this.db = db; }

    Optional<Candidate> find(long id) {
        return db.sql("SELECT * FROM candidates WHERE id = ?").param(id).query(Candidate.class).optional();
    }

    long insert(CandidateInput input) {
        var keys = new GeneratedKeyHolder();
        db.sql("""
                INSERT INTO candidates(name, email, phone, job_title, location, experience, stage, skills, notes, starred)
                VALUES (:name, :email, :phone, :jobTitle, :location, :experience, :stage, :skills, :notes, :starred)
                """).params(fields(input)).update(keys, "id");
        return Objects.requireNonNull(keys.getKey()).longValue();
    }

    boolean update(long id, long version, CandidateInput input) {
        return db.sql("""
                UPDATE candidates SET name=:name, email=:email, phone=:phone, job_title=:jobTitle,
                    location=:location, experience=:experience, stage=:stage, skills=:skills, notes=:notes,
                    last_action=CASE WHEN stage<>:stage THEN CONCAT('Moved to ', LOWER(:stage))
                                     WHEN starred<>:starred THEN CASE WHEN :starred THEN 'Starred' ELSE 'Unstarred' END
                                     ELSE 'Profile edited' END,
                    starred=:starred, changed_at=CURRENT_TIMESTAMP, version=version+1
                WHERE id=:id AND version=:version
                """).params(fields(input)).param("id", id).param("version", version).update() == 1;
    }

    private Map<String, Object> fields(CandidateInput c) {
        return Map.of("name", c.name(), "email", c.email(), "phone", c.phone(), "jobTitle", c.jobTitle(),
                "location", c.location(), "experience", c.experience(), "stage", c.stage().name(),
                "skills", c.skills(), "notes", c.notes(), "starred", c.starred());
    }

    boolean delete(long id, long version) {
        return db.sql("DELETE FROM candidates WHERE id=? AND version=?").params(id, version).update() == 1;
    }

    record Result(List<Candidate> items, long total, int page, int size) {}

    Result search(CandidateQuery query) {
        var filter = filter(query);
        long total = db.sql("SELECT COUNT(*)" + filter.from()).params(filter.params()).query(Long.class).single();
        var items = select(filter, query.sort(), query.size(), (query.page() - 1) * query.size());
        return new Result(items, total, query.page(), query.size());
    }

    List<Candidate> export(CandidateQuery query, int limit) {
        return select(filter(query), query.sort(), limit, 0);
    }

    private List<Candidate> select(Filter filter, CandidateQuery.Sort sort, int limit, int offset) {
        String order = " ORDER BY " + sort.sql + " LIMIT :limit OFFSET :offset";
        return db.sql("SELECT *" + filter.from() + order).params(filter.params())
                .param("limit", limit).param("offset", offset).query(Candidate.class).list();
    }

    private record Filter(String from, Map<String, Object> params) {}

    private Filter filter(CandidateQuery query) {
        var clauses = new ArrayList<String>();
        var params = new HashMap<String, Object>();
        if (!query.q().isEmpty()) {
            clauses.add("""
                    (LOWER(name) LIKE :q ESCAPE '!' OR LOWER(email) LIKE :q ESCAPE '!'
                    OR LOWER(job_title) LIKE :q ESCAPE '!' OR LOWER(location) LIKE :q ESCAPE '!'
                    OR LOWER(skills) LIKE :q ESCAPE '!' OR phone LIKE :q ESCAPE '!')
                    """);
            params.put("q", contains(query.q()));
        }
        if (!query.location().isEmpty()) {
            clauses.add("LOWER(location) LIKE :location ESCAPE '!'");
            params.put("location", contains(query.location()));
        }
        if (!query.role().isEmpty()) {
            clauses.add("LOWER(job_title) LIKE :role ESCAPE '!'");
            params.put("role", contains(query.role()));
        }
        if (!query.skill().isEmpty()) {
            clauses.add("LOWER(skills) LIKE :skill ESCAPE '!'");
            params.put("skill", contains(query.skill()));
        }
        if (query.stage() != null) {
            clauses.add("stage=:stage");
            params.put("stage", query.stage().name());
        }
        if (query.starred() != null) {
            clauses.add("starred=:starred");
            params.put("starred", query.starred());
        }
        if (query.minYears() != null) {
            clauses.add("experience>=:min");
            params.put("min", query.minYears());
        }
        if (query.maxYears() != null) {
            clauses.add("experience<=:max");
            params.put("max", query.maxYears());
        }
        String from = " FROM candidates" + (clauses.isEmpty() ? "" : " WHERE " + String.join(" AND ", clauses));
        return new Filter(from, params);
    }

    private String contains(String value) {
        return "%" + value.toLowerCase(Locale.ROOT)
                .replace("!", "!!").replace("%", "!%").replace("_", "!_") + "%";
    }

    Map<String, Long> counts() {
        Map<String, Long> result = new LinkedHashMap<>();
        for (Stage stage : Stage.values()) result.put(stage.name(), 0L);
        result.put("all", 0L);
        result.put("starred", 0L);
        db.sql("SELECT stage, COUNT(*), COUNT(CASE WHEN starred THEN 1 END) FROM candidates GROUP BY stage")
                .query(rs -> {
                    while (rs.next()) {
                        result.put(rs.getString(1), rs.getLong(2));
                        result.merge("all", rs.getLong(2), Long::sum);
                        result.merge("starred", rs.getLong(3), Long::sum);
                    }
                    return result;
                });
        return result;
    }
}
