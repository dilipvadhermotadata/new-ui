import { ref, computed, h } from 'vue'
import { allVariants } from '../../_shared/VariantSheet'
import { itemsFor } from '../../_shared/variant-items'
import { expect, userEvent, within, waitFor } from 'storybook/test'
import { waitForIcons } from '@sb/wait-for-icons'
import MIcon from '@ui/components/Icon/Icon.vue'

/**
 * `MIcon` renders every glyph in the product. With the default `type="fal"`
 * the name is first looked up in the **Lucide** registry (`src/assets/icons/lucide.js`)
 * and only falls back to Font Awesome Pro Light when Lucide has no match, so
 * legacy names such as `pencil`, `trash-alt` or `cog` render as Lucide glyphs.
 * `fas` / `far` / `fad` always render Font Awesome (filled stars, status dots).
 * Use it for every icon; do not inline SVGs or size icons with CSS — use `size`.
 */
const meta = {
  title: 'Components/Icon',
  loaders: [waitForIcons],
  component: MIcon,
  argTypes: {
    name: { control: 'text', description: 'Glyph name, e.g. `pencil`, `lucide-plus`, `circle-notch`' },
    type: {
      control: 'inline-radio',
      options: ['fal', 'far', 'fas', 'fad'],
      description: 'Font Awesome weight. Only `fal` (default) resolves through the Lucide registry.',
    },
    size: {
      control: 'select',
      options: ['xs', 'sm', 'small', 'md', 'lg', 'xl', '2x', '3x', '5x'],
      description: '`md` = 16px (1rem). `lg`/`xl`/`2x`… are multiples of the surrounding font size.',
    },
    rotate: { control: 'inline-radio', options: [undefined, '90', '180', '270'], description: 'Rotation in degrees' },
    flip: { control: 'inline-radio', options: [undefined, 'horizontal', 'vertical', 'both'] },
    spin: { control: 'boolean', description: 'Continuous rotation — **Font Awesome glyphs only** (Lucide ignores it)' },
    pulse: { control: 'boolean', description: '8-step rotation — Font Awesome only' },
    fixedWidth: { control: 'boolean', description: 'Equal-width box so icons align in lists — Font Awesome only' },
    border: { control: 'boolean', description: 'Font Awesome border — Font Awesome only' },
    transform: { control: 'text', description: 'Font Awesome power-transform, e.g. `shrink-2 right-4` — Font Awesome only' },
    strokeWidth: { control: { type: 'number', min: 1, max: 3, step: 0.25 }, description: 'Lucide stroke width (default 2)' },
  },
  args: {
    name: 'pencil',
    type: 'fal',
    size: 'xl',
    spin: false,
    pulse: false,
    fixedWidth: false,
    border: false,
    strokeWidth: 2,
  },
  render: (args) => ({
    components: { MIcon },
    setup: () => ({ args }),
    template: '<span class="text-primary"><MIcon v-bind="args" /></span>',
  }),
}
export default meta

export const Playground = {}

/** Icons most used across the product, grouped by purpose. All resolve to Lucide. */
const GALLERY = {
  Actions: ['pencil', 'trash-alt', 'copy', 'plus', 'plus-circle', 'times', 'times-circle', 'check', 'check-circle', 'sync', 'undo', 'redo', 'archive'],
  'Files & data': ['download', 'upload', 'file-export', 'file-import', 'file-archive', 'paperclip', 'print', 'filter', 'search', 'search-plus'],
  Navigation: ['chevron-down', 'chevron-right', 'chevron-left', 'chevron-up', 'external-link', 'ellipsis-v', 'ellipsis-h', 'arrow-right'],
  Status: ['info-circle', 'exclamation-triangle', 'exclamation-circle', 'history', 'clock', 'calendar', 'bell', 'bell-slash', 'eye'],
  'People & security': ['user', 'users', 'user-plus', 'lock', 'unlock-alt', 'key', 'cog', 'envelope', 'building'],
  'Lucide (lucide-*)': [
    'lucide-plus', 'lucide-search', 'lucide-square-pen', 'lucide-trash-2', 'lucide-x', 'lucide-clock', 'lucide-pin',
    'lucide-paperclip', 'lucide-more-vertical', 'lucide-ticket', 'lucide-sparkles', 'lucide-mail', 'lucide-user', 'lucide-tag',
  ],
}

/**
 * Searchable gallery of commonly used icon names. Type part of a name to filter;
 * the label under each glyph is the exact `name` to pass.
 */
