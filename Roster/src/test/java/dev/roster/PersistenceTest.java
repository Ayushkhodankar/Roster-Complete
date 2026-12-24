package dev.roster;

import org.flywaydb.core.Flyway;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.io.TempDir;
import org.springframework.jdbc.core.simple.JdbcClient;
import org.springframework.jdbc.datasource.DriverManagerDataSource;

import java.nio.file.Path;

import static org.junit.jupiter.api.Assertions.*;

class PersistenceTest {
    private JdbcClient open(Path directory) {
        String url = "jdbc:h2:file:" + directory.resolve("test-roster").toAbsolutePath();
        var dataSource = new DriverManagerDataSource(url, "roster", "");
        Flyway.configure().dataSource(dataSource).load().migrate();
        // This data source closes each connection after use. H2 closes on the last disconnect.
        return JdbcClient.create(dataSource);
    }

    @Test
    void persistsAndDoesNotReseedDeletedDemoData(@TempDir Path directory) throws Exception {
        var first = open(directory);
        var candidates = new CandidateRepository(first);
        new DemoData(candidates, first).run(null);
        assertEquals(32L, candidates.counts().get("all"));
        assertTrue(candidates.delete(1, 0));
        long id = candidates.insert(new CandidateInput("Sample", "sample@example.com", "", "QA", "Pune",
                0, Stage.APPLIED, "SQL", "Saved note", false));

        var second = open(directory);
        var reopened = new CandidateRepository(second);
        new DemoData(reopened, second).run(null);
        assertTrue(reopened.find(1).isEmpty());
        assertEquals("Saved note", reopened.find(id).orElseThrow().notes());
        assertEquals(32L, reopened.counts().get("all"));
    }
}
