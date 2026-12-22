---
name: mobile-app-engineering
description: Engineering playbook for building, hardening and releasing mobile or client apps that talk to a REST backend, ship over-the-air (OTA) updates and use remote config. Covers API layering (single endpoints file, one shared client, token refresh, session-expiry events), error handling, uploads, OTA publish/rollback runbooks, runtime-version splits, remote-config force-update gates and platform-staggered rollouts, contract testing against a backend snapshot, pure-logic testing, secrets/logging hygiene, and release docs. Use this skill whenever the user is starting, refactoring, auditing or releasing a React Native / Expo / Flutter / native iOS-Android / web SPA app, mentions API client, token refresh, 401 loops, EAS Update, CodePush, force update, Remote Config, runtime version, rollback, contract tests, or release checklist, even if they do not say "playbook". Principles are stack-agnostic; Expo/React Native examples are illustrative.
---

# Mobile App Engineering Skill

A set of decisions (not files) distilled from a production Expo SDK 57 / React Native app with a REST backend, OTA updates and Firebase Remote Config. Copy the **decisions**, after inspecting the target project. Never copy files wholesale.

## How to use this skill

1. **Inspect first** (read-only). Fill in the checklist in section 1.
2. **Map** each principle in section 2 onto what the project already has. Keep the project's naming, libraries and conventions. Do not introduce a second state or networking library next to an existing one.
3. **Take the smallest step** toward each principle (e.g. 200 scattered `fetch` calls: create endpoints file + client, then migrate feature by feature; never rewrite everything at once).
4. **Say what you applied and what you skipped, and why** (in the PR description or reply).
5. Re-run the relevant checklist in section 10 after each step.

Treat this as a menu. A small app with one backend gets most value from: API centralization (2), the release runbook (5) and the safe-change checklists (10).

Honesty rule: when advising, label statements as *what the project does today*, *a recommendation*, or *unverified*. Do not claim a practice exists in the project unless you read it in source or docs.

---

## 1. Inspection checklist (before changing anything)

| Question | Where to look | Why it matters |
|---|---|---|
| Framework and version? | `package.json`, `pubspec.yaml`, `build.gradle`, `Package.swift` | APIs change between versions; read the versioned docs, do not trust memory. |
| Existing API layer? | grep `fetch(`, `axios`, `Retrofit`, `URLSession`, `http.get`, `dio` | Decides whether you are building centralization or migrating to it. |
| Where do URLs live? | grep `https?://`, `'/api`, `"/auth` outside config | Measures how scattered endpoints are. |
| Auth storage and refresh? | grep `Authorization`, `refresh`, `401`, `token` | Refresh duplicated per call site is the top cause of logout loops. |
| State flow? | Context, Redux, Zustand, react-query, Bloc, Provider | Reuse what exists. |
| How are updates shipped? | `eas.json`, `app.config.*`, CodePush, Shorebird, store-only | Decides which OTA section applies. |
| Remote config? | Firebase, LaunchDarkly, custom endpoint | Decides whether a force-update gate exists. |
| Tests and how they run? | `package.json` scripts, `test/`, CI config | Pick the lightest infrastructure that fits. |
| CI / lint / type-check enforcement? | `.github/`, `.eslintrc*`, `tsconfig.json` (watch for `noCheck`/`skipLibCheck` abuse) | Layering rules are worthless unless enforced. |
| Secrets? | `.env*`, `eas.json`, CI files, committed plist/json | Find leaks before adding more config. |

---

## 2. API architecture (highest-value section)

### 2.1 Layering

```
Screen / hook
   -> features/<f>/api/<name>.api   (request functions, one object per feature)
        -> api/endpoints   (paths only)
        -> api/constants   (non-path constants: pagination, return URLs)
        -> buildQuery      (?a=1&b=2, skipping null/undefined/'')
        -> shared/apiClient (auth header, refresh, errors, session end)
             -> fetch(BASE_URL + path)
```

