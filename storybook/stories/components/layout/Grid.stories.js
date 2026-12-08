import { h } from 'vue'
import { allVariants, usageOf } from '../../_shared/VariantSheet'
import { itemsFor } from '../../_shared/variant-items'
import MRow from '@ui/components/Grid/Row.vue'
import MCol from '@ui/components/Grid/Col.vue'

/**
 * `MRow` / `MCol` lay out forms and detail panels on a **12-column** grid.
 * Every column size (`size`, `offset`, `push`, `pull`, `xs`…`xxl`) is doubled
 * internally onto Ant's 24-column grid, so `size="6"` is half the row.
 * A column without `size` grows to fill the remaining space; `autoSize`
 * shrinks it to its content. Use it for form field layout; for simple inline
 * groups prefer flex utility classes (`flex`, `gap-2`).
 */
const meta = {
  title: 'Layout/Grid',
  component: MRow,
  subcomponents: { MCol },
  argTypes: {
    gutter: {
      control: 'object',
      description: 'Horizontal gap in px, a responsive object `{ xs, sm, md, lg }`, or `[h, v]`. Default `{ xs: 8, sm: 24, md: 12, lg: 12 }`.',
    },
    align: { control: 'inline-radio', options: [undefined, 'top', 'center', 'bottom'], description: 'Vertical alignment (`center` → Ant `middle`)' },
    justify: {
      control: 'select',
      options: [undefined, 'start', 'end', 'center', 'space-around', 'space-between', 'space-evenly'],
    },
    type: { control: false, description: 'Legacy, always `flex`' },
  },
  args: { gutter: 16 },
  render: (args) => ({
    components: { MRow, MCol },
    setup: () => ({ args }),
    template: `
      <MRow v-bind="args">
        <MCol :size="4"><div class="sb-cell">size 4</div></MCol>
        <MCol :size="4"><div class="sb-cell">size 4</div></MCol>
        <MCol :size="4"><div class="sb-cell">size 4</div></MCol>
      </MRow>`,
  }),
  decorators: [
    () => ({
      template: `
        <div>
          <component is="style">
            .sb-cell { background: var(--primary-alt, #e6f0ff); color: var(--primary, #1677ff); border-radius: 4px;
                       padding: 10px 8px; text-align: center; font-size: 12px; font-weight: 600; margin-bottom: 8px; }
            .sb-cell.alt { background: var(--neutral-lightest, #eef0f3); color: var(--page-text-color); }
          </component>
          <story />
        </div>`,
    }),
  ],
}
export default meta

export const Playground = {}

/** Sizes are out of 12. */
export const ColumnSizes = {
  render: () => ({
    components: { MRow, MCol },
    setup: () => ({ rows: [[12], [6, 6], [4, 4, 4], [3, 3, 3, 3], [8, 4], [2, 2, 2, 2, 2, 2]] }),
    template: `
      <div>
        <MRow v-for="(row, i) in rows" :key="i" :gutter="16">
          <MCol v-for="(s, j) in row" :key="j" :size="s"><div class="sb-cell" :class="{ alt: j % 2 }">{{ s }}</div></MCol>
        </MRow>
      </div>`,
  }),
}

export const Gutters = {
  render: () => ({
    components: { MRow, MCol },
    setup: () => ({ gutters: [0, 8, 16, 24, 32] }),
    template: `
      <div>
        <template v-for="g in gutters" :key="g">
          <div class="sb-label">gutter {{ g }}</div>
          <MRow :gutter="g">
            <MCol v-for="n in 4" :key="n" :size="3"><div class="sb-cell">3</div></MCol>
          </MRow>
        </template>
        <div class="sb-label">gutter [16, 16] — horizontal and vertical</div>
        <MRow :gutter="[16, 16]">
          <MCol v-for="n in 6" :key="n" :size="4"><div class="sb-cell" style="margin:0">4</div></MCol>
        </MRow>
      </div>`,
  }),
}

/**
 * Columns without `size` share the leftover space (flex-grow); `autoSize`
 * hugs its content — used for the action button next to a form field.
 */
export const AutoSize = {
  render: () => ({
    components: { MRow, MCol },
    template: `
      <div>
        <div class="sb-label">fixed + fill</div>
        <MRow :gutter="16">
          <MCol :size="3"><div class="sb-cell">size 3</div></MCol>
          <MCol><div class="sb-cell alt">no size — fills remaining space</div></MCol>
        </MRow>
        <div class="sb-label">fill + autoSize</div>
        <MRow :gutter="16" align="center">
          <MCol><MInput placeholder="Search requests by subject or ID" /></MCol>
          <MCol auto-size><MButton>Search</MButton></MCol>
        </MRow>
      </div>`,
  }),
}

