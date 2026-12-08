import FlotoAdminShellSkeleton from '@components/_base-admin-shell-skeleton.vue'
import FlotoAiSkeleton from '@components/_base-ai-skeleton.vue'
import FlotoAuditSkeleton from '@components/_base-audit-skeleton.vue'
import FlotoCardSkeleton from '@components/_base-card-skeleton.vue'
import FlotoChartSkeleton from '@components/_base-chart-skeleton.vue'
import FlotoDefaultSkeleton from '@components/_base-default-skeleton.vue'
import FlotoDetailSkeleton from '@components/_base-detail-skeleton.vue'
import FlotoDetailV2Skeleton from '@components/_base-detail-v2-skeleton.vue'
import FlotoFormSkeleton from '@components/_base-form-skeleton.vue'
import FlotoGraphSkeleton from '@components/_base-graph-skeleton.vue'
import FlotoKpiSkeleton from '@components/_base-kpi-skeleton.vue'
import FlotoListSkeleton from '@components/_base-list-skeleton.vue'
import FlotoOverviewSkeleton from '@components/_base-overview-skeleton.vue'
import FlotoProfileFormSkeleton from '@components/_base-profile-form-skeleton.vue'
import FlotoTableSkeleton from '@components/_base-table-skeleton.vue'
import FlotoWorkflowSkeleton from '@components/_base-workflow-skeleton.vue'
import { autoVariants, box, usesOf } from '../../_shared/AutoVariants'
import { allVariants, usageOf } from '../../_shared/VariantSheet'

/**
 * Shimmer placeholders shown while a page or panel loads. Each one mirrors the
 * layout of the real content it stands in for, so nothing jumps when data lands.
 *
 * Do not render these directly in feature code: pass `skeleton="<name>"` to
 * `FlotoContentLoader` (see *Product/Feedback/Content Loader*), which picks the
 * right one and hides it once loading ends. For inline spinners use `MSpin`.
 */
const meta = {
  title: 'App Components/Feedback & Loading/Skeletons',
  component: FlotoDefaultSkeleton,
  parameters: { layout: 'padded' },
}
export default meta

/** Frame so every skeleton has a realistic box to fill. */
const frame = (component, props = {}, height = 'auto') => ({
  args: props,
  render: (args) => ({
    components: { Skel: component },
    setup: () => ({ args, height }),
    template: `<div class="sb-frame" :style="{ height, display: 'flex', flexDirection: 'column' }"><Skel v-bind="args" /></div>`,
  }),
})

/** Fallback used by `FlotoContentLoader` when no `skeleton` name is given. Prop: `rows` (4). */
export const Default = {
  ...frame(FlotoDefaultSkeleton, { rows: 4 }),
  argTypes: { rows: { control: { type: 'number', min: 1, max: 12 } } },
}

/** Content pane of the Admin hub (title, description, grid of 9 tiles). No props. */
export const AdminShell = { name: 'Admin shell', ...frame(FlotoAdminShellSkeleton, {}, '520px') }

/** AI assistant answer placeholder. Prop: `bars` (2). */
export const Ai = {
  name: 'AI',
  ...frame(FlotoAiSkeleton, { bars: 2 }),
  argTypes: { bars: { control: { type: 'number', min: 1, max: 8 } } },
}

/** Audit trail / activity timeline. Prop: `rows` (5). */
export const Audit = {
  ...frame(FlotoAuditSkeleton, { rows: 5 }),
  argTypes: { rows: { control: { type: 'number', min: 1, max: 12 } } },
}

/** Card grid (asset/endpoint cards). Props: `cardCount` (9), `colSize` (4 of 12). */
export const Card = {
  ...frame(FlotoCardSkeleton, { cardCount: 6, colSize: 4 }),
  argTypes: {
    cardCount: { control: { type: 'number', min: 1, max: 12 } },
    colSize: { control: 'select', options: [3, 4, 6, 12] },
  },
}

/** Stacked full-width cards — what `skeleton="card-list"` renders. */
export const CardList = { name: 'Card (stacked list)', ...frame(FlotoCardSkeleton, { cardCount: 4, colSize: 12 }) }

/** Dashboard chart widget. Prop: `bars` (6). */
export const Chart = {
  ...frame(FlotoChartSkeleton, { bars: 6 }, '320px'),
  argTypes: { bars: { control: { type: 'number', min: 2, max: 16 } } },
}