Rules:
1. Only the endpoints file contains path strings. Paths only; query strings stay in feature API modules.
2. Only the client calls the network layer against the backend (document the exceptions, e.g. the refresh call, native file upload).
3. Only feature API modules call the client. UI calls feature API modules or hooks, never builds URLs.
4. Non-path constants live in a constants file, not the endpoints file.

### 2.2 Endpoints file conventions
- Single exported object grouped by **backend domain** (AUTH, USERS, BOOKINGS...), not by screen.
- Static path -> string. Parameterized path -> function returning a string: `BY_ID: (id) => \`/bookings/${id}\``.
- `UPPER_SNAKE_CASE` keys. Two keys may share one path (`LIST`/`CREATE`) so call sites read naturally.
- Base URL is **not** in the file; the client prepends it from config.
- Why: a backend route rename is a one-line change, "what does the app call?" has one answer, and a contract test can import the object.

### 2.3 Centralizing a legacy project
Extract magic numbers and URLs **without changing behaviour**, in one commit. Change values later, in a separate commit.

### 2.4 The shared client: behaviour to reproduce

```
request(path, {skipAuth, method, body, headers}):
  token = skipAuth ? null : store.get("accessToken")     # read per call
  headers = defaults + (token ? Authorization : none) + caller headers
      # Content-Type JSON unless body is multipart FormData (runtime sets boundary)
  try response = http(BASE + path)
  catch -> throw {status: 0, message: "Network request failed"}
  if response.status == 401 and not skipAuth and path not in {REFRESH, LOGOUT}:
      refreshOnce()                     # single in-flight; others wait on a queue
      response = retry(path, newToken)  # exactly once
      if response.status == 401: endSession(); throw SessionExpired
  body = parseJson(response) or throw {status, "Invalid server response"}
  if response.status == 403 and body.code == "ACCOUNT_SUSPENDED": endSession()
  if not ok: throw {status, ...body, message, errors}
  return body

refreshOnce():
  if inFlight: await it; return
  inFlight = POST REFRESH {refreshToken}   # raw call, not through request() (no recursion)
  ok          -> store BOTH tokens, wake waiters
  401         -> terminal: endSession(), reject waiters with SessionExpired
  5xx/network -> NON-terminal: reject waiters with NetworkError, KEEP the session

endSession(): clear tokens + cached user, emit "sessionExpired" event
```

Key decisions and why:
- **One shared in-flight refresh.** If five requests 401 at once and each refreshes, a rotating refresh token is used five times and backend reuse-detection revokes the session. This is the single most important behaviour to reproduce.
- **Only an explicit 401 from the refresh route is terminal.** A flaky connection must never sign anyone out.
- **Retry once, then end the session.** Refreshing again would not help.
- **Session expiry is an event, not a navigation call.** The transport layer never imports UI/navigation; the auth provider subscribes and routes to sign-in. Dependency points one way; many listeners can react.

Stack equivalents: Axios interceptors; OkHttp `Authenticator` (already serializes); Dio `QueuedInterceptor`; Swift `actor` guarding a refresh `Task`.

### 2.5 Query strings and pagination
- One `buildQuery(params)` helper; skip `null`, `undefined`, `''`.
- Define one `Paginated<T>` type and one `usePaginated` helper **before the second paginated list is written**. Convention-only pagination plus ad hoc response-shape tolerance does not scale.

### 2.6 Feature API modules
- One file per feature exporting an object of functions (`bookingsApi`, `authApi`).
- Top-of-file comment listing each route called (`GET /bookings?page=&limit= -> paginated list`).
- Imports limited to endpoints, constants, client, `buildQuery`.
- Export response parsers next to the calls so tolerance for response shape lives in one place and is testable.
- Unauthenticated calls pass `skipAuth: true`.