export const OffsetPushPull = {
  render: () => ({
    components: { MRow, MCol },
    template: `
      <div>
        <div class="sb-label">offset</div>
        <MRow :gutter="16"><MCol :size="4" :offset="4"><div class="sb-cell">size 4, offset 4</div></MCol></MRow>
        <MRow :gutter="16"><MCol :size="3" :offset="9"><div class="sb-cell">size 3, offset 9</div></MCol></MRow>
        <div class="sb-label">push / pull (visual reorder)</div>
        <MRow :gutter="16">
          <MCol :size="9" :push="3"><div class="sb-cell">1st in DOM — size 9 push 3</div></MCol>
          <MCol :size="3" :pull="9"><div class="sb-cell alt">2nd in DOM — size 3 pull 9</div></MCol>
        </MRow>
      </div>`,
  }),
}

export const AlignAndJustify = {
  render: () => ({
    components: { MRow, MCol },
    setup: () => ({ justifies: ['start', 'center', 'end', 'space-between', 'space-around'] }),
    template: `
      <div>
        <template v-for="j in justifies" :key="j">
          <div class="sb-label">justify="{{ j }}"</div>
          <MRow :gutter="8" :justify="j" style="background:var(--neutral-lightest,#f5f5f5)">
            <MCol :size="2"><div class="sb-cell" style="margin:0">2</div></MCol>
            <MCol :size="2"><div class="sb-cell" style="margin:0">2</div></MCol>
            <MCol :size="2"><div class="sb-cell" style="margin:0">2</div></MCol>
          </MRow>
        </template>
        <div class="sb-label">align="center"</div>
        <MRow :gutter="8" align="center" style="background:var(--neutral-lightest,#f5f5f5)">
          <MCol :size="4"><div class="sb-cell" style="margin:0;height:80px">tall</div></MCol>
          <MCol :size="4"><div class="sb-cell" style="margin:0">short</div></MCol>
          <MCol :size="4"><div class="sb-cell" style="margin:0;height:40px">medium</div></MCol>
        </MRow>
      </div>`,
  }),
}

/** Breakpoint sizes (`xs` < 576, `sm` ≥ 576, `md` ≥ 768, `lg` ≥ 992, `xl` ≥ 1200). Resize the viewport to see columns reflow. */
export const Responsive = {
  render: () => ({
    components: { MRow, MCol },
    template: `
      <MRow :gutter="16">
        <MCol v-for="n in 4" :key="n" :xs="12" :sm="6" :md="4" :lg="3">
          <div class="sb-cell" :class="{ alt: n % 2 === 0 }">xs 12 · sm 6 · md 4 · lg 3</div>
        </MCol>
      </MRow>`,
  }),
}

/** Realistic use: a two-column request form, as in the product's create/edit forms. */
export const FormLayout = {
  render: () => ({
    components: { MRow, MCol },
    template: `
      <div style="max-width:880px">
        <MRow :gutter="16">
          <MCol :size="12">
            <label class="block mb-1">Subject</label>
            <MInput model-value="Unable to connect to VPN from home office" class="mb-3" />
          </MCol>
          <MCol :size="6">
            <label class="block mb-1">Requester</label>
            <MInput model-value="Priya Nair" class="mb-3" />
          </MCol>
          <MCol :size="6">
            <label class="block mb-1">Department</label>
            <MInput model-value="Finance" class="mb-3" />
          </MCol>
          <MCol :size="4">
            <label class="block mb-1">Priority</label>
            <MInput model-value="High" />
          </MCol>
          <MCol :size="4">
            <label class="block mb-1">Urgency</label>
            <MInput model-value="Medium" />
          </MCol>
          <MCol :size="4">
            <label class="block mb-1">Impact</label>
            <MInput model-value="On Department" />
          </MCol>
        </MRow>
      </div>`,
  }),
}

// ---- All variants -----------------------------------------------------------
const TWELVE = Array.from({ length: 12 }, (_, i) => i + 1)
const cell = (text, alt) => h('div', { class: ['sb-cell', alt && 'alt'] }, text)
/** One row in a fixed-width box, so every column size is comparable. */
const ColSample = (props) =>
  h('div', { style: `width:${props.w || 240}px;border:1px dashed var(--border-color);padding:4px 4px 0` }, [
    h(MRow, { gutter: 8 }, () => [h(MCol, props.col, () => cell(props.text)), props.filler !== false && h(MCol, null, () => cell('rest', true))]),
  ])
