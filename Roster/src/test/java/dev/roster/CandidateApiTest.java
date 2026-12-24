package dev.roster;

import com.fasterxml.jackson.databind.ObjectMapper;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.BeforeAll;
import org.junit.jupiter.api.TestInstance;
import org.springframework.mock.web.MockHttpSession;
import org.springframework.test.web.servlet.ResultActions;
import org.springframework.test.web.servlet.request.MockHttpServletRequestBuilder;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.ValueSource;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.jdbc.core.simple.JdbcClient;
import org.springframework.test.web.servlet.MockMvc;

import static org.hamcrest.Matchers.containsString;
import static org.hamcrest.Matchers.not;
import static org.springframework.http.MediaType.APPLICATION_JSON;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.*;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.*;

@SpringBootTest(properties = {"spring.datasource.url=jdbc:h2:mem:api;DB_CLOSE_DELAY=-1", "roster.demo=false"})
@AutoConfigureMockMvc
@TestInstance(TestInstance.Lifecycle.PER_CLASS)
class CandidateApiTest {
    private static final String API = "/api/candidates";
    private static final String INPUT = """
            {"name":"  Ada Roy  ","email":"Ada@Example.com ","stage":"APPLIED",
             "jobTitle":"Developer","location":"Pune","experience":4,"skills":"Java, SQL","starred":true}
            """;

    @Autowired MockMvc http;
    @Autowired JdbcClient db;
    @Autowired ObjectMapper mapper;

    private MockHttpSession session;

    @BeforeAll
    void signIn() throws Exception {
        session = (MockHttpSession) http.perform(post("/api/session/setup").header("X-Roster-Request","1")
                .contentType(APPLICATION_JSON).content("""
                  {"displayName":"Test","email":"test@example.com","password":"example-fixture-only"}
                  """)).andExpect(status().isOk()).andReturn().getRequest().getSession(false);
    }

    private ResultActions authorized(MockHttpServletRequestBuilder request) throws Exception {
        return http.perform(request.session(session).header("X-Roster-Request","1"));
    }

    @BeforeEach
    void clean() { db.sql("DELETE FROM candidates").update(); }

    private String create(String json) throws Exception {
        var result = authorized(post(API).contentType(APPLICATION_JSON).content(json))
                .andExpect(status().isCreated()).andExpect(jsonPath("$.version").value(0)).andReturn();
        long id = mapper.readTree(result.getResponse().getContentAsString()).get("id").asLong();
        org.junit.jupiter.api.Assertions.assertEquals(API + "/" + id, result.getResponse().getHeader("Location"));
        return API + "/" + id;
    }

    @Test
    void dashboardShowsSavedCohortsChangesAndDeletions() throws Exception {
        String path = create(INPUT);
        authorized(get("/api/dashboard")).andExpect(status().isOk())
                .andExpect(jsonPath("$.days.length()").value(56))
                .andExpect(jsonPath("$.days[55].added").value(1))
                .andExpect(jsonPath("$.days[55].advanced").value(0))
                .andExpect(jsonPath("$.recent[0].action").value("Candidate added"));
        authorized(put(path + "?version=0").contentType(APPLICATION_JSON)
                        .content(INPUT.replace("APPLIED", "INTERVIEW"))).andExpect(status().isOk());
        authorized(get("/api/dashboard"))
                .andExpect(jsonPath("$.counts.INTERVIEW").value(1))
                .andExpect(jsonPath("$.days[55].advanced").value(1))
                .andExpect(jsonPath("$.recent[0].action").value("Moved to interview"))
                .andExpect(jsonPath("$.recent[0].email").doesNotExist());
        authorized(delete(path + "?version=1")).andExpect(status().isNoContent());
        authorized(get("/api/dashboard")).andExpect(jsonPath("$.counts.all").value(0))
                .andExpect(jsonPath("$.recent").isEmpty())
                .andExpect(jsonPath("$.days[55].added").value(0));
    }

    @Test
    void lifecycleAndCounts() throws Exception {
        String path = create(INPUT);
        authorized(get(path)).andExpect(status().isOk()).andExpect(jsonPath("$.name").value("Ada Roy"))
                .andExpect(jsonPath("$.email").value("ada@example.com"))
                .andExpect(jsonPath("$.jobTitle").value("Developer"))
                .andExpect(jsonPath("$.createdAt").isString())
                .andExpect(header().string("Cache-Control", "no-store"));
        authorized(put(path + "?version=0").contentType(APPLICATION_JSON).content(INPUT.replace("APPLIED", "HIRED")))
                .andExpect(status().isOk()).andExpect(jsonPath("$.version").value(1));
        authorized(get(API + "/counts")).andExpect(jsonPath("$.HIRED").value(1))
                .andExpect(jsonPath("$.APPLIED").value(0)).andExpect(jsonPath("$.starred").value(1));
        authorized(delete(path + "?version=1")).andExpect(status().isNoContent());
        authorized(get(path)).andExpect(status().isNotFound());
        authorized(delete(path + "?version=1")).andExpect(status().isNotFound());
        authorized(get(API)).andExpect(jsonPath("$.total").value(0));
    }

    @Test
    void concurrentWritesDoNotOverwrite() throws Exception {
        String path = create(INPUT) + "?version=0";
        authorized(put(path).contentType(APPLICATION_JSON).content(INPUT.replace("Roy","Shah")))
                .andExpect(status().isOk());
        authorized(put(path).contentType(APPLICATION_JSON).content(INPUT)).andExpect(status().isConflict());
        authorized(delete(path)).andExpect(status().isConflict());
        authorized(get(API)).andExpect(jsonPath("$.items[0].name").value("Ada Shah"));
    }