### 2.7 Errors
- Throw a real `Error` subclass (`ApiError {status, code, message, errors}`) so stack traces exist. `status: 0` = network failure.
- One `formatApiErrorMessage(error, fallback)` that flattens field errors into readable lines.
- **Switch on stable machine `code`, not message text.** Ask the backend for codes; message-regex predicates break when copy changes.
- Add a **request timeout** with `AbortController`; a hung connection must not wait forever.

### 2.8 Uploads
- Native file upload (stream from disk, no JS memory load) bypasses `fetch`, so it must reproduce auth + refresh-once-and-retry. Export `refreshAccessToken()` for that reason.
- Prefer **one** upload helper sharing the same auth/refresh function; two mechanisms means two places to fix.
- Convert exotic image formats (HEIC/AVIF) to JPEG before upload; pass PDFs through.

### 2.9 Types
Generate types from the backend OpenAPI document or validator schemas, and turn type checking **on from day one**. `noCheck: true` makes types decorative.

### 2.10 Adding or changing an endpoint
1. Read the backend contract (changelog / OpenAPI / source). Write down the route and field list.
2. Add path to endpoints file under the right domain.
3. Add function to the feature module (`buildQuery`, constants, `skipAuth` correct; uploads via the upload helper).
4. Update the module's route comment; add a response parser if shape needs normalizing.
5. Call from a hook/screen; map errors via the formatter.
6. Put non-trivial logic in a pure `*Rules` file with a test.
7. Update contract snapshot/golden files and run tests (section 6).
8. Record in the release changelog; clear the item from the pending-work doc.

### 2.11 Preventing drift (detect with read-only greps, enforce in lint/CI)

| Drift | Detection |
|---|---|
| Raw path strings outside endpoints file | `grep -rnE "['\"\`]/(auth\|users\|bookings)" src \| grep -v api/endpoints` (adapt domains) |
| Network calls outside the client | `grep -rn "fetch(" src \| grep -v apiClient` |
| Token reads outside client/auth | `grep -rn "accessToken" src \| grep -v -e apiClient -e AuthContext` |
| Screens importing the client | `grep -rn "apiClient" src/features/*/screens` |
| Shared layer importing a feature | grep `from '.*features/` inside `shared/` |

Convert these to ESLint `no-restricted-syntax` / `no-restricted-imports` or a CI grep step.

---

## 3. App shell, navigation and state

- **One place decides which top-level navigation tree is shown** (e.g. traveler vs staff/guide UI by account kind and permissions). Lazy-require one tree if circular imports bite.
- Give non-UI code a **navigation ref** (push handlers, session expiry) rather than importing screens.
- Wrap the app in an error boundary and a global uncaught-error handler.
- Keep **pure business rules in files with no framework imports** (`*Rules`, `utils`) so plain Node can test them.
- Cross-cutting services (client, analytics, remote config, updates) live in `shared/`; features import shared, never the reverse.
- Context + per-feature hooks is fine for small apps. If screens refetch the same lists constantly, add a query cache (TanStack Query or equivalent) **behind** the feature API modules without changing their signatures.

---

## 4. Environment configuration

Chain: `.env` / hosted env vars -> one config module (trims, applies defaults) -> exposed config -> one runtime module (`env`) that everything else imports.

- Exactly one module reads environment values.
- **Defaults must be safe for the worst case (publish with nothing set) or must fail loudly.** Defaults that point at `localhost`/sandbox in a release pipeline are dangerous.
- Rewrite loopback hosts (`localhost`, `127.0.0.1`, `10.0.2.2`) to the dev machine host for physical-device testing, development only.
- Track `.env.example` with placeholders only; gitignore real `.env*`.
- Add a test that asserts no development URL appears in source.

---

## 5. OTA updates and release management

### 5.1 Decide: OTA or store build
JS and asset changes can go OTA. Anything touching native code, native dependencies, config plugins, native settings or the app version needs a new store binary.

### 5.2 Runtime version
- OTA payloads must only reach binaries that can run them. Policy `appVersion` (runtime = app version) is simple but **bumping the version splits users**: old binaries stay on their last OTA until they update from the store. Plan how the old audience will be reached (check out the old code, publish to that runtime separately).
- Use remote build numbering with auto-increment so placeholder build numbers in config do not matter.

