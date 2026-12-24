# AI-assisted development

## Scope

OpenAI Codex read the assignment and generated the initial implementation, tests, UI and documentation. It used a local JDK and Maven to build the code and interacted with the running app in a browser. The sample records are fictional. The app itself makes no AI calls and needs no AI credentials.

## How the work was checked

- The Maven build compiled the Java 21 source and ran the integration suite through Spring MVC, validation, JDBC and H2. The tests exercise successful requests and failures such as invalid filters, duplicate emails, stale versions and oversized exports.
- A file-based test closed and reopened H2 to check persistence and verify that deleting a seeded candidate does not make it reappear. A separate server restart preserved an edited profile created in the browser.
- Browser checks covered creation, details, editing, combined filters, search, grid view, pagination, and confirmed deletion of the temporary profile. The narrow layout was inspected at 390 pixels. These were interactive checks, separate from the automated test suite.

## Changes after review

Both supplied account design files contained the same Mercury login example. Codex used it for sign-in and adapted the typography, movement and controls for the recruiter's profile. Browser checks on a temporary database covered demo access, editing, reloading and signing out. An integration test caught a direct field read on a Spring repository proxy that prevented demo access. The controller now calls a repository method.

The second interface revision used the supplied React dashboard as a design reference. Codex replaced the sample project totals and tasks with candidate queries. During browser checks, moving a temporary record to Offer changed the stage totals and activity feed. A 320-pixel check exposed a cramped label, so the smallest layout omits the decorative metric icons. Three Node tests cover date boundaries and weekly chart totals.

The latest revision removed the embedded dashboard from the landing page, added a WebGL sculpture and illustrated the workflow with a fictional example. Headless Chrome tests caught an incorrect pressed-button selector and a dialog stylesheet blocked by the content security policy. Codex corrected the selector and added a per-document nonce for the dialog library.

The first generated CSV implementation fetched successive pages in JavaScript. That approach was rejected because a concurrent insert or deletion could shift page boundaries, making an export repeat or omit a row. The revised Java endpoint shares the list filter builder, ignores page offsets and reads at most 5,001 matches in one query. Tests cover filtering across pages, escaping, formula-like values and the size limit. The change is visible in the Git history.

The first API suite used an in-memory database. That alone could not demonstrate persistence after shutdown. A second test now reopens an actual database file, reruns the migration and checks saved and deleted records.

## Review boundary

The sidebar previously disappeared when collapsed. Browser checks covered compact navigation, search, recently updated candidates and the landing page footer. A 320-pixel check exposed a covered close button in the phone menu. Codex corrected the stacking order and verified the close action.

Codex performed the implementation and checks described here. They do not establish independent human review, production readiness or performance under load. Before submitting, the author should run the app, trace one update through the controller, service and SQL, and add any personal changes or decisions they made during review.
