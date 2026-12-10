import { ref, computed, watch } from 'vue'
import { fn, expect, userEvent, within, waitFor } from 'storybook/test'
import MTreeSelect from '@ui/components/TreeSelect/TreeSelect.vue'
import { h as hVs, resolveComponent as rcVs } from 'vue'
import { allVariants, usageOf } from '../../_shared/VariantSheet'
import { section, notProps, width, compact } from './_variant-items'

const node = (value, label, children) => ({ value, key: value, label, title: label, ...(children ? { children } : {}) })

/** Request categories as configured in Admin → Request Categories. */
const CATEGORIES = [
  node(1, 'Hardware', [node(11, 'Laptop'), node(12, 'Desktop'), node(13, 'Printer'), node(14, 'Mobile Device')]),
  node(2, 'Software', [
    node(21, 'Microsoft 365', [node(211, 'Outlook'), node(212, 'Teams'), node(213, 'OneDrive')]),
    node(22, 'ERP'),
    node(23, 'Antivirus'),
  ]),
  node(3, 'Network', [node(31, 'VPN'), node(32, 'Wi-Fi'), node(33, 'Firewall Rule')]),
  node(4, 'Access Management', [node(41, 'Password Reset'), node(42, 'New Account'), node(43, 'Permission Change')]),
]

/**
 * Picks from a hierarchy — request / service categories, locations, CI classes.
 * Search is on by default (`showSearch: true`, matching `label`). Nodes are
 * `{ value, key, label, children }`. The wrapper emits **only `change`** (no
 * `update:modelValue`), so bind `:model-value` + `@change`. Selected nodes are
 * shown with `SHOW_ALL`. For a flat list use **Select**.
 */
const meta = {
  title: 'Components/TreeSelect',
  component: MTreeSelect,
  argTypes: {
    modelValue: { control: 'object', description: 'Selected value(s). Bind with `:model-value` + `@change`.' },
    options: { control: 'object', description: 'Tree data (required).' },
    multiple: { control: 'boolean' },
    treeCheckable: { control: 'boolean', description: 'Checkboxes on nodes (implies multiple).' },
    showSearch: { control: 'boolean', table: { defaultValue: { summary: 'true' } } },
    allowClear: { control: 'boolean', table: { defaultValue: { summary: 'true' } } },
    disabled: { control: 'boolean' },
    placeholder: { control: 'text', table: { defaultValue: { summary: 'Select' } } },
    size: { control: 'inline-radio', options: [undefined, 'small', 'middle', 'large'] },
    dropdownMatchSelectWidth: { control: 'boolean', table: { defaultValue: { summary: 'false' } } },
    dropdownStyle: { control: 'object' },
    dropdownClassName: { control: 'text' },
    labelInValue: { control: 'boolean' },
    treeNodeLabelProp: { control: 'text', table: { defaultValue: { summary: 'label' } } },
    treeNodeFilterProp: { control: 'text', table: { defaultValue: { summary: 'label' } } },
    filterTreeNode: { control: false },
    loadData: { control: false, description: 'Async loader `(node) => Promise` for lazy children.' },
    getPopupContainer: { control: false },
    treeDefaultExpandAll: { control: 'boolean', description: 'Falls through to ant `TreeSelect`.' },
    onChange: { action: 'change', table: { category: 'Events' } },
    suffixIcon: { control: false, table: { category: 'Slots' } },
    clearIcon: { control: false, table: { category: 'Slots' } },
  },
  args: {
    options: CATEGORIES,
    placeholder: 'Select category',
    multiple: false,
    treeCheckable: false,
    showSearch: true,
    allowClear: true,
    disabled: false,
    treeDefaultExpandAll: true,
    dropdownStyle: { maxHeight: '320px', overflow: 'auto' },
    onChange: fn(),
  },
  render: (args) => ({
    components: { MTreeSelect },
    setup() {
      const value = ref(args.modelValue)
      // Read the args live, so changes in Controls apply (a copy made here would not).
      const rest = computed(() => { const { modelValue, onChange, ...r } = args; return r })
      watch(() => args.modelValue, (v) => (value.value = v))
      const handle = (v) => {
        value.value = v
        args.onChange?.(v)
      }
      return { rest, value, handle }
    },
    template: `
      <div style="width:320px">
        <MTreeSelect v-bind="rest" :model-value="value" style="width:100%" @change="handle" />
        <div class="sb-label" style="margin-top:8px">Value: <code data-testid="value">{{ JSON.stringify(value) }}</code></div>
      </div>`,
  }),
}
export default meta

export const Playground = {}

/** MTreeSelect modes and states. Not used directly in the product (pickers use FlotoTreePicker). */
export const Preselected = { args: { modelValue: 211 } }