### 5.3 Startup behaviour
- Let the app control when a new bundle applies (disable automatic checks).
- At launch, behind the splash, check and download, racing the splash duration. If it finishes in time, reload before the home screen; otherwise apply on the **next cold launch**.
- **Never reload mid-session** (mid-booking, mid-payment loses state).
- Every failure resolves to "keep current bundle". No-op in dev clients/Expo Go. Handle rollback-to-embedded.
- Log update events (available, downloaded, failed, applied) and set the OTA update ID as an analytics property so an issue can be tied to an exact group.

### 5.4 Branching and versioning
- Single-purpose branches merged by PR to `main`. **Publish an OTA only from merged `main`**, never from a feature branch.
- Git moves code into `main`; the update tool publishes. Keep those steps separate.
- Stage by explicit path (`git add -- <file>`), never `git add .` / `-A`; never stage scratch files, dumps or `.env`.
- One change record per release/OTA with a status table (implemented, manual testing, automated tests, OTA group ID, post-publish device checks). State what was **not** done ("Pending"), and keep records free of commands and secrets.

### 5.5 Release runbook (shape worth copying)

| # | Step | Purpose |
|---|---|---|
| 0 | Reference table: repo, channel->branch map, runtime, build IDs, previous OTA group, latest commit | One place to look; update after each release |
| 1 | Prepare on a branch, explicit staging, PR, merge | Keep unrelated files out |
| 2 | Backend readiness confirmed by the backend owner | Mobile repo cannot verify migrations/flags; require human confirmation |
| 3 | Pull `main`, verify clean tree and expected commit | Publish exactly what was merged |
| 4 | Binary compatibility: list builds, diff native files vs build commit, run fingerprint compare **with production variables loaded** | OTA must not reach a binary that cannot run it |
| 5 | Verify channel->branch mapping; **record the rollback group before publishing** | Know your rollback target first |
| 6 | Hosted production environment variables set | Build-profile `env` may not apply to update publishing on newer SDKs |
| 7 | Sanitized config check: print hosts and yes/no flags only | Catch "published with localhost config" without printing secrets |
| 8 | Final checklist | Gate |
| 9 | Publish one group for all platforms | |
| 10 | Verify publication; then open the app **twice** on a real device (updates apply on next launch) | |
| 11 | Rollback procedure (5.7) | |
| 12 | After: update the reference table, record group ID, delete branch | |

Variable visibility (EAS): use plaintext for everything an update needs; reserve `sensitive` for keys that must not print; **never `secret`**, as secret values are unavailable during `eas update`.

### 5.6 Pitfalls
- Publishing from a plain terminal without the hosted production environment resolves config to dev API / sandbox / analytics off. The OTA would break the app.
- Build-profile `env` is not applied to `eas update` on newer SDKs; pass the environment explicitly.
- Fingerprint compare without production variables loaded gives misleading diffs. A store build legitimately changes the fingerprint; that is not an OTA blocker.
- Some channel-inspection commands print API keys unless filtered; use JSON output with a filter.
- Record the exact command and environment used for every OTA. Do not rely on memory.
- Update-time variables copied into several places (build profile, workflow YAML, hosted env) will drift. Keep one source.

### 5.7 Rollback (know the target before publishing; never delete update groups)
In order of preference (Expo/EAS examples):
```bash
npx eas-cli update:rollback <NEW-GROUP-ID> --message "Rollback <date>"
npx eas-cli update:republish --group <PREVIOUS-GROUP-ID> --branch production --message "Rollback to <date>"
npx eas-cli update:roll-back-to-embedded --branch production --runtime-version <v> --message "Rollback to embedded"
```
Re-run publication verification afterwards. Practise a rollback drill at least once.

---

## 6. Remote Config and force-update

