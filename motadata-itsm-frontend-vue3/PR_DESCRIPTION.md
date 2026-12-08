# Description of Changes: Refactoring Pinia Store Fetch Deduplication

## Objective
Optimize system performance and reduce redundant network overhead by simplifying how basic application configuration and module data are fetched and cached in Pinia stores, replacing a complex tracker utility with clean, inline cache validation.

## Key Changes
1. **Simplified Caching Logic:** 
   - Implemented a straightforward `data-exists` inline check inside the actions of every relevant Pinia store (`if (this.data.length && !force) return;`). 
   - This prevents redundant background requests when navigating between pages natively.
2. **Restored API Parameter Support (`opts` Refactor):** 
   - Updated the structure of all `fetch` actions across the stores to correctly destructure `opts` payloads into `{ force, ...params }`. 
   - `force` is isolated to bypass the local cache for hot-reloads (like socket events), while any remaining `params` are preserved and directly forwarded to backend API calls. 
3. **`skipidlecheck` and Background Safety:**
   - Ensured `socket-listener.vue` flawlessly relays both `force: true` and `skipidlecheck: true` to the store actions.
   - The backend effectively receives `skipidlecheck` dynamically in `params`, maintaining robust background worker and activity detection integrity.
4. **Code Cleanup & Spelling Fixes:** 
   - Rectified minor spelling typos (e.g., `fetchTenantPreference`) preventing certain socket listeners from working perfectly in Vue 3 vs Vue 2.
   - Removed duplicate Pinia action/state variables ensuring a much cleaner store definition.

## Stores Impacted
- **Global Config Stores:** `mspConfig`, `supportPortalConfig`, `organization`, `branding`, `priority`, `urgency`, `impact`, `location`, `department`, `source`, `technician`, `currency`, `softwareType`, `ssoConfig`, `preference`
- **Module-Keyed Stores:** `status`, `category`, `customRules`, `fieldMapping`, `form`, `page`

---

# QA Testing Guide: What to Test

## 1. Initial Load and Page Navigation (Caching Verification)
- **Test:** Open the application and navigate between different modules (e.g., Request, Problem, Asset) and forms.
- **Expected:** Open the browser's Network tab. Essential configurations (Priorities, Urgencies, Impact, Brands, Categories, Statuses) should only be requested from the server **once** per session. Navigating repeatedly between the same sections should load instantly from the Pinia cache without firing duplicate GET requests.

## 2. Real-time Updates via Socket Events (Cache Bypass)
- **Test:** Have the application open in Window A. In Window B (or as another user), modify a global configuration (e.g., rename a Priority, update an Urgency option, edit a Category name).
- **Expected:** In Window A, the socket event should trigger a targeted refresh of the store. The change should be reflected in the UI (dropdowns, grids) immediately without requiring a manual browser refresh.
- **Network Validation:** Verify in the Network tab that the socket-driven refresh API call specifically includes the `skipidlecheck: true` parameter in its payload or query string.

## 3. Module Specific Forms and Fields
- **Test:** Open various creation/edit forms (e.g., Create New Request, Create New Asset).
- **Expected:** All forms should load smoothly. Form fields, mandatory field indicators, hidden fields, and custom rules (such as conditionally required fields or dialogs) should evaluate flawlessly, proving that the `formStore` and `customRulesStore` successfully retained their payload parameters during fetch.

## 4. End-to-End Build and Console Errors
- **Test:** Monitor the browser Developer Console while navigating the application.
- **Expected:** No missing import errors, unresolved promise rejections, or store-related crash warnings should be visible during complex form manipulations or dashboard loads.