ColSample.props = ['col', 'text', 'w', 'filler']
const RowSample = (props) =>
  h('div', { style: 'width:240px;border:1px dashed var(--border-color);padding:4px' }, [
    h(MRow, { gutter: 8, ...props.row }, () => [
      h(MCol, { size: 3 }, () => h('div', { class: 'sb-cell', style: 'margin:0;padding:18px 8px' }, 'A')),
      h(MCol, { size: 3 }, () => h('div', { class: 'sb-cell alt', style: 'margin:0' }, 'B')),
    ]),
  ])
RowSample.props = ['row']

const colItems = (prop, values, w) =>
  itemsFor('MCol', prop, values, { propsFor: (v) => ({ col: { [prop]: Number(v) }, text: `${prop} ${v}`, w }) })
const rowItems = (prop, values, def) => itemsFor('MRow', prop, values, { default: def, propsFor: (v) => ({ row: { [prop]: isNaN(v) ? v : Number(v) } }) })

/** Every column size, breakpoint and row option, with how often the product uses each one (usage.json). */
export const AllVariants = allVariants({
  component: ColSample,
  name: 'MCol',
  intro:
    `MCol is used ${usageOf('MCol').uses.toLocaleString('en-US')} times and MRow ${usageOf('MRow').uses.toLocaleString('en-US')} times. Sizes are out of 12 (doubled onto Ant's 24 grid). Grey chip = uses in the product code. Red = offered but never used. Amber = written in the product but outside what MCol/MRow support.`,
  sections: [
    { title: 'MCol size', hint: '1–12; 21 and 24 overflow the 12-column grid', items: colItems('size', TWELVE) },
    {
      title: 'MCol autoSize',
      hint: 'shrinks the column to its content',
      items: itemsFor('MCol', 'autoSize', [true], { propsFor: () => ({ col: { autoSize: true }, text: 'autoSize' }) }),
    },
    ...['xs', 'sm', 'md', 'lg', 'xl', 'xxl'].map((bp) => ({
      title: `MCol ${bp} (breakpoint)`,
      hint: 'out of 12, like size',
      items: colItems(bp, TWELVE, 160),
    })),
    {
      title: 'MCol span',
      hint: 'not an MCol prop: passes straight to Ant on the 24-column grid, so span 12 = half, not full',
      items: itemsFor('MCol', 'span', [], { propsFor: (v) => ({ col: { span: Number(v) }, text: `span ${v}` }) }),
    },
    {
      title: 'MCol: other attributes written in the product',
      hint: 'not MCol props (xsm, gutter, align); they do nothing',
      items: [
        ...itemsFor('MCol', 'xsm', [], { propsFor: () => ({ col: {}, text: 'xsm' }) }).map((i) => ({ ...i, label: `xsm=${i.label}` })),
        ...itemsFor('MCol', 'gutter', [], { propsFor: () => ({ col: {}, text: 'gutter' }) }).map((i) => ({ ...i, label: `gutter=${i.label}` })),
        ...itemsFor('MCol', 'align', [], { propsFor: () => ({ col: {}, text: 'align' }) }).map((i) => ({ ...i, label: `align=${i.label}` })),
      ],
    },
    {
      title: 'MRow gutter (px)',
      hint: 'default is responsive { xs: 8, sm: 24, md: 12, lg: 12 }',
      component: RowSample,
      items: [
        { label: '(default)', props: { row: {} }, count: usageOf('MRow').props.gutter?.['(not set)'] || 0 },
        ...rowItems('gutter', [0, 5, 6, 8, 12, 16, 24, 32]),
      ],
    },
    { title: 'MRow justify', component: RowSample, items: rowItems('justify', ['start', 'end', 'center', 'space-around', 'space-between', 'space-evenly'], 'start') },
    { title: 'MRow align', hint: 'center is mapped to Ant "middle"', component: RowSample, items: rowItems('align', ['top', 'middle', 'center', 'bottom', 'stretch'], 'top') },
    {
      title: 'MRow type',
      hint: 'legacy prop, always flex: writing it does nothing',
      component: RowSample,
      items: rowItems('type', ['flex'], 'flex'),
    },
    { title: 'MRow size', hint: 'not an MRow prop', component: RowSample, items: rowItems('size', []) },
  ],
})
