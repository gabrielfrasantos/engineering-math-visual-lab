# engineering-math-visual-lab — Agent Rules

<!-- shared:begin 0.7.0 sha256:000f44de0ff3a5bd -->
Canonical rules for Claude, Copilot and sub-agents. Sections marked *(shared)* come from embedded-pro/embedded-agent-kit:
edit them there, not here. *(repo)* sections belong to this repository. *Exceptions* overrides a shared rule.

## Behaviour *(shared)*

- **Be as terse as possible.** No preamble, summary or narration. Report file paths and pass/fail.
- Everything you write — code, docs, agent files, PR text — uses the fewest words that stay unambiguous.
- Prose (docs, comments, agent files, commit and PR text) follows ASD-STE100 Simplified Technical English:
  one word, one meaning; active voice; one instruction per sentence; sentences ≤ 20 words (procedures) or ≤ 25 (descriptions).
- Ambiguous request: ask. Clear request: act.
- Do only what was asked. No unrelated refactors, no extra features.
- Batch reads, don't re-read, prefer targeted edits.
- Never change a shared section. Add a deviation to *Exceptions* only when the user approves it.

## Workflow *(shared)*

1. Multi-file or architectural change: update the design document first. Get approval before you write code.
2. Read *Domain* and *Build*. Read each `.github/instructions/*.instructions.md` whose `applyTo` matches a file you change.
3. Find the nearest existing pattern. Follow it.
4. Per behaviour: write a failing test, write the minimum code that passes it, refactor with all tests green.
5. Add each new file to its `CMakeLists.txt`.
6. Update the documentation for each behavioural change.
7. Run the *Build* commands until build and tests pass. Never disable, skip or weaken a test to get green.
8. Non-trivial change: run the `reviewer` agent, or ask the user to run it. Fix each CRITICAL and WARNING finding.
9. Report changed files, build pass/fail, test pass/fail.

## Memory *(shared)*

Scope: production code. Tests and host tools may use the heap.

- Forbidden: `new`/`delete`/`malloc`/`free`, `make_unique`/`make_shared`,
  `std::vector`/`string`/`deque`/`list`/`map`/`set`, recursion.
- Use: `infra::BoundedVector<T>::WithMaxSize<N>`, `infra::BoundedString::WithStorage<N>`,
  `infra::BoundedDeque`, `infra::BoundedList`/`IntrusiveList`, `std::array`, `std::optional`, `std::variant`.

## Interfaces & errors *(shared)*

- No virtual destructors: each adds a deleting destructor and thunks to flash.
  Interface = pure virtual methods + `protected: ~I() = default;` (non-virtual).
- Public `virtual ~Base() = default;` only on a base destroyed through a base pointer:
  `delete`/`std::unique_ptr<Base>`, `infra::PolymorphicVariant<Base, ...>`, `infra::OptionalForPolymorphicObjects<Base, ...>`.
  Put it on that base, not on every interface.
- Not needed for `std::variant`, `std::optional<Concrete>`, `infra::SharedPtr`: they destroy the concrete type.
- No exceptions. `std::optional`, `bool` or status enum; `really_assert` for preconditions. Never swallow an error.
- Constructor injection; no global state.

## Optimisation *(shared)*

- No `#pragma GCC optimize`, no `optimize` attribute: GCC won't inline across differing options.
  The consumer sets flags per translation unit.
- `OPTIMIZE_FOR_SPEED` only on hot functions defined in a header.
- Hot paths: no heap, no virtual dispatch, no blocking.

## Style *(shared)*

- `.clang-format` is authoritative. Allman, 4 spaces, `{}` init.
- PascalCase types/methods; camelCase members and enum values; lowercase namespaces.
  No `I` prefix; implementations end in `Impl`.
- `#pragma once` only.
- Fixed-width integers. `const`/`constexpr`-correct. Functions ≤ 30 lines (hard limit 50).
- Comments: non-obvious *why* only, one line. No `TODO`/`FIXME`, commented-out code, or restating the code.
  Fix or delete a comment the change makes stale.

