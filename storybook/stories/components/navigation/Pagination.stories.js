import { ref, h } from 'vue'
import { allVariants, usageOf } from '../../_shared/VariantSheet'
import { itemsFor } from '../../_shared/variant-items'
import { fn, expect, userEvent, within, waitFor } from 'storybook/test'
import MPagination from '@ui/components/Pagination/Pagination.vue'

/**
 * Pagination for list pages and tables. Bind the current page with
 * `v-model` and the size with `:page-size` + `@update:page-size`. The bar
 * always shows the size changer and an "Items per page" caption; `showTotal`
 * renders a summary on the right. It hides itself when everything fits on one
 * page unless `:hide-on-single-page="false"` (the product sets this on lists).
 * For infinite lists use the "load more" pattern instead.
 */
const meta = {
  title: 'Components/Pagination',
  component: MPagination,
  argTypes: {
    modelValue: { control: 'number', description: 'Current page (`v-model`)' },
    defaultValue: { control: 'number', description: 'Page used when `modelValue` is empty' },
    total: { control: 'number' },
    pageSize: { control: 'number', description: 'Items per page (`v-model:pageSize`)' },
    defaultPageSize: { control: 'number' },
    pageSizeOptions: { control: 'object' },
    showSizeChanger: { control: 'boolean' },
    showQuickJumper: { control: 'boolean' },
    hideOnSinglePage: { control: 'boolean' },
    simple: { control: 'boolean' },
    size: { control: 'inline-radio', options: [undefined, 'small'], description: '`small` is used on every product list' },
    showTotal: { control: false, description: '`(total, [start, end]) => string` rendered on the right' },
    'onUpdate:modelValue': { action: 'update:modelValue', table: { category: 'Events' } },
    'onUpdate:pageSize': { action: 'update:pageSize', table: { category: 'Events' } },
    onChange: { action: 'change', description: '`(page, pageSize)` — page changes only', table: { category: 'Events' } },
    onShowSizeChange: { action: 'showSizeChange', description: '`(current, pageSize)`', table: { category: 'Events' } },
    buildOptionText: { control: false, description: 'Custom size-changer option text. Scope `{ value }`', table: { category: 'Slots' } },
  },
  args: {
    modelValue: 1,
    total: 248,
    pageSize: 25,
    size: 'small',
    showSizeChanger: true,
    showQuickJumper: false,
    hideOnSinglePage: false,
    simple: false,
    onChange: fn(),
    'onUpdate:modelValue': fn(),
    'onUpdate:pageSize': fn(),
  },
  render: (args) => ({
    components: { MPagination },
    setup() {
      const page = ref(args.modelValue)
      const pageSize = ref(args.pageSize)
      const onPage = (v) => {
        page.value = v
        args['onUpdate:modelValue']?.(v)
      }
      const onSize = (v) => {
        pageSize.value = v
        args['onUpdate:pageSize']?.(v)
      }
      return { args, page, pageSize, onPage, onSize }
    },
    template: `
      <div style="max-width:900px;min-height:260px">
        <MPagination v-bind="args" :model-value="page" :page-size="pageSize"
          @update:model-value="onPage" @update:page-size="onSize" />
        <p class="mt-3" style="font-size:12px;color:var(--neutral-regular)" data-testid="state">Page {{ page }} · {{ pageSize }} per page</p>
      </div>`,
  }),
}
export default meta

export const Playground = {}

export const WithTotal = {
  args: { showTotal: (total, range) => `${range[0]}-${range[1]} of ${total} requests` },
}

export const QuickJumper = { args: { showQuickJumper: true, total: 1200 } }

export const DefaultSize = { args: { size: undefined } }

export const Simple = { args: { simple: true } }

export const FewItems = { args: { total: 8, pageSize: 10 } }

/** With the default `hideOnSinglePage`, a single page renders only the caption. */
export const HiddenOnSinglePage = { args: { total: 8, pageSize: 10, hideOnSinglePage: true } }

export const ManyPages = { args: { total: 5000, modelValue: 42, pageSize: 10 } }

/** Interaction test: clicking page 3 and "next" updates v-model and fires `change`. */
export const ChangePage = {
  play: async ({ canvasElement, args }) => {
    const canvas = within(canvasElement)
    await userEvent.click(canvas.getByTitle('3'))
    await expect(args['onUpdate:modelValue']).toHaveBeenCalledWith(3)
    await expect(args.onChange).toHaveBeenCalledWith(3, 25)
    await waitFor(() => expect(canvas.getByTestId('state')).toHaveTextContent('Page 3'))
    await userEvent.click(canvas.getByTitle(/next page/i))
    await waitFor(() => expect(canvas.getByTestId('state')).toHaveTextContent('Page 4'))
  },
}

// ---- All variants -----------------------------------------------------------
const pgItems = (prop, values, def) =>
  itemsFor('MPagination', prop, values, { default: def, propsFor: (v) => ({ [prop]: v === 'true' ? true : v === 'false' ? false : v }) })

/** Every option, with how often the product uses each one (usage.json). */
export const AllVariants = allVariants({
  component: MPagination,
  name: 'MPagination',
  base: { total: 240, pageSize: 10, hideOnSinglePage: false },
  wrap: (el) => h('div', { style: 'min-width:560px' }, [el]),
  intro: 'Used only 3 times: most lists page through FlotoPaginatedList / CRUD containers instead. Grey chip = uses in the product code. Red = offered but never used.',
  sections: [
    { title: 'size', items: pgItems('size', ['default', 'small'], 'default').map((i) => ({ ...i, props: { size: i.label === 'default' ? undefined : i.label } })) },
    { title: 'showSizeChanger', hint: 'on by default', items: pgItems('showSizeChanger', [true, false], 'true') },
    { title: 'showQuickJumper', items: pgItems('showQuickJumper', [false, true], 'false') },
    { title: 'simple', items: pgItems('simple', [false, true], 'false') },
    {
      title: 'hideOnSinglePage',
      hint: 'on by default; the 3 product uses all turn it off. Sample has 8 items (one page).',
      items: pgItems('hideOnSinglePage', [true, false], 'true').map((i) => ({ ...i, props: { ...i.props, total: 8 } })),
    },
    {
      title: 'showTotal',
      items: [
        { label: 'none', props: {}, count: usageOf('MPagination').props.showTotal?.['(not set)'] || 0 },
        { label: 'showTotal', props: { showTotal: (t, [a, b]) => `${a}–${b} of ${t}` }, count: usageOf('MPagination').props.showTotal?.['(dynamic)'] || 0 },
      ],
    },
  ],
})
