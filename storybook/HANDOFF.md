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
- Phase 3 part 1 (2026-12-10): DsConfirm.vue = ConfirmBubble molecule (DsIcon + DsText + DsButton, useFloating
  with all 12 placements, one open at a time, Cancel focused, Esc/outside closes). Adapter switch/adapters/MConfirmBtn.js
  makes MConfirmBtn and FlotoDeleteBtn use it on CODE SUGGESTED (Playground controls all map). New spec page
  Suggested Design System/Overlays/ConfirmBubble; Button spec no longer replaces MConfirmBtn/FlotoDeleteBtn.
- Placeholder (2026-12-10): MPlaceholder is a loading skeleton; suggested name Skeleton. DsSkeleton got preset "chart"
  and `label`. Rules in _proposed/rules-placeholder.js (DEV SUGGESTED + CODE SUGGESTED, 6 real uses: 5 chart loads,
  1 load-more). dev-library-map entries may have dev: null → DEV SUGGESTED only, no DEV tab (manager.js `mirror`).
- Phase 3 done (2026-12-10): titles/bodies of Card, Dialog, Drawer, EmptyState, Toast, Popover, PageHeader are DsText
  (1px line-height alignments only). _proposed/samples.js (formField, details, text, emptyField) replaces the
  hand-made label+box fields and inline font sizes in rules-code-d.js and specs Dialog/Drawer/Popover/StackGrid/Divider;
  product "today" samples keep a plain list (plainDetails in specs/Drawer.js).