    @Test
    void duplicateEmailOnCreateOrEditRollsBack() throws Exception {
        create(INPUT);
        String other = create(INPUT.replace("Ada@", "Bob@"));
        authorized(post(API).contentType(APPLICATION_JSON).content(INPUT.replace("Ada@Example","ada@example")))
                .andExpect(status().isConflict()).andExpect(jsonPath("$.fields.email").exists())
                .andExpect(content().string(not(containsString("example.com"))));
        authorized(put(other + "?version=0").contentType(APPLICATION_JSON).content(INPUT))
                .andExpect(status().isConflict());
        authorized(get(other)).andExpect(jsonPath("$.email").value("bob@example.com"))
                .andExpect(jsonPath("$.version").value(0));
    }

    @Test
    void combinedFiltersAndLiteralWildcards() throws Exception {
        create(INPUT);
        create(INPUT.replace("Ada@", "other@").replace("Pune","Mumbai"));
        create(INPUT.replace("Ada@", "dev@").replace("Java", "50%_!"));
        authorized(get(API).param("q","ROY").param("stage","APPLIED").param("role","dev")
                        .param("minYears","4").param("maxYears","4").param("skill","jaVa")
                        .param("starred","true").param("location","pun"))
                .andExpect(status().isOk()).andExpect(jsonPath("$.total").value(1))
                .andExpect(jsonPath("$.items[0].email").value("ada@example.com"));
        authorized(get(API).param("q", "%_!")).andExpect(jsonPath("$.total").value(1));
        authorized(get(API).param("q", "' OR 1=1 --")).andExpect(jsonPath("$.total").value(0));
        authorized(get(API).param("minYears","5")).andExpect(jsonPath("$.total").value(0));
    }

    @Test
    void exportHonorsFiltersAcrossPagesAndEscapesCells() throws Exception {
        create(INPUT.replace("Ada Roy", "=1+1").replace("Java, SQL", "Java, \\\"SQL\\\""));
        create(INPUT.replace("Ada@", "bob@"));
        create(INPUT.replace("Ada@", "eve@").replace("Pune","Mumbai"));
        authorized(get(API + "/export?location=Pune&size=1&page=2"))
                .andExpect(status().isOk())
                .andExpect(header().string("Content-Disposition", containsString("roster-candidates.csv")))
                .andExpect(content().string(containsString("\"'=1+1\"")))
                .andExpect(content().string(containsString("\"Java, \"\"SQL\"\"\"")))
                .andExpect(content().string(containsString("bob@example.com")))
                .andExpect(content().string(not(containsString("eve@example.com"))));
    }

    @Test
    void exportRejectsOversizedResultsInsteadOfTruncating() throws Exception {
        db.sql("""
                INSERT INTO candidates(name,email,phone,job_title,location,experience,stage,skills,notes)
                SELECT 'Demo', CONCAT(x,'@example.com'), '', 'QA', 'Pune', 1, 'APPLIED', '', ''
                FROM SYSTEM_RANGE(1,5001)
                """).update();
        authorized(get(API + "/export")).andExpect(status().isUnprocessableEntity())
                .andExpect(jsonPath("$.message").value(containsString("5,000")));
    }

    @Test
    void paginationAndSort() throws Exception {
        create(INPUT);
        create(INPUT.replace("Ada","Bob"));
        authorized(get(API + "?sort=NAME&size=1&page=2"))
                .andExpect(status().isOk()).andExpect(jsonPath("$.total").value(2))
                .andExpect(jsonPath("$.items.length()").value(1))
                .andExpect(jsonPath("$.items[0].name").value("Bob Roy"));
    }

    @ParameterizedTest
    @ValueSource(strings = {"page=0","size=101","page=x","minYears=8&maxYears=7","stage=ANY","sort=bad","minYears=-1"})
    void invalidFilters(String query) throws Exception {
        authorized(get(API + "?" + query)).andExpect(status().isBadRequest());
    }

    @Test
    void invalidFieldsAreReportedTogether() throws Exception {
        authorized(post(API).contentType(APPLICATION_JSON).content("""
                {"name":" ","email":"a@b","experience":-1,"phone":"abcdefg"}
                """)).andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.fields.name").exists()).andExpect(jsonPath("$.fields.phone").exists())
                .andExpect(jsonPath("$.fields.stage").exists()).andExpect(jsonPath("$.fields.email").exists())
                .andExpect(jsonPath("$.fields.experience").exists());
    }

    @ParameterizedTest
    @ValueSource(strings = {"{", "{}", "{\"stage\":0}", "{\"unexpected\":1}", "{\"experience\":1.4}"})
    void badBodiesReturn400(String body) throws Exception {
        authorized(post(API).contentType(APPLICATION_JSON).content(body)).andExpect(status().isBadRequest());
    }

    @Test
    void rejectInvalidIdAndMissingOrNegativeVersion() throws Exception {
        authorized(get(API + "/abc")).andExpect(status().isBadRequest());
        authorized(get(API + "/0")).andExpect(status().isBadRequest());
        authorized(delete(API + "/1")).andExpect(status().isBadRequest());
        authorized(delete(API + "/1?version=-1")).andExpect(status().isBadRequest());
    }

    @Test
    void rejectCrossOriginMutation() throws Exception {
        authorized(post(API).header("Origin", "https://example.org").contentType(APPLICATION_JSON).content(INPUT))
                .andExpect(status().isForbidden());
        authorized(get(API)).andExpect(jsonPath("$.total").value(0));
    }
}
