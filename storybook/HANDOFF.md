# Handoff — status at end of session (2026-12-05)

## Done
- Storybook 11 workspace in `new-ui/storybook` (see README.md). Run: `npm run storybook` → http://localhost:6010
- 968 stories + 162 docs pages covering: all M* UI-library components, all 61 top-level Floto*
  components + skeletons, every data picker, CRUD container/drawer form, search, overlays,
  Foundations (colours, typography, spacing, elevation, iconography, theming), Patterns, Introduction.
- Infra: product Vite setup mirrored (.storybook/main.js), app bootstrap + Light/Dark + RTL + User-role
  toolbars (.storybook/preview.js), network mock (stories/_shared/mock-api.js + fixtures.js),
  icon-registration wait, smoke test with parallel workers (scripts/smoke-test.mjs).

## Update 2026-12-08 (later) — four tabs + rules
- Toolbar: DEV | DEV SUGGESTED | CODE | CODE SUGGESTED (`designMode` dev · dev-suggested · before · suggested;
  the old SUGGESTED is now CODE SUGGESTED, same value 'suggested').
- DEV SUGGESTED (5 components): the developers' library (same M* components, no new code) with one
  variant per use case: DEV today vs DEV suggested, a "Stop using" table, then the rules. Rendered by
  stories/_proposed/RulesView.js devSuggestedPage in place of our page (stories/_shared/dev-library.js mounts
  it with preview.js's configureApp).
- Rules at the bottom of both suggested tabs ("which variant for which use case" + numbered rules +
  Copy as Markdown / Download .md): data in stories/_proposed/rules.js (RULES[id].dev / .code). CODE SUGGESTED
  rules are each component file's last story `Rules` (rulesStory) and also end the Suggested Design System
  spec pages. Known library bug noted in the Alert rules: error banner icon and close are drawn in the
  banner's own red (also on the developers' site).

## Update 2026-12-08 — DEV | CODE | SUGGESTED toolbar
- The toolbar switch now has three tabs (global `designMode`): DEV ('dev'), CODE ('before', the old
  "Before"), SUGGESTED ('suggested'). Only the tabs a page has are shown.
- DEV = the developers' Storybook (https://motadata-ui-storybook.surge.sh), mirrored byte-for-byte into
  `dev-library/` (served at /dev-library/) for Alert, AutoComplete, Avatar, Badge, Button. Their page
  is shown in a frame in place of ours (stories/_shared/dev-library.js); our story → their story with
  the same id suffix, else their Docs page. Follows our Light/Dark toolbar (their own default is Dark).
- Add a component: a line in stories/_shared/dev-library-map.js, then `npm run sync-dev`
  (re-run it too when the developers update their site). The copy's iframe.html is patched so their
  preview does not send channel messages to ours.

## Update 2026-12-07
- Before | Suggested switch is now only offered on pages that change in Suggested mode (wrapped
  product components and "not defined" pages report themselves via markSwitchable() in
  stories/_proposed/switch/mode.js; .storybook/manager.js shows "No suggested changes on this page"
  elsewhere). Spec pages' "today" column always renders the untouched product component
  (helpers.js `today()` uses `W.__orig`). manager.js changes need a Storybook restart.
- Scroll to continue: on docs pages and the Introduction / Audit / Suggested sections, scrolling
  ~600px past the end opens the next sidebar page (bar "Keep scrolling: <next page>"). Preview side:
  stories/_shared/scroll-next.js (installed in preview.js); sidebar order + navigation: manager.js.
  Component playground stories don't move on.
- Story ids lost their category segment (components-data-display-avatar--x → components-avatar--x).
- Re-verify done: 97/137 earlier failures now pass. The 40 left are in failed-ids.txt
  (run: `node scripts/smoke-test.mjs http://localhost:6011 --workers=1 --ids=failed-ids.txt`).
  About half are product warnings, not story bugs (file-pdf icon, Upload `remove` prop deprecated,
  Menu `inlineCollapsed` under Sider, TreeSelect multiple+treeCheckable); the rest are play tests
  (text matchers, duplicate "Close" buttons, ticket.view route missing in the mock router).

## Pending — Storybook
1. Fix the 40 stories in failed-ids.txt (see Update above).
2. Known real issues to fix:
   - components-navigation-menu--select-item (onClick assertion)
   - components-data-entry-treeselect--search-and-select, --checkable (`multiple` + treeCheckable warning)
   - components-data-entry-checkbox--select-all, components-feedback-toast-notification--toast-is-announced
   - components-layout-layout--collapsed-sider / --toggle-sider (use Sider `collapsed`, not Menu `inlineCollapsed`)
3. Sidebar order: Introduction should come first (check storySort in preview.js vs MDX titles);
   hide the "Get started" onboarding widget.
4. Optional: `npm run build-storybook` for a shareable static site.

## Findings for the product / UI library (report to the team)
- Product uses unregistered icon `file-pdf` (renders nothing).
- MSelect passes deprecated `dropdownClassName` and binds @search without showSearch → ant warnings on every select.
- FontAwesome Pro npm token in motadata-itsm-frontend-vue3/.npmrc returns 401 (npm installs in the product fail).
- `@fortawesome/vue-fontawesome` is imported in product main.js but not installed in the product's node_modules.

## Pending — next task (requested by user)
Design-system change log + skill + management report:
- Change records (problem, decision, before/after, UX rationale, components affected, usage/adoption
  metrics, owner, date, status) — Keep-a-Changelog style CHANGELOG + per-change records.
- A project skill that, on every design-system change, adds/updates a record and regenerates the report.
- A management-ready report (adoption metrics scanned from the code, story coverage, changes by period).
- Seed from evidence: ANT_DESIGN_MIGRATION_GUIDE.md, TAILWIND_ANT_DESIGN_MIGRATION_ANALYSIS.md,
  LESS_TO_CSS_IN_JS_MIGRATION.md, docs/dashboard-redesign-plan.md, .planning/detail-page-v2, CLAUDE.md rules,
  and this Storybook. Ask the user for their own changes (e.g. button design-system consolidation) —
  there is no git history in either project.
