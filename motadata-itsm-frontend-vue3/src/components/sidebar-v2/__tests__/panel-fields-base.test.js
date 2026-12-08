/**
 * Test type: Component
 * Covers: components/sidebar-v2/panel-fields-base.vue
 */
import { describe, it, expect, vi, beforeEach } from 'vitest'
import { mount } from '@vue/test-utils'
import { ref } from 'vue'

vi.mock('@/composables/useI18n', () => ({
  useI18n: () => ({ t: (k) => k, tc: (k) => `tc_${k}` }),
}))
const pins = { module: null, pinned: new Set(), togglePin: vi.fn() }
vi.mock('@/composables/usePinnedFields', () => ({
  usePinnedFields: (moduleName) => {
    pins.module = moduleName
    return { isPinned: (k) => pins.pinned.has(k), togglePin: pins.togglePin }
  },
}))
const layout = { module: null, order: ['system', 'key'], setOrder: vi.fn() }
vi.mock('@/composables/useCustomizableLayout', () => ({
  useCustomizableLayout: (moduleName, sections) => {
    layout.module = moduleName
    return {
      order: ref(sections.map((s) => ({ key: s.key, label: s.label }))),
      setOrder: layout.setOrder,
      orderIndex: (key) => layout.order.indexOf(key),
    }
  },
}))

import PanelFieldsBase from '../panel-fields-base.vue'

const PinnableFieldRowStub = {
  name: 'PinnableFieldRow',
  props: ['label', 'labelTooltip', 'pinned'],
  emits: ['toggle-pin'],
  template:
    '<div class="row" :data-label="label" :data-tip="labelTooltip" :data-pinned="pinned" @click="$emit(\'toggle-pin\')" />',
}
const stubs = {
  MCollapse: { template: '<div><slot /></div>' },
  MCollapsePanel: {
    props: ['stableKey'],
    template:
      '<section class="panel" :data-key="stableKey"><slot name="header" /><slot /></section>',
  },
  PanelLayoutFooter: { props: ['visibleCount', 'sections'], template: '<footer />' },
  PinnableFieldRow: PinnableFieldRowStub,
}

const sections = [
  { key: 'key', view: 'key_information', icon: 'lucide-file-text', label: 'Key' },
  { key: 'system', view: 'system_information', icon: 'info-circle', label: 'System' },
]

let fields
let capturedOpts
const useFields = (_props, opts) => {
  capturedOpts = opts
  return fields
}

const mountBase = (props = {}) =>
  mount(PanelFieldsBase, {
    props: {
      resource: { id: 9 },
      moduleName: 'cve',
      prefModuleName: 'vulnerability',
      sections,
      useFields,
      ...props,
    },
    global: { stubs },
  })

beforeEach(() => {
  pins.pinned = new Set()
  pins.togglePin.mockClear()
  layout.order = ['system', 'key']
  fields = {
    pinnedFieldKeys: ref([]),
    unpinnedFieldKeysBySection: ref({ key: ['name', 'owner'], system: ['createdAt'] }),
    fieldLabel: (k) => `label_${k}`,
    fieldLabelTooltip: (k) => (k === 'owner' ? 'tip' : undefined),
    fieldComponent: () => 'div',
    fieldProps: () => ({}),
  }
})

describe('PanelFieldsBase', () => {
  it('stores pins and card order under prefModuleName, not the record module', () => {
    mountBase()
    expect(pins.module).toBe('vulnerability')
    expect(layout.module).toBe('vulnerability')
  })

  it('lays the cards out in the saved order', () => {
    const keys = mountBase()
      .findAll('.panel')
      .map((p) => p.attributes('data-key'))
    expect(keys).toEqual(['system', 'key'])
  })

  it('shows the Pinned card with a count only when something is pinned', () => {
    expect(mountBase().find('[data-key="pinned"]').exists()).toBe(false)
    fields.pinnedFieldKeys = ref(['name', 'owner'])
    const wrapper = mountBase()
    const pinned = wrapper.find('[data-key="pinned"]')
    expect(pinned.text()).toContain('pinned_fields')
    expect(pinned.find('.detail-v2-tab-count').text()).toBe('2')
    expect(pinned.findAll('.row')).toHaveLength(2)
  })

  it('drops a card with nothing left to show', () => {
    fields.unpinnedFieldKeysBySection = ref({ key: [], system: ['createdAt'] })
    const keys = mountBase()
      .findAll('.panel')
      .map((p) => p.attributes('data-key'))
    expect(keys).toEqual(['system'])
  })

  it('renders each field through the composable, tooltip included', () => {
    const rows = mountBase().findAll('[data-key="key"] .row')
    expect(rows.map((r) => r.attributes('data-label'))).toEqual(['label_name', 'label_owner'])
    expect(rows[1].attributes('data-tip')).toBe('tip')
    expect(rows[0].attributes('data-tip')).toBeUndefined()
  })

  it('tolerates a composable without fieldLabelTooltip', () => {
    delete fields.fieldLabelTooltip
    expect(() => mountBase()).not.toThrow()
  })

  it('toggles a pin for the clicked row', async () => {
    await mountBase().find('[data-key="system"] .row').trigger('click')
    expect(pins.togglePin).toHaveBeenCalledWith('createdAt')
  })

  it('hands the search query and pin lookup to the composable and relays its model event', async () => {
    const wrapper = mountBase()
    expect(capturedOpts.searchQuery.value).toBe('')
    expect(typeof capturedOpts.isPinned).toBe('function')
    // MInput is a global stub with no real input; drive its v-model directly.
    wrapper.findComponent({ name: 'MInput' }).vm.$emit('update:modelValue', 'own')
    await wrapper.vm.$nextTick()
    expect(capturedOpts.searchQuery.value).toBe('own')
    capturedOpts.emit('update:model-value', { a: 1 })
    expect(wrapper.emitted('update:model-value')[0]).toEqual([{ a: 1 }])
  })
})
