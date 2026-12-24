package dev.roster;

import org.springframework.jdbc.core.simple.JdbcClient;
import org.springframework.transaction.annotation.Isolation;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RestController;

import java.time.LocalDate;
import java.time.OffsetDateTime;
import java.time.ZoneId;
import java.util.List;
import java.util.Map;
import java.util.stream.IntStream;

@RestController
class DashboardController {
    private final JdbcClient db;
    private final CandidateRepository repository;

    DashboardController(JdbcClient db, CandidateRepository repository) {
        this.db = db;
        this.repository = repository;
    }

    record Activity(long id, String name, String jobTitle, String action, OffsetDateTime occurredAt) {}
    record Day(LocalDate date, long added, long advanced) {}
    record Summary(Map<String, Long> counts, List<Day> days, List<Activity> recent) {}

    @GetMapping("/api/dashboard")
    @Transactional(readOnly = true, isolation = Isolation.REPEATABLE_READ)
    public Summary dashboard() {
        // Group by the server's local calendar. A cohort's second series reflects its current stage.
        var zone = ZoneId.systemDefault();
        var start = LocalDate.now(zone).minusDays(55);
        var daily = db.sql("""
                SELECT CAST(CAST(created_at AS TIMESTAMP) AS DATE) AS cohort,
                       COUNT(*), COUNT(CASE WHEN stage IN ('INTERVIEW','OFFER','HIRED') THEN 1 END)
                FROM candidates WHERE created_at >= ? GROUP BY cohort
                """).param(start.atStartOfDay(zone).toOffsetDateTime()).query(rs -> {
            var rows = new java.util.HashMap<LocalDate, Day>();
            while (rs.next()) {
                var date = rs.getObject(1, LocalDate.class);
                rows.put(date, new Day(date, rs.getLong(2), rs.getLong(3)));
            }
            return rows;
        });
        var days = IntStream.range(0, 56).mapToObj(start::plusDays)
                .map(d -> daily.getOrDefault(d, new Day(d, 0, 0))).toList();
        var recent = db.sql("""
                SELECT id, name, job_title, COALESCE(last_action, 'Candidate added') AS action,
                       COALESCE(changed_at, created_at) AS occurred_at
                FROM candidates ORDER BY occurred_at DESC, id DESC LIMIT 6
                """).query(Activity.class).list();
        return new Summary(repository.counts(), days, recent);
    }
}