### 6.1 Parameters (all strings; every one has an in-code default)
| Key | Default | Purpose |
|---|---|---|
| `min_supported_version` | `'1.0.0'` | Below this: mandatory update |
| `latest_store_version` | `'1.0.0'` | Below this: optional update (mandatory if `force_update`) |
| `force_update` | `'false'` | Makes "below latest" mandatory |
| `update_message` | friendly default text | Copy for sheet and gate |
| `ios_store_url` / `android_store_url` | `''` | Store links, separate keys per platform |

- Fetch interval ~1 hour in production, 0 in dev/staging. Force a refresh (throttled, e.g. once per 15 s) every time the app returns to the foreground.
- Use the SDK's **public** getters; do not read private fields.

### 6.2 Pure policy function (SDK-free, unit-tested)
```
compareVersions(a, b)   # numeric per segment; NEVER string-compare ('1.10.0' < '1.9.0' as strings)
policy({current, min, latest, force}):
  current < min                  -> FORCE_STORE_UPDATE
  force && current < latest      -> FORCE_STORE_UPDATE
  current < latest               -> OPTIONAL_STORE_UPDATE
  otherwise                      -> NONE
```
The decision that locks users out must be testable without a device or Firebase.

### 6.3 UI
- A controller evaluates the policy at launch and on every foreground. Force shows a gate and hides the soft sheet.
- **Gate:** full-screen blocking modal, no close button, Android back does nothing, one action (**Update**) that opens the platform store URL. Soft sheet: **Later**, dismissed for the session only.
- If the store URL is empty the gate must not trap users silently; verify the URL for the platform before activating.

### 6.4 Fail open
Fetch failure, missing SDK, init failure, dev client, or an exception in the controller must leave the user in a working app (fall back to defaults under which nobody is blocked). Blocking is an explicit, successful read of a value, never an inferred state from a failure. Consequence: an offline device can open an outdated app. That is the right availability trade-off.

### 6.5 Changing values safely
- Values are shared by every install. **Never edit Defaults while testing.** Create a condition matching only the test build (exact version match, e.g. "app version exactly 1.0.6", not "greater than"), test on it, then delete it.
- Soft vs mandatory is expressed purely through values.
- Order for a mandatory update: store build available to the users being forced -> raise `latest_store_version` (soft nudge, observe) -> raise `min_supported_version` (hard gate). **Never the reverse.**
- Take a template backup and note the template version before every change. Rollback = revert from publish history; the foreground refresh makes it reach users on next resume.

### 6.6 Platform-staggered rollouts (e.g. Android first, iOS later)
- `min_supported_version` is a **single key shared by iOS and Android** installs of the same version number. Raising it blocks both.
- Scope the blocking value to the ready platform with a **conditional value** (platform condition, plus app-version condition if needed), leaving Default untouched. The code needs no change because it just evaluates what the device receives.
- Verify on a real device of the **other** platform that no gate appears.
- Record the activation in the repo the same day: date, platform, exact values and conditions, template version, device checks. Otherwise docs mislead readers into thinking the gate is off.

---

## 7. Testing and quality

### 7.1 Layers
1. **Unit tests of pure logic** (policy, booking windows, checkout/payment rules). Use the runtime's built-in test runner if nothing else exists; lightest option that fits.
2. **Contract tests** against a backend snapshot (7.2).
3. **Regression tests** pinned to past bugs.
4. **Static source-text assertions** only for invariants that must not silently disappear (gate mounted, no dev URL in `src`). They break on refactors and prove nothing about runtime behaviour; do not use as a substitute for behaviour tests.
5. **Live checks** against a *local* backend only, guarded to abort unless a health endpoint reports non-production.

Commit the tests. If your strongest tests are local-only, CI and teammates cannot run them. Run unit + contract tests in CI on every PR.