export const Gallery = {
  render: () => ({
    components: { MIcon },
    setup() {
      const query = ref('')
      const groups = computed(() =>
        Object.entries(GALLERY)
          .map(([group, names]) => [group, names.filter((n) => n.includes(query.value.trim().toLowerCase()))])
          .filter(([, names]) => names.length),
      )
      return { query, groups }
    },
    template: `
      <div style="max-width:900px">
        <div style="width:320px" class="mb-3">
          <MInput v-model="query" placeholder="Search icons, e.g. trash" allow-clear aria-label="Search icons">
            <template #prefix><MIcon name="search" /></template>
          </MInput>
        </div>
        <div v-if="!groups.length" class="sb-label" data-testid="no-icons">No icon matches “{{ query }}”</div>
        <template v-for="[group, names] in groups" :key="group">
          <div class="sb-label">{{ group }}</div>
          <div style="display:grid;grid-template-columns:repeat(auto-fill,minmax(120px,1fr));gap:8px">
            <div v-for="n in names" :key="n" class="sb-frame" data-testid="icon-tile"
                 style="display:flex;flex-direction:column;align-items:center;gap:8px;padding:12px 4px">
              <MIcon :name="n" size="lg" />
              <code style="font-size:11px">{{ n }}</code>
            </div>
          </div>
        </template>
      </div>`,
  }),
}

/** Interaction test: typing in the search box narrows the gallery. */
export const GallerySearch = {
  ...Gallery,
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement)
    const all = canvas.getAllByTestId('icon-tile').length
    await userEvent.type(canvas.getByPlaceholderText(/search icons/i), 'trash')
    await waitFor(() => expect(canvas.getAllByTestId('icon-tile').length).toBeLessThan(all))
    await expect(canvas.getByText('trash-alt')).toBeInTheDocument()
    await expect(canvas.getByText('lucide-trash-2')).toBeInTheDocument()
  },
}

export const Sizes = {
  render: () => ({
    components: { MIcon },
    setup: () => ({ sizes: ['xs', 'sm', 'md', 'lg', 'xl', '2x', '3x'] }),
    template: `
      <div class="sb-row" style="align-items:flex-end;gap:24px">
        <div v-for="s in sizes" :key="s" class="sb-col" style="align-items:center;gap:6px">
          <MIcon name="bell" :size="s" />
          <code style="font-size:11px">{{ s }}</code>
        </div>
      </div>`,
  }),
}

/**
 * Lucide (default `fal`) vs Font Awesome weights. Filled glyphs such as the
 * favourite star need `type="fas"` — Lucide has no filled equivalent.
 */
export const LucideVsFontAwesome = {
  render: () => ({
    components: { MIcon },
    template: `
      <div class="sb-col">
        <div class="sb-label">fal → Lucide registry</div>
        <div class="sb-row" style="gap:20px">
          <MIcon name="cog" size="xl" /><MIcon name="trash-alt" size="xl" /><MIcon name="pencil" size="xl" /><MIcon name="lucide-ticket" size="xl" />
        </div>
        <div class="sb-label">fal → Font Awesome Light fallback (no Lucide match)</div>
        <div class="sb-row" style="gap:20px">
          <MIcon name="circle-notch" size="xl" /><MIcon name="headphones-alt" size="xl" /><MIcon name="project-diagram" size="xl" /><MIcon name="bullhorn" size="xl" />
        </div>
        <div class="sb-label">fas — Font Awesome Solid</div>
        <div class="sb-row" style="gap:20px">
          <MIcon type="fas" name="star" size="xl" style="color:var(--secondary-yellow, #f5a623)" />
          <MIcon type="fas" name="check-circle" size="xl" style="color:var(--secondary-green, #2bb673)" />
          <MIcon type="fas" name="times-circle" size="xl" style="color:var(--secondary-red, #e5484d)" />
          <MIcon type="fas" name="wrench" size="xl" />
        </div>
        <div class="sb-label">Lucide stroke width</div>
        <div class="sb-row" style="gap:20px">
          <MIcon name="lucide-search" size="2x" :stroke-width="1" />
          <MIcon name="lucide-search" size="2x" :stroke-width="1.5" />
          <MIcon name="lucide-search" size="2x" />
          <MIcon name="lucide-search" size="2x" :stroke-width="2.5" />
        </div>
      </div>`,
  }),
}

/** Rotate and flip work for both Lucide (via CSS transform) and Font Awesome. */
export const RotateAndFlip = {
  render: () => ({
    components: { MIcon },
    setup: () => ({ rotations: [undefined, '90', '180', '270'], flips: [undefined, 'horizontal', 'vertical', 'both'] }),
    template: `
      <div class="sb-col">
        <div class="sb-label">rotate</div>
        <div class="sb-row" style="gap:24px">
          <div v-for="r in rotations" :key="'r'+r" class="sb-col" style="align-items:center;gap:6px">
            <MIcon name="arrow-right" size="xl" :rotate="r" />
            <code style="font-size:11px">{{ r || 'none' }}</code>
          </div>
        </div>
        <div class="sb-label">flip</div>
        <div class="sb-row" style="gap:24px">
          <div v-for="f in flips" :key="'f'+f" class="sb-col" style="align-items:center;gap:6px">
            <MIcon name="external-link" size="xl" :flip="f" />
            <code style="font-size:11px">{{ f || 'none' }}</code>
          </div>
        </div>
      </div>`,
  }),
}

