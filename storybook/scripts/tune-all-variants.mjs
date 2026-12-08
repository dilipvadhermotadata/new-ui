/**
 * Hand-tuned "All variants" sheets for the most-used App Components.
 * Rewrites the `export const AllVariants = autoVariants(meta, '…')` line that
 * add-all-variants.mjs inserted. Safe to re-run.
 */
import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const here = path.dirname(fileURLToPath(import.meta.url))
const P = (f) => path.resolve(here, '..', 'stories', 'product', f)

const SKELETONS = [
  ['FlotoDefaultSkeleton', 'default', null], ['FlotoAdminShellSkeleton', 'admin-shell'], ['FlotoAiSkeleton', 'ai'],
  ['FlotoAuditSkeleton', 'audit'], ['FlotoCardSkeleton', 'card'], ['FlotoChartSkeleton', 'chart'],
  ['FlotoDetailSkeleton', 'detail'], ['FlotoDetailV2Skeleton', 'detail-v2'], ['FlotoFormSkeleton', 'form'],
  ['FlotoGraphSkeleton', 'graph'], ['FlotoKpiSkeleton', 'kpi'], ['FlotoListSkeleton', 'list'],
  ['FlotoOverviewSkeleton', 'overview'], ['FlotoProfileFormSkeleton', 'profile-form'], ['FlotoTableSkeleton', 'table'],
  ['FlotoWorkflowSkeleton', 'workflow'],
]

const TUNE = {
  'data-entry/FormItem.stories.js': `autoVariants(meta, 'FlotoFormItem', {
  only: ['type', 'size', 'disabled', 'readOnly', 'asInput', 'hideLabel', 'hideMessage', 'bordered'],
})`,
  'pickers/DropdownPicker.stories.js': `autoVariants(meta, 'FlotoDropdownPicker', {
  only: ['asInput', 'searchable', 'multiple', 'allowClear', 'disabled', 'size', 'textOnly', 'asTag'],
})`,
  'data/CrudContainer.stories.js': `autoVariants(meta, 'FlotoCrudContainer', {
  only: ['asTable', 'selectable', 'scrollable', 'showNoData'],
  max: 4,
})`,
  'actions/DeleteButton.stories.js': `autoVariants(meta, 'FlotoDeleteBtn', {
  only: ['onlyIcon', 'size', 'showTooltip', 'border', 'disabled'],
  wrap: inline(),
})`,
  'layout/Drawer.stories.js': `autoVariants(meta, 'FlotoDrawer', {
  only: ['scrolledContent', 'padded', 'closable', 'maskClosable', 'mask', 'keyboard'],
  intro: 'Each sample shows the drawer trigger; open one to compare. Grey chip = uses in the product code, red = never used.',
})`,
  'feedback/ConfirmModal.stories.js': `autoVariants(meta, 'FlotoConfirmModal', {
  only: ['danger', 'noIconShadow', 'preventAutoCloseOnConfirm', 'processing'],
  intro: 'Each sample shows the confirm trigger; click one to compare. Grey chip = uses in the product code, red = never used.',
})`,
  'layout/PageHeader.stories.js': `autoVariants(meta, 'FlotoPageHeader', { only: ['useDivider', 'usePadding'] })`,
  'feedback/NoData.stories.js': `autoVariants(meta, 'FlotoNoData', { only: ['size'] })`,
  'pickers/DatePicker.stories.js': `autoVariants(meta, 'FlotoDatePicker', {
  only: ['showTime', 'allowClear', 'endOfDay', 'asInput', 'disabled'],
})`,
  'pickers/TechnicianPicker.stories.js': `autoVariants(meta, 'FlotoTechnicianPicker', {
  only: ['asInput', 'disabled', 'multiple', 'mandatorySelection', 'showLoadIndicator', 'changeTechnicianOnGroupChange', 'keepUnassigned', 'showAvatar'],
})`,
  'data-display/Pill.stories.js': `autoVariants(meta, 'FlotoPill', {
  only: ['background', 'dot', 'selected', 'accent', 'truncate'],
  args: { color: 'var(--primary)' },
})`,
  'data-display/Dot.stories.js': `autoVariants(meta, 'FlotoDot', { only: ['size', 'shape'] })`,
  'data-display/UserAvatar.stories.js': `autoVariants(meta, 'FlotoUserAvatar', {
  skip: ['size'],
  sections: [
    {
      prop: 'size',
      hint: 'named sizes and 7 different pixel sizes are used',
      values: ['small', 'medium', 'large', 20, 24, 25, 30, 32, 35, 70],
    },
  ],
})`,
  'feedback/ContentLoader.stories.js': `autoVariants(meta, 'FlotoContentLoader', {
  auto: false,
  args: { loading: true },
  sections: [
    {
      title: 'skeleton (while loading)',
      hint: 'which loading skeleton each page asks for',
      prop: 'skeleton',
      values: ['form', 'detail-v2', 'list', 'card-list', 'chart', 'profile-form', 'workflow', 'audit', 'card', 'kpi', 'overview', 'graph', 'admin-shell', 'ai'],
      wrap: box('260px'),
    },
  ],
})`,
  'feedback/Skeletons.stories.js': `allVariantsOfSkeletons()`,
}

// Skeletons: one cell per skeleton component; count = direct tag uses +
// FlotoContentLoader pages that ask for it by name (skeleton="form").
const SKELETON_HELPER = `
function allVariantsOfSkeletons() {
  const byName = usageOf('FlotoContentLoader').props.skeleton || {}
  const SKELETONS = ${JSON.stringify(SKELETONS)}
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
`

let n = 0
for (const [file, call] of Object.entries(TUNE)) {
  const f = P(file)
  let src = fs.readFileSync(f, 'utf8')
  src = src.replace(/export const AllVariants = [\s\S]*$/, `export const AllVariants = ${call}\n`)
  const needs = ['autoVariants', ...['inline', 'box', 'usesOf'].filter((k) => new RegExp(`\\b${k}\\(`).test(call) || (file.includes('Skeletons') && k !== 'inline'))]
  src = src.replace(/import \{[^}]*\} from '(\.\.\/\.\.\/_shared\/AutoVariants)'/, (_, p) => `import { ${[...new Set(needs)].join(', ')} } from '${p}'`)
  if (file.includes('Skeletons')) {
    if (!src.includes("from '../../_shared/VariantSheet'"))
      src = src.replace(/(import \{[^}]*\} from '\.\.\/\.\.\/_shared\/AutoVariants'\n)/, `$1import { allVariants, usageOf } from '../../_shared/VariantSheet'\n`)
    src = src.replace(/\nfunction allVariantsOfSkeletons\(\) \{[\s\S]*?\n\}\n/, '\n')
    src = src.replace(/export const AllVariants = /, SKELETON_HELPER.trimStart() + '\nexport const AllVariants = ')
  }
  fs.writeFileSync(f, src)
  n++
}
console.log('tuned', n)