export const Multiple = { args: { multiple: true, modelValue: [31, 32], placeholder: 'Select categories' } }

/** `treeCheckable`: checking a parent checks all children; ideal for scope / filter pickers. */
export const Checkable = {
  args: { treeCheckable: true, modelValue: [1, 11, 12, 13, 14], placeholder: 'Applicable categories', maxTagCount: 3 },
}

export const Collapsed = { args: { treeDefaultExpandAll: false } }

export const States = {
  render: () => ({
    components: { MTreeSelect },
    setup: () => ({ options: CATEGORIES }),
    template: `
      <div class="sb-col" style="width:300px">
        <div class="sb-label">Disabled</div>
        <MTreeSelect :options="options" :model-value="31" disabled />
        <div class="sb-label">Small</div>
        <MTreeSelect :options="options" :model-value="12" size="small" />
        <div class="sb-label">Error</div>
        <MTreeSelect :options="options" status="error" placeholder="Category is required" />
        <div class="sb-label">Empty tree</div>
        <MTreeSelect :options="[]" placeholder="No categories configured" />
      </div>`,
  }),
}

/** Lazy children via `loadData` (e.g. location tree fetched level by level). */
export const LazyLoad = {
  render: () => ({
    components: { MTreeSelect },
    setup() {
      const options = ref([
        { value: 'in', key: 'in', label: 'India', title: 'India' },
        { value: 'ae', key: 'ae', label: 'UAE', title: 'UAE' },
        { value: 'uk', key: 'uk', label: 'United Kingdom', title: 'United Kingdom' },
      ])
      const sites = { in: ['Ahmedabad HQ', 'Bengaluru'], ae: ['Dubai'], uk: ['London'] }
      const loadData = (treeNode) =>
        new Promise((resolve) => {
          const parent = options.value.find((o) => o.value === treeNode.value)
          if (!parent || parent.children) return resolve()
          setTimeout(() => {
            parent.children = sites[parent.value].map((s) => ({ value: s, key: s, label: s, title: s, isLeaf: true }))
            options.value = [...options.value]
            resolve()
          }, 600)
        })
      return { options, loadData, value: ref() }
    },
    template: `
      <div style="width:300px">
        <MTreeSelect :options="options" :load-data="loadData" :model-value="value" placeholder="Select location" @change="value = $event" />
      </div>`,
  }),
}

/** Interaction test: open, pick a nested category, value + `change` update. */
export const OpenAndSelect = {
  play: async ({ canvasElement, args }) => {
    const canvas = within(canvasElement)
    await userEvent.click(canvasElement.querySelector('.ant-select-selector'))
    const body = within(document.body)
    await userEvent.click(await body.findByText('Outlook', { selector: '.ant-select-tree-title' }))
    await waitFor(() => expect(canvas.getByTestId('value')).toHaveTextContent('211'))
    await expect(args.onChange).toHaveBeenCalled()
    await expect(canvasElement.querySelector('.ant-select-selection-item')).toHaveTextContent('Outlook')
  },
}

/** Interaction test: type to filter the tree, then choose the match. */
export const SearchAndSelect = {
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement)
    await userEvent.click(canvasElement.querySelector('.ant-select-selector'))
    await userEvent.type(canvasElement.querySelector('.ant-select-selection-search-input'), 'vpn')
    const body = within(document.body)
    await waitFor(() => expect(body.queryByText('Laptop', { selector: '.ant-select-tree-title' })).toBeNull())
    await userEvent.click(await body.findByText('VPN', { selector: '.ant-select-tree-title' }))
    await waitFor(() => expect(canvas.getByTestId('value')).toHaveTextContent('31'))
  },
}

export const AllVariants = allVariants({
  component: MTreeSelect,
  name: 'MTreeSelect',
  base: { options: CATEGORIES, placeholder: 'Select category' },
  wrap: width(240),
  sections: [
    section('MTreeSelect', 'selection', ['single', 'multiple', 'treeCheckable'], {
      title: 'selection',
      default: 'single',
      itemProps: (v) =>
        v === 'single' ? { modelValue: 211 } : v === 'multiple' ? { multiple: true, modelValue: [31, 32] } : { treeCheckable: true, modelValue: [31, 32] },
    }),
    section('MTreeSelect', 'size', ['small', 'middle', 'large'], { default: 'middle', props: { modelValue: 211 } }),
    section('MTreeSelect', 'allowClear', [true, false], { default: true, props: { modelValue: 211 } }),
    section('MTreeSelect', 'disabled', [false, true], { default: false, props: { modelValue: 211 } }),
  ],
})
