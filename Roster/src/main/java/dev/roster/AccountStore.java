package dev.roster;

import jakarta.servlet.http.HttpServletRequest;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.jdbc.core.simple.JdbcClient;
import org.springframework.stereotype.Repository;

@Repository
class AccountStore {
    private static final String EPOCH = "roster.login";
    private final JdbcClient db;
    private final boolean demo;
    boolean demoEnabled() { return demo; }

    AccountStore(JdbcClient db, @Value("${roster.demo:false}") boolean demo) {
        this.db = db;
        this.demo = demo;
    }

    record Profile(String email, String displayName, String jobTitle, String company, String location,
                   String bio, String avatar, long version) {}
    record Credentials(String email, String passwordHash, long credentialEpoch) {
        boolean configured() { return passwordHash != null; }
    }

    Credentials credentials() {
        return db.sql("SELECT email, password_hash, credential_epoch FROM workspace_account WHERE id=1")
                .query(Credentials.class).single();
    }

    Profile profile() {
        return db.sql("""
                SELECT email, display_name, job_title, company, location, bio, avatar, version
                FROM workspace_account WHERE id=1
                """).query(Profile.class).single();
    }

    boolean authenticated(HttpServletRequest request, Credentials current) {
        var session = request.getSession(false);
        return session != null && (current.configured() || demo)
                && Long.valueOf(current.credentialEpoch()).equals(session.getAttribute(EPOCH));
    }

    void startSession(HttpServletRequest request, long epoch) {
        var session = request.getSession(false);
        if (session != null) session.invalidate();
        request.getSession(true).setAttribute(EPOCH, epoch);
    }

    boolean configure(String email, String name, String hash) {
        return db.sql("""
                UPDATE workspace_account SET email=?, display_name=?, password_hash=?, avatar='silver',
                       job_title='', company='', location='', bio='', version=version+1, credential_epoch=credential_epoch+1
                WHERE id=1 AND password_hash IS NULL
                """).params(email, name, hash).update() == 1;
    }

    boolean edit(AccountController.Details p, long epoch) {
        return db.sql("""
                UPDATE workspace_account SET display_name=?, job_title=?, company=?, location=?, bio=?, avatar=?,
                       version=version+1 WHERE id=1 AND version=? AND credential_epoch=?
                """).params(p.displayName().strip(), p.jobTitle().strip(), p.company().strip(),
                p.location().strip(), p.bio().strip(), p.avatar(), p.version(), epoch).update() == 1;
    }

    boolean changePassword(String hash, long epoch) {
        return db.sql("""
                UPDATE workspace_account SET password_hash=?, credential_epoch=credential_epoch+1
                WHERE id=1 AND credential_epoch=? AND password_hash IS NOT NULL
                """).params(hash, epoch).update() == 1;
    }
}
