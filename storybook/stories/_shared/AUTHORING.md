# Writing stories — ServiceOps Storybook conventions

Every story renders the **real** component from the product or the UI library,
inside the same app setup as `src/main.js`. Nothing is re-implemented or copied.

## Where things live

| What | Import from |
| --- | --- |
| UI library (`M*`) | `@ui/components/<Folder>/<File>.vue` (e.g. `@ui/components/Button/Button.vue`) |
| Product base (`Floto*`) | `@components/_base-<name>.vue`, `@components/data-picker/_base-<name>.vue` … |
| UI services | `@ui/services/toast`, `@ui/services/notification`, `@ui/services/confirm` |
| Shared fixtures | `@sb/fixtures` (PRIORITIES, STATUSES, USERS …) |
| Story helpers | `storybook/test` → `fn, expect, userEvent, within, waitFor` |

All `M*` and `Floto*` components are registered globally, so templates can use
`<MIcon>`, `<MTooltip>`, `<FlotoDropdownPicker>` … without importing them. Still
set `component:` in `meta` to the one being documented (drives the props table).

## File + title layout

```
stories/components/<group>/<Name>.stories.js   title: 'Components/<Group>/<Name>'
stories/product/<group>/<Name>.stories.js      title: 'Product/<Group>/<Name>'
stories/foundations/*.mdx                      title: 'Foundations/<Page>'
stories/patterns/*.stories.js|mdx              title: 'Patterns/<Name>'
```

Groups for `Components/`: General, Layout, Navigation, Data Entry, Data Display, Feedback.

## What every component file must have (the industry-standard set)

1. **JSDoc on `meta`** — one or two sentences: what it is, when to use it, when
   *not* to (point to the alternative). This becomes the Docs page intro.
2. **`argTypes`** for every public prop: `control` type, `options` for enums,
   `description`, and `table: { category: 'Events' | 'Slots' }` for events/slots.
   Read the component's `defineProps` / `defineEmits` / slots — document what is
   actually there, with the real defaults.
3. **`Playground`** — args-driven story wired to every control.
4. **One story per meaningful variant** — variants, sizes, states (default,
   hover/focus where visible, disabled, loading, error/invalid, read-only, empty),
   with/without icons, long-content/overflow, and RTL-sensitive layout if relevant.
   Grid stories use `.sb-row` / `.sb-col` / `.sb-label` / `.sb-frame` helper classes.
5. **Behaviour stories with `play`** — at least one interaction test per
   interactive component (click, type, select, open/close, keyboard, validation),
   asserting the visible outcome and/or emitted events (`fn()` spies in `args`).
   Popups render in `document.body`: query them with `within(document.body)`.
6. **v-model** — use a local `ref` in `setup()` so the story is fully interactive.
   Follow the product's v-model rules (CLAUDE.md in the product):
   `MInput v-model`, `MSelect v-model:value`, `MTab v-model:activeKey`,
   `MCheckbox :checked + @change`, etc. Check the component source when unsure.

## Data: never call a real backend

API calls are answered by `stories/_shared/mock-api.js`. Common lookups
(priority, urgency, impact, status, department, location, technician/user,
groups) already return fixture data. For anything else add routes per story:

```js
parameters: {
  mockApi: [
    { method: 'post', url: /\/request\/search/, response: { objectList: ROWS, totalCount: 42 } },
    { url: /\/category\//, delay: 1500, response: { objectList: [] } },   // loading state
    { url: /\/category\//, status: 500, response: { userMessage: 'Server error' } }, // error state
  ],
}
```

Use **server-shaped** data (see `src/data/*.js` transforms in the product).
Put area-specific fixtures in `stories/_shared/fixtures/<area>.js` (new files
only — do not edit `fixtures.js` or `mock-api.js`).

`parameters.session` (`'technician' | 'admin' | 'requester' | 'signed-out'`)
overrides the signed-in user for one story.

## Quality bar

- Realistic ITSM content (ticket subjects, technicians, departments) — never lorem ipsum.
- Works in **Light and Dark** (toolbar) and **RTL** where layout matters.
- No console errors. Check with the smoke test:
  `node scripts/smoke-test.mjs --filter=<story-id-fragment> --shots`
  then open a few screenshots in `smoke-shots/` to confirm it *looks* right.
- Do not edit anything in `.storybook/`, the product, or the UI library. If a
  component cannot render without a global change, say so in your report.