/** Classic ticket detail page (header, tabs, fields, right sidebar). */
export const Detail = {
  ...frame(FlotoDetailSkeleton, { tabs: 7, fieldCount: 6, sidebarFields: 11, showSidebar: true, tabContentItems: 4 }),
  argTypes: {
    tabs: { control: { type: 'number', min: 0, max: 10 } },
    fieldCount: { control: { type: 'number', min: 0, max: 12 } },
    sidebarFields: { control: { type: 'number', min: 0, max: 20 } },
    tabContentItems: { control: { type: 'number', min: 0, max: 10 } },
  },
}

/** Redesigned detail page. `body` is `'cards'` (overview tabs) or `'conversation'` (tickets). */
export const DetailV2 = {
  name: 'Detail v2',
  ...frame(FlotoDetailV2Skeleton, {
    tabs: 7,
    headerActions: 3,
    navigation: true,
    statusButton: true,
    metaEntries: 6,
    description: true,
    body: 'conversation',
    tabContentItems: 3,
    sidebarCards: 3,
    sidebarFields: 8,
    railIcons: 4,
    showSidebar: true,
  }),
  argTypes: { body: { control: 'inline-radio', options: ['cards', 'conversation'] } },
}

/** Create/edit form. Props: `showLinkFields`, `showRightPanel`. */
export const Form = { ...frame(FlotoFormSkeleton, { showLinkFields: true, showRightPanel: true }) }

/** Relationship graph. `variant`: `'tree'` (superseded chain) or `'radial'` (CMDB relations). */
export const Graph = {
  ...frame(FlotoGraphSkeleton, { variant: 'tree', sideCount: 3 }, '420px'),
  argTypes: {
    variant: { control: 'inline-radio', options: ['tree', 'radial'] },
    sideCount: { control: { type: 'number', min: 1, max: 6 } },
  },
}
export const GraphRadial = { name: 'Graph (radial)', ...frame(FlotoGraphSkeleton, { variant: 'radial' }, '420px') }

/** KPI tile row on dashboards. No props. */
export const Kpi = { name: 'KPI', ...frame(FlotoKpiSkeleton) }

/** Simple list rows. Prop: `rows` (4). */
export const List = {
  ...frame(FlotoListSkeleton, { rows: 4 }),
  argTypes: { rows: { control: { type: 'number', min: 1, max: 12 } } },
}

/** Overview tab: sections of `stat` / `card` / `text` / `fields` / `preview` / `deployment` tiles. */
export const Overview = {
  ...frame(FlotoOverviewSkeleton, {
    sections: [
      { kind: 'stat', count: 4 },
      { kind: 'card', count: 3 },
      { kind: 'text', count: 1 },
      { kind: 'fields', count: 1 },
    ],
  }),
}

/** My Profile form. Props: `fullWidthCount` (2), `twoColRows` (4), `bottomRows` (2). */
export const ProfileForm = { name: 'Profile form', ...frame(FlotoProfileFormSkeleton, { fullWidthCount: 2, twoColRows: 4, bottomRows: 2 }) }

/** List-page table. `rows: 0` measures the container and fills it. */
export const Table = {
  ...frame(FlotoTableSkeleton, { rows: 0, columns: 6, rowHeight: 42 }, '420px'),
  argTypes: {
    rows: { control: { type: 'number', min: 0, max: 20 }, description: '0 = fill the available height' },
    columns: { control: { type: 'number', min: 1, max: 12 } },
  },
}

/** Workflow / automation canvas. No props. */
export const Workflow = { ...frame(FlotoWorkflowSkeleton, {}, '480px') }