- DsButton font fix: `font: 500 var(--ds-fs) / 1 var(--font-family, inherit)` was invalid (whole line dropped, buttons
  inherited 12 or 13px). Now longhands: sm 12 / md 13 / lg 14, weight 400 (as the product's buttons).
- Button link variants: all 12 product link buttons = text only (5), icon before (5: plus, history, settings),
  icon after (2: chevron). Rows in Button DEV SUGGESTED + CODE SUGGESTED rules and a "link" section on the Button spec,
  each at rest and hover. Product MButton link uses Ant blue #1677ff (hover #69b1ff) + 15px padding (noted as library issue).
- Rules "Looks like" cells (preview.css): `.rl-row .uc-cell > *` stretched every sample to 100%; fixed-size items
  (button, avatar, badge, tag, switch, icon, spinner…) are now excluded and keep their own size (avatars were 417px wide).
  Scan of all 16 rules pages × 2 suggested tabs: 0 stretched fixed-size items.
- Avatar, from the live product (~45 uses): 20/24/25/small → sm 24; 30/32/35/medium → md 32; 70 → xl 64. size="large"
  (40) exists only in commented-out code. DEV SUGGESTED no longer recommends 40; CODE rows now: photo, system user,
  lists/tables/pickers, chat/cards/user menu, profile/user drawer. DsAvatar fallback icon now 60% of the avatar (was 36%).
- Link buttons are BLACK (user decision 2026-12-10): DsButton variant="link" uses var(--page-text-color), underline on
  hover; DEV SUGGESTED samples show MButton link in the text colour with no side padding (library change noted in the
  DEV rule). "Today" samples keep the product's Ant blue. Danger link stays red. Inline links in sentences (Link) unchanged.
- Link buttons: dotted underline at rest, solid on hover/focus (offset 3px, 1px); none when disabled.
- Link underline made clearer: rest = grey round dots (--neutral-light, 2px, offset 4px); hover/focus = solid 1.5px in the text colour.
- Alert link in the sentence ("Click here to view.") = molecule Alert + Button variant="link" (href → <a>). Inside
  .ds-alert__message the link button is inline, alert text size, semi-bold, text colour; dots use
  --ds-link-dot = currentColor 45% so they show on the tint. DEV SUGGESTED: MButton link with class sb-mlink
  (+ --in-text / --hover), defined in preview.css (inline styles could not do hover). Alert DEV/CODE rules updated.
- No opacity for lighter shades: alert link dots now the solid --neutral-light (was currentColor 45%). Still opacity-based: DsAlert background (12%) / border (25%) / close active, DsButton tertiary hover (16%) — candidates for solid tokens.
- NO OPACITY COLOURS (hard rule): solid token layer in tokens.css (--ds-*-tint/-border, --ds-brand-hover, --ds-text-disabled,
  --ds-text-placeholder, --ds-disabled-bg/-border, --ds-control-border(-hover), --ds-row-hover, --ds-tooltip-bg,
  --ds-shadow-color/-sm/-lg). Replaced in Alert, Badge, Button, Link, Menu, Tabs, Accordion, Slider, Steps, Switch,
  DataTable, AppShell, FileUpload, RichTextEditor, Confirm, Popover, Toast, Dialog, Drawer, forms.css, overlays.css,
  MTag adapter, RulesView swatches. Scan: 38 Suggested pages × light/dark → 0 see-through colours. Exception: modal backdrop.
  Pre-existing: Badge tone backgrounds use light-only --<tone>-50 (bright in dark theme).

## Avatar v2, AvatarGroup, checkbox tick, ticket card (2026-12-10)
- DsAvatar follows the reference library (nextgen-design-system Avatar) in our SQUARE shape: one letter, colour from
  the name (slate/blue/green/amber/rose/purple, full solid fills, white text), photo → letter → icon, `icon` for things (team, bot…),
  sizes xs20 sm24 md32 lg40 xl64 (corners 4/4/4/6/8), status online|offline ringed dot, `editable` pencil button (select(file)).
  Icon names must exist in the product's lucide map (assets/icons/lucide.js): users, shield, bot, building-2, pencil (no camera).
  `defineProps` validators cannot reference local consts (compile error) — inline arrays.
- DsAvatarGroup (new): max 4 shown + slate "+N" chip button opening a floating list (photo, name, role); tooltips; all sizes.
- Photos: real portraits stored locally in _proposed/assets/people/*.jpg (randomuser.me placeholders); names from the
  product's sample data. `PEOPLE` in samples.js.
- dev-library.js: scoped product styles stay on in DEV SUGGESTED (fixes the missing FlotoUserAvatar chat-status dot).
- DsCheckbox: drawn SVG tick/dash, 2.25px round stroke (was the thin icon-font glyph).
- Card TicketCard story: assignees from PEOPLE (photo or letter).

## One font: Inter everywhere (2026-12-10)
- Storybook UI (side menu, toolbar): manager.js theme `create({ fontBase: Inter })` + .storybook/manager-head.html
  @font-face from /fonts/inter (new staticDir in main.js → product src/assets/fonts/inter). Needs a restart after changes.
- Docs pages: preview.js `parameters.docs.theme` (fontBase Inter) + preview.css rule on .sbdocs/argstable/toc using
  var(--app-font-family, 'Inter'). Sample captions (.vs-label, .uc-variant-caption, .ls-size, .ov-tag, .sg-replaces) now inherit Inter.
- Code stays monospace (pre, code, .rl-code, .sg-old, .rl-hex).
- Scroll jerk fix: Storybook's "On this page" active link changed weight (600↔500) + letter-spacing, so titles re-wrapped
  on every scroll (worse with Inter). preview.css: one weight 500, no letter-spacing, colour-only active. Paragraph
  wrapping (overflow-wrap, min-width:0) on docs/rules text. MAvatar adapter: hand-set border → ring class (.ds-avatar--ring),
  hand-set colours dropped. Avatar LongText story removed.
- Orphan words in rules/docs ("border." alone on a line): text-wrap: pretty (balance for headings) in preview.css; RulesView ties " · " to the word before (no line starts with ·).
- Docs 'shaking' (user video, Windows 150% scaling): .docs-story (overflow:auto) flipped a vertical scrollbar on/off from sub-pixel overflow → text re-wrapped in a loop. preview.css: .sbdocs .docs-story { overflow-y: hidden } (boxes grow with content). Verified stable at deviceScaleFactor 1.5.
- Badge descenders clipped (g/p/y in "Pending", "In progress"): .ds-badge__label had overflow:hidden (ellipsis) with the parent's line-height:1 → set line-height 1.4 on the label. Clip scan over 86 pages: only intentional screen-reader text.

## Paused 2026-12-11: import of the remaining components (resume in the night session)
- 31 of our pages still have no DEV mirror. Batch A (do first): Affix (layout-affix → Navigation/Affix), FloatButton (General/FloatButton),
  Grid (layout-grid → Layout/Grid), Layout (layout-layout → Layout/Layout), Icon (components-icon → General/Icon).
  Then B: Form, Input, Input Group, Input Number, Input Search (all three share Data Entry/Input) · C: List, Menu, Pagination, Steps, Tabs ·
  D: Modal, Confirm Dialog (App components/Overlays/FlotoConfirmModal), Popover, Tooltip, Toast (Feedback/Services) ·
  E: Progress, Radio, Rate, Select, Slider, Switch · F: Tag, TimePicker (App components/Forms/FlotoTimePicker), Timeline, TreeSelect, Upload.
- State: dev-library-map.js unchanged (entries removed again); dev-library/ unchanged. Ready: stories/_proposed/rules-dev-rest-a.js
  (empty DEV_REST_A, already merged in rules.js) for batch A's DEV SUGGESTED rules.
- To resume: add the batch lines to dev-library-map.js (code: false), `npm run sync-dev`, fill rules-dev-rest-a.js, restart Storybook.
- 2026-12-11 DEV SUGGESTED review of the first 5 (Alert, AutoComplete, Avatar, Badge, Button):
  Badge anchor = header bell (MIcon bell) instead of grey squares; rule 1 capitalised · Avatar initials RS (Ravi Shah) instead of KP ·
  Button "Submit a form" shows Save + Saving; known issue: danger has no effect on variant="primary" (Delete looks like Save) ·
  AutoComplete known issue: default size draws its border 11px inside (looks 22px narrower) · Alert/AutoComplete Stop-using counts moved
  from the text (×31 …) into the count column · RulesView Stop-using "Use instead" no longer red code: plain advice as text, code in a
  neutral chip (codeOrText, .ov-use). lucide-history/-settings/-chevron-down ARE registered (lucide.js ~l.440); console warnings are load timing.
- 2026-12-11 Batch A done: Affix, FloatButton, Grid, Layout, Icon mirrored (dev-library-map.js, sync-dev) + DEV SUGGESTED in
  rules-dev-rest-a.js. Use-case count in the header now counts every row (was only rows with a "today"). FloatButton: the open
  group (labels cut by the library) shown under DEV TODAY only. Icon "plain name, not lucide-" rule verified: 198 of 220 static
  lucide- uses map to the same glyph; the others keep their lucide- name. Next: batch B (Form, Input, Input Group/Number/Search).
- 2026-12-11 Comment thread (CODE SUGGESTED, MComment adapter + DsTimeline.vue styles): replies hang off the parent with a
  thread line down the avatar column and a curved arrow (SVG mask, solid --neutral-light) into each reply's avatar; the line
  ends at the last reply (page-colour cover). RTL mirrored. Reply/Edit actions are black link buttons (dotted, solid on hover).
  Ticket thread story uses PEOPLE photos for Priya/Rahul. Collapse: header-only hover kept (+ .12s fade); Disabled Panel story
  lost the unused collapsible="icon" row (0 product uses).
  Thread v2: line --border-color-hover 1.5px, solid arrowhead stopping 4px before the avatar, no line when there are no replies (empty v-for), no stub below the last curve.
  Thread v3 (2026-12-11, user's Gmail-style reference): replies start with a quiet '↩ Name' line (lucide-reply + parent's name, sr 'Reply to'), avatar aligned with the author name, no lines. Revert to lines: THREAD = 'lines' in switch/adapters/MComment.js.
  Thread v4 (2026-12-11): replies flattened to one level (any depth), each with '↩ Name'; >3 replies fold to the last 2 behind 'Show N earlier replies'. New story Comment/LongThread (10 messages; CODE shows today's staircase). Constants FOLD_AFTER / KEEP_LAST in switch/adapters/MComment.js.
  EmailThread (2026-12-11, user's screenshot of conversation v2): _proposed/DsEmailThread.vue + story Comment/EmailThread. Flat list, date dividers, 'N activities' pill (AvatarGroup), Note/Internal badges, recipients line + tooltip, ••• quoted text, attachments, hover Reply/Forward opening a composer under that email; sent reply shows 'In reply to <name> · <time>'. Solid tokens only (product's rgba bubbles replaced by --detail-surface / --secondary-orange-lighter).
- 2026-12-11 Long Thread switched OFF (user: the product conversation has no long reply chains): story renamed
  "Long Thread (not in the design system)", wrapped in .sb-not-in-ds (preview.css): dashed "Not part of the design system"
  note + greyed body (grayscale filter, no opacity), inert + aria-hidden. Pattern for any future "not in the DS" story.
  Comment CODE SUGGESTED rules rewritten (rules-code-c.js): 12 rules + 3 use cases (message, reply with "↩ Name", EmailThread).
- 2026-12-11 Checked in the product code: no screen nests MComment (ticket conversation = flat v2 list,
  components/conversation/v2/conversation-container-v2.vue; MComment only for single messages: asset-history conversation
  drawer, reply box, email notification). So Ticket Conversation Thread is also switched off (notInDs helper in
  Comment.stories.js), Post Reply now adds the reply as the next message (not inside), All variants lost "nested reply",
  default slot documented as not used. Story order: Playground, Minimal, Initials Avatar, Email Thread, Post Reply,
  then the two disabled threads, Rules, All variants. Comment rules: one message per comment, no nesting.

### Avatar: two letters everywhere (2026-12-11)
- DsAvatar shows two letters at every size: first + last name ("Priya Shah" → PS); a one-word name gives its first two letters ("Priya" → PR); `initials` is capped at two.
- The MAvatar adapter passes the product's slot initials ("PS") straight through, so CODE SUGGESTED docs show PS / RM / AD … instead of P / R / A.
- New props: `role` (requester = orange, technician = blue) and `empty` (dashed square, "Unassigned").
- Spec, api rows and rules text changed from "one letter" to "two letters". Checked: Avatar docs (81 avatars) and Avatar spec (64): 0 single letters, no errors.
- People in drop-down lists show avatar + name only, one line (the product's style). The AvatarGroup "+N" list no longer shows the role/team line; DsSelect hides `description` on avatar (people) options; the Select spec's technician samples lost their descriptions. Checked: 5 rows, all 40px, no errors.
- Button `variant="dashed"`: CODE SUGGESTED now keeps the dashed border (secondary colours + `ds-btn--dashed`, border-style dashed) instead of a solid edge. Checked on Button › Variants in both CODE and CODE SUGGESTED: Dashed = dashed, Default/Outline = solid, no errors.
- Confirm dialog (CODE SUGGESTED, `switch/overlays.css`): on open both buttons look normal (the autofocused OK no longer turns grey with an alpha border; the focus ring shows only for keyboard users). Danger OK is a light red button: solid 6% red tint, `--ds-danger-border`, text `--secondary-red-dark` (4.6:1); hover = `--ds-danger-tint` + dark red border. CODE tab unchanged.
- Confirm dialog in CODE SUGGESTED is now our molecule, not a CSS paint-over: `_proposed/dsConfirm.js` (same options + Promise as `confirm()`), rendered in the page's Vue app context, built from DsDialog `variant="confirm"` (new: icon + title + message column, no lines, no close button, role=alertdialog) + DsIcon (type: circle-alert warning · info · circle-check · circle-x) + DsText + DsButton (Cancel secondary; OK danger = secondary+danger, now a light red button DS-wide; primary; default). The earlier overlays.css override was removed. All 8 Confirm Dialog stories pass (tests accept dialog or alertdialog); CODE tab unchanged.
- 2026-12-11 Confirm Dialog added to all four tabs (the only one of Confirm Dialog · ConfirmBtn · DatePicker · Drawer · Dropdown still pending; the other four were already complete):
  DEV map entry ConfirmDialog → App components/Overlays/FlotoConfirmModal (confirm() is never called in the product) + `npm run sync-dev`;
  DEV SUGGESTED rules in rules-dev-c.js (FlotoConfirmModal: 160 uses / 157 files; icon 2x by meaning; default Yes/No; processing);
  CODE SUGGESTED rules in rules-code-c.js (Dialog variant="confirm" + Icon + Text + Button; light red destructive button);
  Rules story on the Confirm Dialog page; Dialog spec confirm rows use variant="confirm" (+ api rows variant, icon · iconTone).
- DatePicker black disc (DEV SUGGESTED page): it is the show-time clock. The developers' published CSS (`.mx-datepicker svg { fill: currentColor }`, loaded on DEV SUGGESTED pages) floods Lucide's outline clock solid; the product's fix in design/input.less loses to it. Fixed only in the DEV SUGGESTED column (preview.css, scoped to .uc-suggested/.ls-suggested); DEV TODAY keeps the published look. Added as a known library issue in rules-dev-d.js (DatePicker.issues).
- DatePicker panel restyled (CODE SUGGESTED, DsDatePicker.vue; user reference 2026-12-11): 36px rounded-square days (8px corners); chosen day = ink square with white number (--ds-selected); range = light ink band (--ds-selected-tint, new token: primary 7% on the page colour) with rounded ends at the start/end and at each row edge, plus a live preview band while the second day is hovered; hover = lighter ink circle (--ds-selected-hover, primary 12%); title left, both arrows right; other-month days muted; today underlined. Footer actions are black dotted link buttons; panel padding 12px and the calendar/time two-column grid restored (the shared .ds-menu surface overrode them). Checked: date, datetime, range (static + live hover), no errors.
- DatePicker range quick ranges (user 2026-12-11): a list on the RIGHT of the calendar (tertiary Buttons, thin lines between groups): Last 15 / 30 minutes, Last 1 / 6 / 12 / 24 hours · Today, Yesterday, Last 7 / 30 / 90 days · This / Last week, This / Last month, This quarter. The chosen one is pressed (ink), its NAME shows in the field (string values round-trip by name), picking days by hand clears it; the list scrolls inside the calendar height and the chosen item scrolls into view on open. No summary line, no footer in range mode. Calendar shows only the needed weeks; today = dot; arrow keys / Home / End move between days. Checked live: Last 15 minutes and This quarter fill the field by name; no errors.
- Date panel hover colours unified: quick-range list hover now uses --ds-selected-hover (ink 12% ≈ #e1e2e4), the same as day hover and the month arrows; it was the tertiary Button's blue-grey --neutral-lightest (#ecf1f9). Range band = --ds-selected-tint (ink 7%). Checked: list hover = day hover (computed).
- STATE COLOURS unified (user 2026-12-11, COMPONENT-STANDARD §8): --ds-state-hover (ink 6%) for every hover, --ds-state-selected (ink 10%) for light selected, --ds-selected (ink) for strong selected. 35 rules switched across Accordion, DataTable, FileUpload, FilterBar, Menu, PageHeader, Pagination, SearchField, Segmented, Tabs, Timeline, AppShell, EmailThread, Button (secondary + tertiary), DatePicker, forms.css (menus, chips, clear), overlays.css (modal/drawer close). Old --ds-selected-hover/-tint and --ds-row-hover now alias the state tokens. Range-band day hover = 1px ink outline. Checked: hover colour equal in DataTable, Menu, Tabs, Accordion, Button ×2, DatePicker; audit left 0 (checkbox fill is not a state bg).
