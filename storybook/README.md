# ServiceOps Storybook

Live, interactive documentation for the whole ServiceOps front end:

| Section | What's in it |
| --- | --- |
| **Introduction** | Welcome, getting started, contributing guide |
| **Foundations** | Colours, typography, spacing, elevation, iconography, theming — read live from the product's design tokens |
| **Components** | The `M*` UI library (`motadata-ui-vue3`): every component, every variant, every state |
| **Product** | The `Floto*` product components (`motadata-itsm-frontend-vue3/src/components`): page headers, CRUD lists, pickers, drawers, skeletons … |
| **Patterns** | Full screens composed from the above: form page, detail page, empty/loading/error states, feedback |

Every story renders the **real** component source inside the same app setup as
the product's `src/main.js` (Pinia, router, i18n, icons, LESS + Tailwind tokens).
Nothing is copied, so the Storybook always matches the shipped UI.

## Run it

```bash
cd "new-ui/storybook"
npm install            # first time only
npm run storybook      # → http://localhost:6010
```

Static site to host or share (e.g. on an internal web server / Azure Static Web Apps):

```bash
npm run build-storybook        # → storybook-static/
npm run preview-static         # serve it locally on :6007
```

Requires the two sibling folders with their `node_modules` installed:

```
new-ui/
├─ motadata-ui-vue3/             (M* library — aliased as @ui)
├─ motadata-itsm-frontend-vue3/  (product — aliased as @, @components, @state …)
└─ storybook/                    (this workspace)
```

`vue`, `ant-design-vue`, `pinia`, `vue-router`, `vue-i18n`, `axios`, `portal-vue`
and `vue-color` are npm `file:` links to the product's copies, so all three
folders share one runtime.

## Toolbar

- **Theme** — Light / Dark (the product's `body[data-theme="dark-theme"]`)
- **Direction** — LTR / RTL
- **User** — Technician / Admin / Requester (support portal) / Signed out
- **Viewport**, **Measure**, **Outline**, **Accessibility** panel (axe checks per story)

## Data

No backend is needed. `stories/_shared/mock-api.js` answers every product API
call; common lookups come from `stories/_shared/fixtures.js`, and each story can
declare its own responses, delays (loading) and errors with `parameters.mockApi`.

## Quality checks

```bash
node scripts/smoke-test.mjs                 # render every story, run every play() test
node scripts/smoke-test.mjs --filter=pickers --shots   # subset + screenshots in smoke-shots/
node scripts/shot.mjs "iframe.html?id=<story-id>&globals=theme:Dark" out.png
node scripts/debug-story.mjs <story-id>     # console, failed requests, rendered HTML
bash scripts/restart.sh                     # restart the dev server (Git Bash)
```

Writing new stories: see [`stories/_shared/AUTHORING.md`](stories/_shared/AUTHORING.md).
