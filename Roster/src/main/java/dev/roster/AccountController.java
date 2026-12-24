package dev.roster;

import jakarta.servlet.http.HttpServletRequest;
import jakarta.validation.Valid;
import jakarta.validation.constraints.*;
import org.springframework.security.crypto.password.Pbkdf2PasswordEncoder;
import org.springframework.web.bind.annotation.*;

import java.time.Instant;
import java.util.Locale;

@RestController
@RequestMapping("/api")
class AccountController {
    private final AccountStore store;
    private final Pbkdf2PasswordEncoder encoder = Pbkdf2PasswordEncoder.defaultsForSpringSecurity_v5_8();
    private int failures;
    private Instant retryAfter = Instant.EPOCH;

    AccountController(AccountStore store) { this.store = store; }

    static class Problem extends RuntimeException {
        final int status;
        Problem(int status, String message) { super(message); this.status = status; }
    }
    record State(boolean setupAvailable, boolean demoAvailable, AccountStore.Profile profile) {}
    record Setup(@NotBlank @Size(max=80) String displayName,
                 @NotBlank @Email @Pattern(regexp="[^\\s@]+@[^\\s@]+\\.[^\\s@]+") @Size(max=254) String email,
                 @NotBlank @Size(min=12,max=128) String password) {}
    record Login(@NotBlank @Email @Size(max=254) String email, @NotBlank @Size(max=128) String password) {}
    record Details(@NotBlank @Size(max=80) String displayName, @NotNull @Size(max=80) String jobTitle,
                   @NotNull @Size(max=100) String company, @NotNull @Size(max=100) String location,
                   @NotNull @Size(max=300) String bio, @NotNull @Pattern(regexp="photo|silver|blue|violet|green") String avatar,
                   @NotNull @Min(0) Long version) {}
    record PasswordChange(@NotBlank @Size(max=128) String currentPassword,
                          @NotBlank @Size(min=12,max=128) String newPassword) {}

    @SessionGuard.Public
    @GetMapping("/session")
    State state(HttpServletRequest request) {
        var account = store.credentials();
        boolean firstUse = !account.configured();
        return new State(firstUse, firstUse && store.demoEnabled(),
                store.authenticated(request, account) ? store.profile() : null);
    }

    @SessionGuard.Public
    @PostMapping("/session/setup")
    synchronized State setup(@RequestBody @Valid Setup data, HttpServletRequest request) {
        if (store.credentials().configured() || !store.configure(data.email().strip().toLowerCase(Locale.ROOT),
                data.displayName().strip(), encoder.encode(data.password()))) {
            throw new Problem(409, "This workspace already has an owner. Sign in instead.");
        }
        store.startSession(request, store.credentials().credentialEpoch());
        return state(request);
    }

    @SessionGuard.Public
    @PostMapping("/session/demo")
    synchronized State demo(HttpServletRequest request) {
        var account = store.credentials();
        if (!store.demoEnabled() || account.configured()) throw new Problem(403, "Demo access is unavailable.");
        store.startSession(request, account.credentialEpoch());
        return state(request);
    }

    @SessionGuard.Public
    @PostMapping("/session")
    synchronized State login(@RequestBody @Valid Login data, HttpServletRequest request) {
        var account = store.credentials();
        if (!account.configured()) throw new Problem(409, "Create the workspace owner account first.");
        verify(account, data.email(), data.password());
        store.startSession(request, account.credentialEpoch());
        return state(request);
    }

    private void verify(AccountStore.Credentials account, String email, String password) {
        if (Instant.now().isBefore(retryAfter)) throw new Problem(429, "Please wait 30 seconds before trying again.");
        boolean matches = encoder.matches(password, account.passwordHash());
        if (!matches || !account.email().equalsIgnoreCase(email.strip())) {
            if (++failures >= 5) {
                failures = 0;
                retryAfter = Instant.now().plusSeconds(30);
            }
            throw new Problem(401, "The email or password is incorrect.");
        }
        failures = 0;
    }

    @SessionGuard.Public
    @DeleteMapping("/session")
    State logout(HttpServletRequest request) {
        var session = request.getSession(false);
        if (session != null) session.invalidate();
        return state(request);
    }

    @PutMapping("/profile")
    synchronized State edit(@RequestBody @Valid Details data, HttpServletRequest request) {
        var account = store.credentials();
        if (!store.authenticated(request, account) || !store.edit(data, account.credentialEpoch()))
            throw new Problem(409, "This profile has changed. Reload it before saving.");
        return state(request);
    }

    @PutMapping("/profile/password")
    synchronized State password(@RequestBody @Valid PasswordChange data, HttpServletRequest request) {
        var account = store.credentials();
        if (!account.configured() || !store.authenticated(request, account))
            throw new Problem(403, "Only the workspace owner can change the password.");
        verify(account, account.email(), data.currentPassword());
        if (data.currentPassword().equals(data.newPassword())) throw new Problem(400, "Choose a different password.");
        if (!store.changePassword(encoder.encode(data.newPassword()), account.credentialEpoch()))
            throw new Problem(409, "Sign in again before changing your password.");
        store.startSession(request, account.credentialEpoch() + 1);
        return state(request);
    }
}
