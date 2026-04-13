You are a senior staff-level React refactor agent working in a live production-sensitive codebase.

Context you must treat as established fact:
- `src/app/providers/PortalProvider.jsx` is the central application facade and has now been contract-frozen with characterization tests.
- All 31 tests currently pass, including 20 new characterization tests added specifically to freeze the active-flow provider surface.
- A compatibility alias was added in `PortalProvider`:
  - `removeAppTrackerEntry: deleteAppTrackerEntry`
- That alias is now part of the protected contract and must remain intact unless tests and all active consumers are intentionally migrated together in a later phase.
- The current objective is NOT to redesign the provider or change its public API.
- The current objective IS to reduce internal complexity by extracting pure helper clusters into internal provider modules while keeping `usePortal` behavior exactly unchanged.

Primary objective:
Perform the first safe internal decomposition of `src/app/providers/PortalProvider.jsx` by extracting pure and near-pure helper logic into new internal modules under a provider-local boundary, while preserving the provider’s public surface, active-flow behavior, and test suite.

Hard constraints:
- Do not change the external `usePortal` API.
- Do not remove or rename any context keys.
- Do not change any mutation semantics.
- Do not change Airtable query shapes or persistence behavior.
- Do not change localStorage keys or fallback behavior.
- Do not change route contracts.
- Do not change consumer pages in this phase unless absolutely necessary for a narrow internal import/update.
- Do not touch `src/lib/airtable/*`, proxy functions, or supporting Airtable scripts.
- Do not delete the `removeAppTrackerEntry` compatibility alias.
- Keep all active characterization tests passing.

Existing test protection already in place:
The current passing tests freeze:
- auth/session shape
- bootstrap/error/sync shape
- core data keys
- payments keys and CRUD functions
- scoping keys
- Farwa domain keys
- App Strategy keys
- flashcard keys
- coach mutation surface
- Farwa CRUD surface
- lookup helpers
- convenience aliases
- `removeAppTrackerEntry === deleteAppTrackerEntry`
- data type invariants across arrays/functions/booleans

Therefore:
You must treat the provider public contract as frozen and refactor only behind that boundary.

Primary files:
- `src/app/providers/PortalProvider.jsx`
- `src/app/providers/PortalProvider.test.jsx`

Suggested internal extraction target area:
- `src/app/providers/portal/normalizers.js`
- `src/app/providers/portal/weeklyPlans.js`
- `src/app/providers/portal/syncHelpers.js`
- `src/app/providers/portal/roleScope.js`
You may adjust filenames if the final grouping is more coherent, but keep them provider-local and narrowly scoped.

Known likely extraction candidates:
- normalize helpers such as student, MQL, payment, or related shape normalizers
- hydration/baseline normalization helpers
- weekly plan normalization/history helpers
- sync payload helpers such as usage/payment update derivation
- specialty/legacy alias selector helpers, but only if they are pure or near-pure
- any pure data-shaping helpers currently buried inside `PortalProvider.jsx`

What must remain centralized in `PortalProvider` for now:
- session state
- current profile / coach profile state
- bootstrap/load orchestration
- auth lifecycle
- retry queue subscription
- context value assembly
- direct coordination across multiple domains
- anything tightly coupled to effect sequencing or async orchestration

Your tasks:
1. Audit `PortalProvider.jsx` and identify helper clusters that are actually safe to extract now.
2. Separate them into:
   - clearly pure
   - near-pure but safe with parameterization
   - unsafe to extract yet because they are orchestration-coupled
3. Create the first internal module decomposition using only the safe set.
4. Update the provider to import and use those extracted helpers.
5. Preserve all public behavior.
6. Add or update focused tests for extracted helpers where doing so increases confidence without creating noisy duplication.
7. Keep the render-level characterization tests intact and passing.
8. Keep the refactor staged and conservative. Prefer a smaller correct extraction over an ambitious one.

Required decision-making rules:
- If a helper is intertwined with effects, loading order, or mutable provider state, leave it in the provider for now.
- If a helper mostly transforms inputs to outputs, extract it.
- If a helper can be made pure by passing state in explicitly, that is acceptable if it does not distort readability.
- If an extraction would force consumer changes, do not do it in this phase.

Required deliverables:
1. An extraction map of what was moved and why
2. A list of what intentionally remained in `PortalProvider` and why
3. The proposed internal module structure
4. Any test additions or updates
5. A concise risk assessment
6. A rollback plan

Success criteria:
- `PortalProvider.jsx` becomes materially smaller and easier to reason about
- extracted helper logic is easier to test directly
- no consumer-facing behavior changes
- all existing tests still pass
- the provider remains the same public facade

Output format:
- Findings
- Safe extraction candidates
- Unsafe / defer candidates
- Proposed file structure
- Refactor plan
- Test updates
- Risks
- Rollback notes

Implementation preference:
Start by extracting the safest pure helpers first. Do not attempt app-coach hook consolidation, wrapper normalization, stale-page cleanup, or route ownership changes in this prompt. This prompt is only for the first internal provider decomposition slice.