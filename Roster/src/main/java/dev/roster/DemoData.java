package dev.roster;

import org.springframework.boot.ApplicationArguments;
import org.springframework.boot.ApplicationRunner;
import org.springframework.boot.autoconfigure.condition.ConditionalOnProperty;
import org.springframework.core.io.ClassPathResource;
import org.springframework.jdbc.core.simple.JdbcClient;
import org.springframework.stereotype.Component;
import org.springframework.transaction.annotation.Transactional;

import java.io.IOException;
import java.nio.charset.StandardCharsets;
import java.time.OffsetDateTime;
import java.util.Locale;

@Component
@ConditionalOnProperty(name = "roster.demo", havingValue = "true")
class DemoData implements ApplicationRunner {
    private final CandidateRepository repository;
    private final JdbcClient db;

    DemoData(CandidateRepository repository, JdbcClient db) {
        this.repository = repository;
        this.db = db;
    }

    @Override
    @Transactional
    public void run(ApplicationArguments args) throws IOException {
        if (db.sql("SELECT COUNT(*) FROM app_flags WHERE flag_name='demo'").query(Long.class).single() > 0) return;
        var rows = new ClassPathResource("demo.tsv").getContentAsString(StandardCharsets.UTF_8);
        var now = OffsetDateTime.now();
        int index = 0;
        for (String row : rows.lines().toList()) {
            String[] f = row.split("\t");
            String email = f[0].toLowerCase(Locale.ROOT).replace(' ', '.') + "@example.com";
            long id = repository.insert(new CandidateInput(f[0], email, "", f[1], f[2], Integer.valueOf(f[3]),
                    Stage.valueOf(f[4]), f[5], "", "1".equals(f[6])));
            db.sql("UPDATE candidates SET created_at=? WHERE id=?").params(now.minusHours(index++ * 19L), id).update();
        }
        db.sql("INSERT INTO app_flags VALUES ('demo')").update();
    }
}
