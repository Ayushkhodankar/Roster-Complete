# Design and growth plan

## Request flow

A single Spring Boot process serves HTML, CSS and JavaScript alongside a JSON API. A candidate form submits a request to the controller. Jakarta Validation checks the input, the service opens a transaction, and the repository issues parameterized SQL through Spring JDBC. Flyway creates the H2 schema on startup. This keeps deployment to a single JAR and makes the generated SQL easy to inspect.

## Data and consistency

The public landing page has a self-contained animated walkthrough. It only requests session status. A WebGL mesh forms a reflective knot whose orientation follows pointer movement. Drawing stops when the object leaves the viewport. A local WebP render covers unavailable graphics contexts. The workspace keeps the same dark palette with static backdrops for readability.

Hash routes support browser history and direct links. The signed-in workspace refreshes its dashboard snapshot on navigation, edits and window focus. The chart module is loaded on demand. The directory keeps searches and filters in memory and cancels superseded requests.

Dashboard counts, creation cohorts and the six most recently changed profiles are read in one repeatable-read transaction. Each candidate stores a short description and timestamp of the latest edit. Unedited records fall back to the creation time. This keeps the activity view useful without copying contact details into another table. A complete audit log would require a separate event model. The bell marks changes seen in the current browser using a timestamp in local storage.

One row represents a candidate with one current role and stage. An identity key stays stable when an email changes. The service normalizes email before the database enforces uniqueness, including concurrent attempts. Skills are free text for substring search. If a person needs several applications, split candidate contact data from applications with a job key, stage and history. Normalize skills when exact skill matching becomes important.

Every replacement increments a version in the same SQL statement that checks the previous version. Deletes check it too. If two tabs edit version 3, only the first write succeeds. The other receives 409, or 404 if the record has disappeared. A failed write rolls back. Deletion is permanent.

## Query and safety choices

- The list uses bound parameters, escaped LIKE wildcards, a fixed mapping of sort options to SQL and a stable ID tie-breaker. Results are paginated in SQL. The UI debounces search and discards superseded results. Stage and creation-time indexes support common views. Substring matching and exact counts still become expensive as data grows.
- The global stage counts and paginated results are separate reads. Concurrent changes can make their numbers temporarily differ. CSV uses one bounded selection and rejects a 5,001st match. It quotes cells, doubles embedded quotes and prefixes potential formula cells with an apostrophe. This can change how phone numbers appear in plain-text CSV readers.
- The server binds to loopback, checks browser origin and host, sets a restrictive content security policy and marks API responses as non-cacheable. The UI escapes dynamic text. Application write logs use record IDs and versions. Error responses omit SQL, stack traces and candidate values.
- The session interceptor checks REST handlers before they read dashboard or candidate records. Writes require an explicit request header. The browser receives an HttpOnly, SameSite Strict cookie. Sessions expire after 30 minutes of inactivity or a server restart. Each HTML response carries a fresh style nonce so Radix can lock scrolling while a dialog is open.
- The database holds one owner profile and a salted PBKDF2 password hash. Owner setup and password changes advance the credential version, invalidating previous sessions. A separate profile version detects competing edits. Five failed password checks pause verification for 30 seconds.
- Until setup, anyone with local access can claim the workspace or use the demo mode to edit its records. There is no tenant isolation or application-level encryption at rest. Keep data files and exports private and outside Git. Avoid real personal data in the demo.

## Scaling beyond one machine

1. Measure p95 search latency, slow SQL, active connections, write contention and export memory using representative data. Add load tests for a large directory, deep pages and simultaneous edits.
2. Before shared use, introduce an identity provider, authorized roles, TLS, tenant-scoped queries and unique keys, authenticated audit events, retention rules and encrypted backups. Test that one tenant cannot read or change another tenant’s data.
3. Move to managed PostgreSQL. Test migrations and queries against PostgreSQL in CI, copy records with their IDs and versions, advance the identity sequence, verify counts and sample records, then cut over with a rollback plan. Rehearse restores.
4. Use query plans to add targeted indexes. Replace deep offsets with a cursor on the selected sort key and ID. For contains searches, evaluate PostgreSQL trigram indexes before adding a separate search service. Cache or precompute stage totals only if measured cost warrants it.
5. Run stateless API instances behind a load balancer with a shared connection budget. Move large exports to a background job with short-lived authorized downloads. Track latency, errors and queue age. Add replicas only for reads that can tolerate lag.
