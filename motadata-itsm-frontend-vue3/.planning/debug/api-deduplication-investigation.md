---
status: investigating
trigger: "Duplicate API calls on /software-license/:id route"
slug: api-deduplication-investigation
goal: find_and_fix
tdd_mode: false
---

# Investigation: API Deduplication vs Lifecycle Fix

## Symptoms
User reports 4x duplicate API calls for pickers on the `/software-license/:id` route.

## Hypotheses
- **H1**: API deduplication (Map-based caches) is necessary because multiple component instances are rendered simultaneously.
- **H2 (User)**: Only lifecycle improvement in the detail page is sufficient to resolve duplicate calls.

## Evidence
- (none yet)

## Current Focus
### Hypothesis
H2 (User): Only lifecycle improvement in the detail page can fix the duplicate API calls.

### Next Action
Revert API deduplication changes and analyze component rendering in `SoftwareLicenseDetail`.
