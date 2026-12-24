# Roster

A local hiring workspace built with Java 21, Spring Boot, JDBC, Flyway and H2. Spring serves the React and TypeScript interface and the REST API from one JAR. It runs on the loopback interface with a single local owner per database. Use fictional data in this demonstration.

## Run from source

Install a JDK 21 and Node.js 24 with npm. Set `JAVA_HOME` to the JDK directory. Verify with `java -version`, `javac -version`, `node -v` and `npm -v`. Run commands from the repository root. The Maven wrapper downloads Maven and resolves the Java and frontend dependencies on first use. Node is only needed to build the interface. The packaged JAR runs on Java 21 alone.

**Windows PowerShell**

```powershell
.\mvnw.cmd clean verify
java -jar target/roster-1.0.0.jar --spring.profiles.active=demo
```

**macOS or Linux**

```sh
sh mvnw clean verify
java -jar target/roster-1.0.0.jar --spring.profiles.active=demo
```

Wait for `Started RosterApplication` and open [Roster](http://127.0.0.1:8080/). Stop with Ctrl+C. To use another port, append `--server.port=8081` to the Java command. Stop a running JAR before rebuilding it on Windows.

| Mode | Command after building | Storage relative to the working directory |
|---|---|---|
| Demo with 32 fictional profiles | `java -jar target/roster-1.0.0.jar --spring.profiles.active=demo` | `data/demo.mv.db` |
| Initially empty directory | `java -jar target/roster-1.0.0.jar` | `data/roster.mv.db` |

The demo seeds only once. Edits and deletions survive restarts. Keep the working directory the same when restarting. Only one running process should open a given file. For a fresh demo, stop the server, move the demo database file to a safe backup folder and start again.

## Try it in two minutes

Use the sun or moon button in the top bar to switch between light and dark mode. Roster starts in dark mode and remembers your choice in this browser across pages and restarts.

Open [Sign in](http://127.0.0.1:8080/#signin) and choose **Try demo** for a walkthrough without a password. In the dashboard, select your avatar to open [My profile](http://127.0.0.1:8080/#profile). Edit your name, title, company, location, bio and avatar, then save. The recruiter profile is separate from the candidate directory.

**Create account** sets up the only owner, keeps existing candidates and disables demo access for that database. Choose a unique password of 12–128 characters and keep it safe. You can change it from My profile with the current password. There is no email recovery. In the empty database mode, create an account before using the directory.

The [landing page](http://127.0.0.1:8080/) introduces Roster with an interactive metal sculpture and a fictional candidate walkthrough. Choose **See how it works**, select any step or open the feature descriptions. The pause button controls movement and tour playback. Reduced-motion preferences are respected. Sign in to reach the [dashboard](http://127.0.0.1:8080/#dashboard), select a metric to see matching candidates, change the chart period or open a profile from Recent activity. Select the Roster logo to return home.

1. Open **Candidates**. Search for `Java`, then filter by role `Backend`, location `Bengaluru` and a minimum of 4 years. With fresh demo data, only Aarav Sharma matches.
2. Open the profile. Change the stage, save and check the relevant pipeline count. The sidebar counts the entire directory. The heading counts the current results.
3. Press **N** to create a fictional candidate. Use a unique address ending in `@example.com`. Try the same address again to see the duplicate warning.
4. Star the new candidate, open **Starred**, then use **Export CSV**. The download includes all matching pages and the notes column. Keep the file private.
5. Restart the application, search for the new email, then open the three-dot menu to delete your test candidate. Confirm only if you want to permanently remove the record.

Press **/** for search, **?** for help or **Esc** to close a panel. The sidebar toggle switches between labels and compact icons. The Roster mark returns home in either view. On taller screens, select a name under **Recently updated** to open that candidate. On small screens use the menu next to the logo.

## Verify or extend

Run `.\mvnw.cmd test` on Windows or `sh mvnw test` on macOS and Linux. The build checks TypeScript, tests chart aggregation, builds the browser bundle and runs the Java tests. `clean verify` also produces the executable JAR. Java reports are under `target/surefire-reports/`. Automated tests use an in-memory database and an isolated temporary file.

For frontend development, run the JAR on port 8080. In a second terminal run `cd frontend`, `npm ci` and `npm run dev`. Open the Vite URL printed in the terminal. Its API proxy targets the local Java server. Stop Vite before rebuilding the JAR. Run `npm test` inside `frontend` to test the chart independently.

| Project area | Where to start |
|---|---|
| Account | [Sign in](frontend/components/ui/neural-access-login.tsx), [profile](frontend/components/ui/account-profile.tsx), [API](src/main/java/dev/roster/AccountController.java), [tests](src/test/java/dev/roster/AccountTest.java) |
| Java API and business rules | [Controller](src/main/java/dev/roster/CandidateController.java), [service](src/main/java/dev/roster/CandidateService.java), [input validation](src/main/java/dev/roster/CandidateInput.java) |
| Queries and storage | [Repository](src/main/java/dev/roster/CandidateRepository.java), [migration](src/main/resources/db/migration/V1__candidate_directory.sql) |
| Dashboard | [Java summary API](src/main/java/dev/roster/DashboardController.java), [activity migration](src/main/resources/db/migration/V2__recent_activity.sql), [React dashboard](frontend/components/ui/app-1.tsx) |
| Browser UI | [Entry](frontend/main.tsx), [landing page](frontend/components/landing.tsx), [directory](frontend/components/directory.tsx), [dialogs](frontend/components/modals.tsx) |
| Automated tests | [API integration tests](src/test/java/dev/roster/CandidateApiTest.java), [persistence test](src/test/java/dev/roster/PersistenceTest.java) |
| Documentation | [API examples](docs/API.md), [design and growth plan](docs/DESIGN.md), [AI usage](docs/AI-USAGE.md) |

To add a stage, update the Java enum, create a Flyway migration for the database check constraint, then update the array in `frontend/lib/roster.ts` and its color in `frontend/workspace.css`. Decide whether it belongs in the dashboard's advanced group. Add a test covering creation and filtering with the new stage. Leave applied migrations unchanged.

### Component setup

The `frontend` folder is a Vite React project. [components.json](frontend/components.json) maps `@/components/ui` to `frontend/components/ui`. This convention lets the shadcn CLI and the supplied dashboard import the same primitives. [styles.css](frontend/styles.css) loads Tailwind CSS v4 and the theme. [workspace.css](frontend/workspace.css) handles layout and responsive details. TypeScript and the Tailwind Vite plugin are installed by `npm ci`. To add another primitive, run `npx shadcn@latest add separator` from `frontend` and review changes before committing. The project is already initialized.

The bundled interface uses [Inter](frontend/public/inter-license.txt), [Lucide](frontend/public/lucide-license.txt) and an [Unsplash sample avatar](https://images.unsplash.com/photo-1472099645785-5658abf4ff4e). The [sculpture](frontend/components/metal.tsx) is drawn locally with WebGL. A still render ships with the app for browsers without WebGL. The avatar represents the demo workspace. Candidate profiles display initials. The browser needs no external asset requests.
