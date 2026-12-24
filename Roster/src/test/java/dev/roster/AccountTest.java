package dev.roster;

import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.http.MediaType;
import org.springframework.jdbc.core.simple.JdbcClient;
import org.springframework.mock.web.MockHttpSession;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.request.MockHttpServletRequestBuilder;

import static org.hamcrest.Matchers.containsString;
import static org.hamcrest.Matchers.not;
import static org.junit.jupiter.api.Assertions.*;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.*;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.*;

@SpringBootTest(properties={"spring.datasource.url=jdbc:h2:mem:accounts;DB_CLOSE_DELAY=-1","roster.demo=true"})
@AutoConfigureMockMvc
class AccountTest {
    @Autowired MockMvc http;
    @Autowired JdbcClient db;
    private static final String SETUP = """
            {"displayName":"Local Owner","email":"User@example.com","password":"temporary test fixture"}
            """;
    private static final String LOGIN = """
            {"email":"user@example.com","password":"temporary test fixture"}
            """;

    @BeforeEach
    void reset() {
        db.sql("UPDATE workspace_account SET password_hash=NULL, credential_epoch=0, version=0").update();
    }

    private MockHttpServletRequestBuilder json(MockHttpServletRequestBuilder request, String body) {
        return request.contentType(MediaType.APPLICATION_JSON).header("X-Roster-Request","1").content(body);
    }

    private MockHttpSession setup() throws Exception {
        var response = http.perform(json(post("/api/session/setup"),SETUP)).andExpect(status().isOk())
                .andExpect(jsonPath("$.profile.email").value("user@example.com"))
                .andExpect(content().string(not(containsString("password")))).andReturn();
        return (MockHttpSession) response.getRequest().getSession(false);
    }

    @Test
    void dialogStylesUseANewNonceOnEachPage() throws Exception {
        String previous = "";
        for (String path : new String[]{"/", "/index.html"}) {
            var page = http.perform(get(path)).andExpect(status().isOk())
                    .andExpect(header().string("Cache-Control", "no-store")).andReturn().getResponse();
            String policy = page.getHeader("Content-Security-Policy");
            assertNotNull(policy);
            assertTrue(policy.contains("style-src 'self' 'nonce-"));
            String nonce = policy.split("'nonce-")[1].split("'")[0];
            assertNotEquals(previous, nonce);
            assertTrue(page.getContentAsString().contains("nonce=\"" + nonce + "\""));
            previous = nonce;
        }
    }

    @Test
    void guestCannotReadRecordsOrExportOrWrite() throws Exception {
        for (String path : new String[]{"dashboard","candidates","candidates/1","candidates/export","candidates/counts"})
            http.perform(get("/api/"+path)).andExpect(status().isUnauthorized());
        http.perform(json(post("/api/candidates"),"{}")).andExpect(status().isUnauthorized());
        http.perform(json(put("/api/profile"),"{}")).andExpect(status().isUnauthorized());
        http.perform(get("/api/session")).andExpect(jsonPath("$.profile").doesNotExist());
    }

    @Test
    void rejectMissingRequestHeaderForeignOriginAndShortPassword() throws Exception {
        http.perform(post("/api/session/demo")).andExpect(status().isForbidden());
        http.perform(json(post("/api/session/demo"),"{}").header("Origin","https://example.org"))
                .andExpect(status().isForbidden());
        http.perform(json(post("/api/session/setup"), SETUP.replace("temporary test fixture","short")))
                .andExpect(status().isBadRequest());
    }

    @Test
    void setupRevokesDemoAndDisablesFurtherSetup() throws Exception {
        var demo = (MockHttpSession) http.perform(json(post("/api/session/demo"),"{}"))
                .andExpect(status().isOk()).andReturn().getRequest().getSession(false);
        http.perform(get("/api/dashboard").session(demo)).andExpect(status().isOk());
        setup();
        http.perform(get("/api/dashboard").session(demo)).andExpect(status().isUnauthorized());
        http.perform(json(post("/api/session/demo"),"{}")).andExpect(status().isForbidden());
        http.perform(json(post("/api/session/setup"), SETUP)).andExpect(status().isConflict());
    }

    @Test
    void logoutLoginAndProfilePersistence() throws Exception {
        var owner = setup();
        String details = """
                {"displayName":"New Name","jobTitle":"Hiring Lead","company":"North","location":"Pune",
                 "bio":"Hiring for product","avatar":"green","version":1}
                """;
        http.perform(json(put("/api/profile").session(owner),details)).andExpect(status().isOk())
                .andExpect(jsonPath("$.profile.version").value(2));
        http.perform(json(put("/api/profile").session(owner),details)).andExpect(status().isConflict());
        http.perform(json(delete("/api/session").session(owner),"{}")).andExpect(status().isOk());
        assertTrue(owner.isInvalid());
        http.perform(json(post("/api/session"),LOGIN.replace("temporary","bad"))).andExpect(status().isUnauthorized());
        http.perform(json(post("/api/session"),LOGIN)).andExpect(status().isOk())
                .andExpect(jsonPath("$.profile.displayName").value("New Name"))
                .andExpect(jsonPath("$.profile.avatar").value("green"));
        assertNotEquals("temporary test fixture",db.sql("SELECT password_hash FROM workspace_account")
                .query(String.class).single());
    }

    @Test
    void passwordChangeInvalidatesEarlierSessions() throws Exception {
        var owner = setup();
        var other = (MockHttpSession) http.perform(json(post("/api/session"),LOGIN))
                .andExpect(status().isOk()).andReturn().getRequest().getSession(false);
        String change = """
                {"currentPassword":"temporary test fixture","newPassword":"second test fixture"}
                """;
        http.perform(json(put("/api/profile/password").session(owner),change.replace("temporary","bad")))
                .andExpect(status().isUnauthorized());
        http.perform(json(put("/api/profile/password").session(owner),change)).andExpect(status().isOk());
        http.perform(get("/api/dashboard").session(other)).andExpect(status().isUnauthorized());
        http.perform(json(post("/api/session"),LOGIN)).andExpect(status().isUnauthorized());
        http.perform(json(post("/api/session"),LOGIN.replace("temporary","second"))).andExpect(status().isOk());
    }
}
