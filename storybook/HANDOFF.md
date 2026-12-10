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
- Scroll to continue (auto-open next/previous page at the bottom/top) was REMOVED on 2026-12-09
  at the user's request: it moved pages by accident. Pages now only change from the sidebar.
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

## Update 2026-12-09: DEV-R and DEV-R SUGGESTED tried and removed

- Two extra tabs were built (the developers' stories re-drawn in our theme, and a page from the product's own use cases)
  and then removed at the user's request: the developers' live website is the reference. Tabs stay
  DEV · DEV SUGGESTED · CODE · CODE SUGGESTED.
- Kept from that work: DEV SUGGESTED now uses the developers' published stylesheet (dev-library/assets/iframe-*.css)
  and switches our product styles off on that page (stories/_shared/dev-library.js devStyles), because the local
  product CSS differs from their site (button corners 4px vs 8px, colour-variant buttons, link colour).
- CODE SUGGESTED rules were trimmed to what the product uses (no lg button, no alert title/action,
  no avatar xs/lg/presence, no dot-only badge).
- Scroll-to-next/previous page was removed.
- DEV SUGGESTED has an "On this page" list on the right like Storybook's docs (RulesView.js `PageToc`, styles `.pt-*`
  in preview.css): Overview · Use cases · Stop using · Rules (the N rules · variant per use case · known issue).
  The rules section now starts with the numbered rules, then the variant table, then known issues (also in the Markdown).

## C components added (DEV · DEV SUGGESTED)
- Card, Checkbox, Collapse, Comment, ConfirmBtn mirrored from the developers' site (dev-library-map.js; `npm run sync-dev`).
- DEV SUGGESTED rules for them live in `stories/_proposed/rules-dev-c.js` (merged into RULES in rules.js).
- `code: true` in dev-library-map.js marks components that also have a CODE SUGGESTED page; the toolbar shows
  CODE SUGGESTED only for those (or for stories in the switchable list).
- Developers' Layout/Container and Foundation/Colors were not mirrored: no matching page of ours / not a component.

## Rules: own section at the end of both suggested tabs
- `rulesBlock(doc, kind)` (RulesView.js) wraps the rules in `.rl-standalone`: a separate box under the page box
  (green top line on DEV SUGGESTED, purple on CODE SUGGESTED).
- CODE SUGGESTED: the last story `Rules` (rulesStory) is shown on the docs page without the story frame,
  toolbar or "Show code" (preview.css `.sb-anchor[id$='--rules']`).
- CODE SUGGESTED rules for Card, Checkbox, Collapse (Accordion), Comment, ConfirmBtn: `stories/_proposed/rules-code-c.js`.

## "Where it is used in the product": Used as column
- `npm run screens` (scripts/route-map.mjs) now also records how each tag is written: static props, label, icon
  (`screens.json` → `variants[name]`, and a 4th field per screen entry = the variant indexes on that screen).
- LiveScreens.js shows, per screen, up to 3 previews of the real product component with those props (bound values
  left out), the tag as code and its use count; clicking a preview opens the screen in the product.

## Alert at live size
- Live build (172.20.21.18) alert CSS = local product CSS (same 25 rules, only property order differs), so CODE renders like live.
- Live alert: one-line banner, 35 px high, 12 px text / 19 px line, 16 px icon 16 px from the left, no title anywhere.
- DsAlert re-sized to the same box (35 px). No titled alert in the rules (no live screen uses one).
- Rules docs may have `liveSize` (RulesView draws "At live size"); NOT attached any more: before/after is review material, the tabs compare.
  Widths: list and dashboard = full content width; sign-in card = 390 px (auth-page-shell max-width 440 − padding).