### 7.2 Contract testing when you cannot touch the backend repo
1. **Snapshot** the backend contract (routes, auth guards, validator schemas, enums, source commit hash) into a diffable data file via a read-only script.
2. **Inventory** the client's calls mechanically (method, path, query, payload, auth flag, multipart).
3. **Golden files** hold the approved inventory; a script regenerates them so any change is a deliberate, reviewable diff.
4. **Tests:** every client call maps to a backend route; auth flag matches the route guard; payloads validate against backend schemas; query params valid; multipart; response handling; error handling; refresh-token behaviour.
5. **Changelog examples:** check the backend changelog's example payloads against client parsers.
6. **Report:** call-to-route matrix, open mismatches, NOT VERIFIED list. It is a contract-coverage report, not code coverage.
7. Keep unverifiable items as visible `todo` tests with the reason, never delete them.

To load app code in plain Node, register a hook that strips TypeScript and resolves extensionless imports, and stub native modules. JSX files cannot load this way, which is another reason to keep rules in non-JSX files.

Alternatives: Pact, OpenAPI-diff tooling, generated clients plus type checks.

### 7.3 Read-only evidence when you may not touch another system
Extract with read-only helpers (print with line numbers, `git grep -n`), save as dated files, and prove no side effects with `git status --short` snapshots before and after. Keep these in an ignored or clearly separate place so they never enter a commit.

---

## 8. Security, secrets, logging

- Gitignore `.env*`, keystores/certs (`*.jks`, `*.p8`, `*.p12`, `*.key`, `*.pem`, `*.mobileprovision`), native folders if generated, tool scratch dirs. Track only `.env.example`.
- **Store tokens in Keychain/Keystore** (`expo-secure-store`, `react-native-keychain`, native equivalents), not plain AsyncStorage/SharedPreferences. Keep non-secret profile data in ordinary storage.
- Mobile API keys (Maps etc.) cannot be secret: **restrict by package name / bundle ID and API** in the provider console, move them to hosted env, remove plaintext copies from config and workflow files.
- Firebase client config files are documented as non-secret, but pick one policy (commit or not), restrict their API keys, and align the docs.
- Analytics: a blocklist of sensitive keys (`password`, `otp`, `token`, `authorization`, `card`, `cvv`, `pin`...) matched **case-insensitively**, drop non-primitive params, truncate strings, collect only in non-dev builds with the flag on.
- One leveled logger with automatic redaction of token-like keys, silent in production except errors sent to a crash reporter.
- **Add a crash reporter** (Sentry/Crashlytics) tagged with app version and OTA update ID so an OTA regression is visible.
- Release runbooks must never print secrets (print hosts and yes/no flags only).
- Evaluate certificate pinning against your threat model; not needed for every app.

---

## 9. Documentation and Git practices

- One change record per release/OTA (scope, status table, what changed, what is pending, group IDs, post-publish device checks).
- Runbooks (repeatable procedure) separate from change records (history).
- A pending-work queue for backend-driven mobile work; clear items as they ship.
- An assistant instruction file (`AGENTS.md`/`CLAUDE.md`) that points AI tools to versioned framework docs and states binding rules (e.g. which system is authoritative, what the assistant must not run or commit).
- Track runbooks and test plans; keep raw dumps and scratch in an ignored `scratch/` directory.
- Update the change record the same day as any rollout step (e.g. force-update activation).
- Adopt a short commit convention and a PR template carrying the release checklist.

---

## 10. Checklists

### 10.1 New endpoint
- [ ] Backend contract read; route and field list written down
- [ ] Path added to endpoints file under the correct domain
- [ ] Function added to feature module; `buildQuery`, constants, `skipAuth` correct
- [ ] Route comment updated; response parser added if needed
- [ ] Rules extracted to a pure file with a unit test
- [ ] Contract snapshot regenerated; golden diff reviewed; tests pass
- [ ] Drift greps (2.11) clean
- [ ] Pending-work doc updated