/** Every skeleton side by side, labelled with the `skeleton` name used by `FlotoContentLoader`. */
export const AllSkeletons = {
  name: 'All skeletons',
  render: () => ({
    components: {
      FlotoAdminShellSkeleton,
      FlotoAiSkeleton,
      FlotoAuditSkeleton,
      FlotoCardSkeleton,
      FlotoChartSkeleton,
      FlotoDefaultSkeleton,
      FlotoDetailSkeleton,
      FlotoDetailV2Skeleton,
      FlotoFormSkeleton,
      FlotoGraphSkeleton,
      FlotoKpiSkeleton,
      FlotoListSkeleton,
      FlotoOverviewSkeleton,
      FlotoProfileFormSkeleton,
      FlotoTableSkeleton,
      FlotoWorkflowSkeleton,
    },
    template: `
      <div class="sb-col">
        <div class="grid gap-4" style="grid-template-columns: repeat(2, minmax(0, 1fr))">
          <div><div class="sb-label">default</div><div class="sb-frame"><FlotoDefaultSkeleton /></div></div>
          <div><div class="sb-label">list</div><div class="sb-frame"><FlotoListSkeleton /></div></div>
          <div><div class="sb-label">ai</div><div class="sb-frame"><FlotoAiSkeleton /></div></div>
          <div><div class="sb-label">kpi</div><div class="sb-frame"><FlotoKpiSkeleton /></div></div>
          <div><div class="sb-label">chart</div><div class="sb-frame" style="height:280px;display:flex;flex-direction:column"><FlotoChartSkeleton /></div></div>
          <div><div class="sb-label">audit</div><div class="sb-frame"><FlotoAuditSkeleton :rows="3" /></div></div>
        </div>
        <div class="sb-label">table</div><div class="sb-frame" style="height:280px;display:flex;flex-direction:column"><FlotoTableSkeleton :rows="4" /></div>
        <div class="sb-label">card</div><div class="sb-frame"><FlotoCardSkeleton :card-count="3" /></div>
        <div class="sb-label">card-list</div><div class="sb-frame"><FlotoCardSkeleton :col-size="12" :card-count="2" /></div>
        <div class="sb-label">overview</div><div class="sb-frame"><FlotoOverviewSkeleton /></div>
        <div class="sb-label">form</div><div class="sb-frame"><FlotoFormSkeleton /></div>
        <div class="sb-label">profile-form</div><div class="sb-frame"><FlotoProfileFormSkeleton /></div>
        <div class="sb-label">detail</div><div class="sb-frame"><FlotoDetailSkeleton /></div>
        <div class="sb-label">detail-v2</div><div class="sb-frame"><FlotoDetailV2Skeleton /></div>
        <div class="sb-label">graph</div><div class="sb-frame" style="height:380px;display:flex;flex-direction:column"><FlotoGraphSkeleton /></div>
        <div class="sb-label">workflow</div><div class="sb-frame" style="height:420px;display:flex;flex-direction:column"><FlotoWorkflowSkeleton /></div>
        <div class="sb-label">admin-shell</div><div class="sb-frame" style="height:460px;display:flex;flex-direction:column"><FlotoAdminShellSkeleton /></div>
      </div>`,
  }),
}

/** Every variant this component offers, with how often the product uses each one. */
function allVariantsOfSkeletons() {
  const byName = usageOf('FlotoContentLoader').props.skeleton || {}
  const SKELETONS = [["FlotoDefaultSkeleton","default",null],["FlotoAdminShellSkeleton","admin-shell"],["FlotoAiSkeleton","ai"],["FlotoAuditSkeleton","audit"],["FlotoCardSkeleton","card"],["FlotoChartSkeleton","chart"],["FlotoDetailSkeleton","detail"],["FlotoDetailV2Skeleton","detail-v2"],["FlotoFormSkeleton","form"],["FlotoGraphSkeleton","graph"],["FlotoKpiSkeleton","kpi"],["FlotoListSkeleton","list"],["FlotoOverviewSkeleton","overview"],["FlotoProfileFormSkeleton","profile-form"],["FlotoTableSkeleton","table"],["FlotoWorkflowSkeleton","workflow"]]
  const components = {
    FlotoDefaultSkeleton, FlotoAdminShellSkeleton, FlotoAiSkeleton, FlotoAuditSkeleton, FlotoCardSkeleton,
    FlotoChartSkeleton, FlotoDetailSkeleton, FlotoDetailV2Skeleton, FlotoFormSkeleton, FlotoGraphSkeleton,
    FlotoKpiSkeleton, FlotoListSkeleton, FlotoOverviewSkeleton, FlotoProfileFormSkeleton, FlotoTableSkeleton,
    FlotoWorkflowSkeleton,
  }
  return allVariants({
    component: FlotoDefaultSkeleton,
    name: 'FlotoDefaultSkeleton',
    intro: '16 separate skeleton components. Count = direct uses + pages that request it through FlotoContentLoader skeleton="…".',
    sections: [
      {
        title: 'Skeletons',
        items: SKELETONS.map(([name, key]) => ({
          label: key,
          component: components[name],
          props: {},
          count: usesOf(name) + (byName[key] || 0),
        })),
        wrap: box('260px'),
      },
    ],
  })
}

export const AllVariants = allVariantsOfSkeletons()