/**
 * Spinning indicators. `spin`/`pulse` are Font Awesome features, so use a
 * glyph Lucide does not shadow (e.g. `circle-notch`). `sync` resolves to Lucide
 * and will **not** spin.
 */
export const Spin = {
  render: () => ({
    components: { MIcon },
    template: `
      <div class="sb-row" style="gap:24px">
        <span class="sb-row" style="gap:8px"><MIcon name="circle-notch" size="xl" spin /> Loading tickets…</span>
        <span class="sb-row" style="gap:8px"><MIcon name="circle-notch" size="xl" pulse /> pulse</span>
        <span class="sb-row" style="gap:8px"><MIcon name="sync" size="xl" spin /> sync (Lucide, static)</span>
      </div>`,
  }),
}

/** Icons inherit `color` and sit on the text baseline next to labels. */
export const InlineWithText = {
  render: () => ({
    components: { MIcon },
    template: `
      <div class="sb-col" style="gap:8px">
        <span><MIcon name="exclamation-triangle" class="mr-1" style="color:var(--secondary-orange, #f58518)" /> SLA breaches in 2h for <b>INC-1042</b></span>
        <span class="text-primary"><MIcon name="user" class="mr-1" /> Assigned to Aarav Shah</span>
        <span style="color:var(--neutral-regular)"><MIcon name="clock" class="mr-1" /> Updated 5 minutes ago</span>
      </div>`,
  }),
}

// Sizes MIcon maps itself (sizeMap / emMap in Icon.vue). Anything else is passed
// straight to Font Awesome and, for Lucide glyphs, falls back to 1rem.
const ICON_SIZES = ['xs', 'small', 'sm', 'md', 'lg', 'xl', '2x', '3x', '5x', '7x', '10x']
const onPrimary = (el) => h('span', { class: 'text-primary' }, [el])

/** Every size, type and option, with how often the product uses each one (usage.json). */
export const AllVariants = allVariants({
  component: MIcon,
  name: 'MIcon',
  base: { name: 'pencil' },
  wrap: onPrimary,
  intro:
    'Grey chip = uses in the product code. Red = offered but never used. Amber = written in the product but not a size/prop MIcon maps (Lucide glyphs then fall back to 1rem).',
  sections: [
    { title: 'size (Lucide glyph: pencil)', prop: 'size', default: 'md', values: ICON_SIZES },
    {
      title: 'size (Font Awesome glyph: fas star)',
      hint: 'same sizes on a Font Awesome icon; counts are the same prop',
      items: ICON_SIZES.map((s) => ({ label: s, props: { name: 'star', type: 'fas', size: s } })),
    },
    {
      title: 'type (Font Awesome weight)',
      hint: 'only fal resolves through Lucide. far has no glyphs registered and fad only "circle", so they render blank for most names',
      prop: 'type',
      default: 'fal',
      values: ['fal', 'far', 'fas', 'fad'],
      props: { name: 'circle', size: 'xl' },
    },
    { prop: 'spin', default: 'false', values: [false, true], props: { name: 'circle-notch', type: 'fal', size: 'xl' } },
    { prop: 'fixedWidth', default: 'false', values: [false, true], props: { name: 'star', type: 'fas', size: 'xl' } },
    { prop: 'rotate', values: ['90', '180', '270'], props: { size: 'xl' } },
    { title: 'flip', items: itemsFor('MIcon', 'flip', ['horizontal', 'vertical', 'both'], { propsFor: (v) => ({ flip: v, size: 'xl' }) }) },
    { title: 'pulse', items: itemsFor('MIcon', 'pulse', [false, true], { default: 'false', propsFor: (v) => ({ pulse: v, name: 'spinner', type: 'fal', size: 'xl' }) }) },
    { title: 'border', items: itemsFor('MIcon', 'border', [false, true], { default: 'false', propsFor: (v) => ({ border: v, name: 'star', type: 'fas', size: 'xl' }) }) },
    { title: 'strokeWidth (Lucide)', prop: 'strokeWidth', default: '2', values: ['1', '1.5', '2', '2.5', '2.75', '3'], props: { size: 'xl' } },
    {
      title: 'variant',
      hint: 'not a prop of MIcon: falls through as an HTML attribute and does nothing',
      prop: 'variant',
      values: [],
      props: { size: 'xl' },
    },
  ],
})