### 10.2 Safe OTA
- [ ] JS/asset-only change; no native dependency, plugin or native config changed
- [ ] Target runtime equals installed binary's runtime
- [ ] Published from merged `main` at the expected commit; clean tree
- [ ] Backend changes the release depends on are live (confirmed by a person)
- [ ] Update-time variables from one hosted source; sanitized config check passes
- [ ] Previous group ID recorded as rollback target
- [ ] After publish: verify group; force-quit and reopen twice on a real device per platform
- [ ] Change record updated including device check results

### 10.3 Remote Config change
- [ ] Template backed up; current version noted
- [ ] Change made through a condition first, never on Default
- [ ] Condition cannot match builds that must not be blocked (exact version, platform)
- [ ] Store URL verified for each affected platform
- [ ] Real-device check per platform: sheet/gate appears where expected; non-target device unaffected
- [ ] Airplane-mode launch opens normally
- [ ] Promote to Default only when the target version is available to everyone affected; delete the condition
- [ ] Final values and template version recorded in the repo

### 10.4 Store release
- [ ] `version` bumped; runtime implications understood (old OTA audience stays behind)
- [ ] Native diff reviewed; new native modules/permissions listed in the change record
- [ ] Production-profile build created; build IDs recorded in the runbook table
- [ ] Store metadata and compliance done (privacy, export compliance, review notes)
- [ ] Both platforms verified on real devices from the store track before widening
- [ ] Force-update activation planned per platform and recorded afterwards

### 10.5 Release-readiness audit
- [ ] Unit and contract tests pass; contract report has 0 failed
- [ ] Backend snapshot taken from the commit that is (or will be) in production
- [ ] No dev URL, localhost or sandbox flag reachable in production config
- [ ] Golden diff for this release reviewed
- [ ] Bundling check (`expo export` or equivalent) completes for all platforms
- [ ] Manual checklist on real Android and iOS devices, recorded
- [ ] Native diff vs last production builds empty (OTA) or understood (store build)
- [ ] Dead-code / unused-export review of changed areas

### 10.6 Periodic architecture health check
- [ ] Drift greps clean
- [ ] Contract suite green against a fresh backend snapshot
- [ ] No secrets or dev URLs in tracked config; keys restricted
- [ ] Untracked docs and scratch files triaged

---

## 11. Core lessons (one-liners to apply when advising)

1. **Centralize before you scale:** one endpoints file and one client when the second feature lands, not the fortieth.
2. **Share one token refresh; only an explicit 401 on refresh is terminal.**
3. **Keep the transport layer UI-free;** session expiry is an event.
4. **Keep decision logic pure** and unit-tested.
5. **Fail open on remote config; fail closed on binary compatibility.**
6. **Publish only from merged `main`, with hosted env vars, and sanity-check resolved config** before and after.
7. **Know your rollback target before publishing.**
8. **Version bumps split OTA audiences;** plan for the old runtime.
9. **Roll out forced updates per platform and per version, in the right order, with scoped conditions;** document the activation.
10. **When you cannot touch another system, gather read-only evidence and prove you changed nothing.**
11. **Record what was not verified** (`todo` tests, "Pending" statuses beat silent gaps).
12. **Defaults that point at development are dangerous in a release pipeline;** prefer failing loudly.

---

## 12. Target setup for a new project

1. `api/endpoints`, `api/constants`, one client, `features/<f>/api` modules, an `ApiError` class, `Paginated<T>`, generated response types, type checking on from day one.
2. Tokens in secure storage; one shared refresh; session events; request timeout.
3. Lint rules enforcing API layering (no raw URLs, no network calls outside the client, no feature-to-feature imports); type check and unit tests in CI on every PR.
4. Contract tests committed, snapshot refreshed by a documented script, golden files reviewed in PRs.
5. One hosted source of update-time environment values; a scripted release (publish, config check, verify) instead of a manual list.
6. Remote Config (or equivalent) with in-code safe defaults, a pure policy function, a non-dismissible gate, platform- and version-scoped conditions, recorded activation.
7. Crash reporter tagged with app version and OTA ID; leveled, redacting logger.
8. Per-release change records and a repeatable runbook, both tracked in Git.