## Testing *(shared)*

- `TEST_F` for fixtures, `TYPED_TEST` for types, plain `TEST()` for stateless checks.
- `StrictMock` only. `EXPECT_NEAR` with explicit tolerance. Fixture in an anonymous namespace, macros outside.
- Heap allowed in tests.

## Documentation *(shared)*

- Update docs before or with any behavioural change.
- One fact, one place: link, never restate.
- Visuals: Mermaid or ASCII.
- Put each document in the folder for its kind: `theory/` (physics, mathematics, algorithms),
  `architecture/` (structure and deployment), `design/` (one component each),
  `verification_and_validation/` (test plans, test design, requirements).
- A test strategy or test plan is never a design document.
- Every document starts with front matter: `title`, `type`, `status`, `version`, `date`.
- A design document describes the component: responsibilities, behaviour, interfaces, states, limits.
  It names no MCU, board, vendor peripheral, register, clock frequency, class, function or file.
  Say "the target". Say "on the reference board" for a measured figure.
- Only an architecture document names the deployment target.
- A design document opens with `## Responsibilities`: one list of what the component does.
  No "not responsible for" list. Put boundaries in *Interfaces* (Required).
- No "Open Questions" section. Open an issue and link it. Put a known limitation in *Constraints & Limitations*.
- After a documentation change, build the rendered output if the repository has a build for it.
  Check that each diagram renders and that no table column runs into the next.
- Skill `doc-writer`, when installed: load it before you create or change a document.

## Desktop tools *(shared)*

Scope: host tools that people install and run, GUI or console.

- Open the log file first in `main`, before the application object.
  A GUI-subsystem build (`WIN32_EXECUTABLE`) has no stderr: the log file is its only output.
- Write the log to a per-user writable folder (`AppLocalDataLocation`) and rotate it.
  Capture the toolkit's messages (`qInstallMessageHandler`) from debug level.
- Install a crash handler after the log. It writes a `FATAL` line on a crash signal, `std::terminate`
  or an unhandled SEH exception, and a minidump on Windows. Qt tools use ui-cpp's `IssueLog` and `CrashReporter`.
- Log each start-up step: version, OS, toolkit version, arguments, restored settings, first frame.
- Provide `--safe-start`: it skips the saved state, so a bad saved state cannot block start-up.
- Give the log folder a menu item (Help ▸ Open Log Folder).
- Install test: start the tool, close it normally, then start it again with saved state.
  Print the log. On a failure, upload the log folder and the dumps.
<!-- shared:end -->

## Domain *(repo)*

- A static web page: 3D lessons that rebuild an engineer's mathematics. Design: `doc/design/visual-lab.md`.
  Parts and technology: `doc/architecture/web-app.md`.
- TypeScript, no framework. The *Style* rules apply to TypeScript too: Allman, 4 spaces, PascalCase functions and methods.
  The C++ rules (*Memory*, virtual destructors, optimisation, CMake, `.clang-format`) have no object here.
- `src/lesson/`: the lesson contract, the step machine and the scene description. `src/<lesson>/`: one lesson each.
  `src/shapes/`: the ball, the box, the point, the plane, the matrix and the sums of arrows that several
  lessons share.
  `src/catalogue/`: every lesson, in the recommended order. Its tests check the contract of each lesson.
  `src/progress/`: the record of the learner and its text form.
  `src/page/`: the elements, the 3D renderer and the storage. Only this part uses the browser.
- A lesson computes each answer. Its text holds no hand-written result. Tests check each algorithm against an
  independent reference.
- A random draw uses the seeded `Random` and `%`, never `Math.random`: a seed must give the same question forever.
- The record of the learner keeps its text form. A change that old records do not fit needs a new version number.
- Learner text follows *The voice* in the design document. Tests check it.

## Build *(repo)*

```bash
npm ci
npm run check && npm test
npm run build && npm run browser
```

`npm run dev` serves the page while you edit it. The browser tests run on the built page.

## Exceptions *(repo)*

None.