- "Where it is used" rows: screen link on top, then the component as written there with its REAL text.
  `npm run screens` fetches the product's English strings (public endpoint, shared + each *-module; ~10k) from
  PRODUCT_URL (default http://localhost:3001) and keeps a copy in scripts/locale-en.json for when the product is off.
  Text that comes from data at runtime shows as an underlined italic placeholder (class ls-ph).
- Found while doing this: the success banners on the sign-in pages are never filled (dead code); the dashboard
  licence alert text is "License Will Expired At" (string has no place for the date).
- "Where it is used" is grouped by distinct usage, not by screen: one card per way the component is written
  (same props and text; class/style ignored), with "Shows when", the tag, and the screens that show it (6, then "+ N more").
- Cards are lean (designer view): message preview, where (full link) and how to make it appear. No v-if, tag or counts.
  Traced steps live in stories/_shared/screen-guides.js (key component|route|v-if; status shows/never, setup, steps,
  message, source file:line). Only add a guide after reading the code path end to end. Cards whose traced screens
  are all 'never' are listed once at the bottom as "Never shown in the product".
- Minimal layout: a global "Minimal layer" at the end of .storybook/preview.css removes nested boxes (canvas shadow/frame,
  page sheet card, CODE banner, "Where it is used" panel, table outlines, grey cells, notes). Rule: one surface at most per example.
- "On this page" lists only section headings (docs.toc.headingSelector 'h3', no "Stories" group); one 1px guide line,
  2px accent on the active item. The DEV SUGGESTED list (.pt-*) uses the same look.
- Canvas = the one surface: 1px hairline frame, 8px corners, no shadow, padding 28/32/48; "Show code" and "Copy code"
  sit inside its bottom-right corner (sbdocs-preview-actions pulled up with a negative margin). Everything inside is unboxed.
- Page order: stories → Rules → All variants. AllVariants is the LAST export in every *.stories.js (24 files moved,
  JSDoc comments kept with their own story). All variants is an appendix on a light grey band (no frame, no code buttons).
- "Which variant for which use case" on the page has 3 columns (Use case | Looks like | Do not use). The code
  ("Write this") stays only in the Copy/Download Markdown hand-off for developers.
- Rules show only on the suggested tabs: on CODE (data-design='before') the Rules section and its 'On this page' entry are hidden (CSS at the end of preview.css).
- Controls a suggested rule fixes (e.g. Alert showIcon: icon always on) are disabled on CODE SUGGESTED with the reason under the description. List them in stories/_proposed/switch/fixed-controls.js (FIXED).
- Alert stories use real product context: Types = the SSL "Apply Status" dialog (520 px) in its four states; Banner and
  Without Icon = real full-width messages. DsAlert: optional `icon` (default on; off only for bulk-error banners above a list,
  text then at a 16 px inset), close button in the tone colour with a tone tint on hover (no grey box). Finding: product MAlert
  banner without icon has 0 left padding.

## D components added (2026-12-10): DatePicker, Divider, Drawer, Dropdown + Empty States
- The developers' site has only four D components; Empty States (next in their list) was added as the fifth.
- Mirrored in dev-library-map.js (`npm run sync-dev`); keys DatePicker, Divider (ours: layout-divider), Drawer, Dropdown,
  EmptyState (ours: components-empty-states; key matches the EmptyState spec so its spec page also gets the rules).
- DEV SUGGESTED rules: stories/_proposed/rules-dev-d.js (FlotoDatePicker, MDivider, FlotoDrawer/FlotoDrawerForm, MDropdown,
  FlotoNoData/FlotoLoadError). CODE SUGGESTED rules: stories/_proposed/rules-code-d.js (DatePicker, Divider, Drawer, Menu, EmptyState).
- Each story file has `export const Rules = rulesStory(key)` just before AllVariants.
- Drawer previews use the Dialog spec `stage` (scale 0.34 on DEV SUGGESTED, 0.4 on CODE SUGGESTED, so they fit the columns).
- Product facts found: FlotoNoData ignores its message/description props (only the #message slot works) and size="sm" does nothing;
  FlotoLoadError draws a large red h1 unless size="small"; MDivider has no light-variant prop; 148 of 329 MDividers carry one of 39 margin classes.
- A new DEV component needs a Storybook restart: the toolbar (manager) reads dev-library-map.js only at startup.

## Component standard + phase 1 of the rebuild (2026-12-10)
- COMPONENT-STANDARD.md: layers (tokens → atoms → molecules → organisms, composed only from our own parts),
  page order (Carbon / Base Web / Spectrum), playground contract (every control tested on a loaded page).
- Playgrounds fixed: placement opens where it says (PLAYGROUND_STAGE in variant-helpers.js, args read live,
  read-once product components remounted with :key). A component page no longer borrows another spec's use cases.
- Phase 1 done: tokens.css (type roles on the product scale --text-*), DsText atom + Suggested page "Text";
  DsButton tone="inherit"; closes in Alert/Dialog/Drawer/Toast are DsButton; MIcon → DsIcon in Alert/Dialog/Drawer/Toast/EmptyState.
  Toast action is now DsButton link (product link blue instead of dark semibold).
- Next, one phase at a time: 2 = replace the ~100 hard-coded font sizes with tokens/DsText; 3 = composed confirm
  bubble (DsIcon + DsText + DsButton) for ConfirmBtn/FlotoDeleteBtn, check Card/Dialog/Drawer/EmptyState/Toast, real
  FormField/TextField in rules pages; 4 = playground cleanup (no-control for mount-only/technical props, FIXED reasons).
- Phase 2 done (2026-12-10): every font size in Ds*.vue, forms.css and switch/overlays.css is a --ds-text-* token
  (only the 28px icon in the xl avatar stays). Roles: micro 10 (tiny parts only), caption 11, small 12, body 13,
  base 14, title 15, heading 16 (dialog/drawer/empty titles = product h5), page 18 (= product detail title), display 22.
  Intended visible changes: control/menu text 12.8 → 13px, xs avatar initials 9 → 10px, page header title 20 → 18px.
  Found: `font: 600 13px/1.3 inherit` (Accordion, FilterBar, Tabs) was invalid CSS and never applied; replaced with
  what actually renders. Verified by measuring every .ds-* part on all 37 Suggested pages before/after.
- Floating panels (2026-12-10): DsSelect and DsDatePicker panels are teleported to <body> via
  _proposed/useFloating.js (fixed position, flip up, stay in viewport, follow scroll, one open at a time,
  outside click/Esc closes). DsSelect gained loadOptions (debounced, latest answer wins) and option.avatar.
  _proposed/sample-server.js = sample requesters with a server-like delay; the "Suggestions from the server"
  rows on AutoComplete (DEV SUGGESTED + CODE SUGGESTED) are live. Rules in COMPONENT-STANDARD.md §4–5.
