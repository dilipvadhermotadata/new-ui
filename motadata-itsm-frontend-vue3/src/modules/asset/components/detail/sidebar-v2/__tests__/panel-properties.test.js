import { describe, it, expect, vi, beforeEach } from 'vitest'
import { mount } from '@vue/test-utils'
import { ref } from 'vue'

vi.mock('@/composables/useI18n', () => ({
  useI18n: () => ({ t: (k) => k, tc: (k) => k }),
}))

const mockTogglePin = vi.fn()
const mockPinnedCustom = ref([])
vi.mock('@/composables/usePinnedFields', () => ({
  usePinnedFields: () => ({
    isPinned: (key) => mockPinnedCustom.value.includes(key),
    togglePin: mockTogglePin,
    pinnedCustomFieldKeys: mockPinnedCustom,
  }),
}))

const mockUseAssetFields = vi.fn()
vi.mock('@/modules/asset/composables/useAssetFields', () => ({
  useAssetFields: (...args) => mockUseAssetFields(...args),
}))

// The Asset Information card is data-driven: it renders only when the asset type
// carries custom fields (or the asset has a description). Default the fixture to
// "has fields" so the other cases keep exercising the card.
const mockTotalCustomFields = ref([{ id: 'cf1' }])
vi.mock('@/modules/asset/composables/useAssetCustomFields', () => ({
  useAssetCustomFields: () => ({ totalCustomFields: mockTotalCustomFields }),
}))

vi.mock('./agent-info-card.vue', () => ({
  default: { name: 'AgentInfoCard', template: '<div class="agent-info-card" />' },
}))
vi.mock('../../../property/custom-fields-section.vue', () => ({
  default: { name: 'CustomFieldsSection', template: '<div class="custom-fields-section" />' },
}))
vi.mock('@/components/sidebar-v2/panel-layout-footer.vue', () => ({
  default: {
    name: 'PanelLayoutFooter',
    props: ['order', 'sections', 'hints', 'visibleCount'],
    template: '<div class="panel-layout-footer" :data-visible="visibleCount" />',
  },
}))

import { customFieldPinKey } from '@/composables/useCustomFieldPin'
import PanelProperties from '@/modules/asset/components/detail/sidebar-v2/panel-properties.vue'

// The real composable hands back computed refs, and the panel reads `.value`.
function baseFieldsApi(overrides = {}) {
  const api = {
    pinnedFieldKeys: [],
    unpinnedPrimaryKeys: ['name', 'assetType'],
    unpinnedSecondaryKeys: ['hostName', 'ipAddress', 'createdBy'],
    ...overrides,
  }
  return {
    pinnedFieldKeys: ref(api.pinnedFieldKeys),
    unpinnedPrimaryKeys: ref(api.unpinnedPrimaryKeys),
    unpinnedSecondaryKeys: ref(api.unpinnedSecondaryKeys),
    fieldLabel: (k) => `label:${k}`,
    fieldComponent: () => 'div',
    fieldProps: () => ({}),
    isVisible: () => true,
  }
}

function mountPanel(props = {}, fieldsApiOverrides = {}) {
  mockUseAssetFields.mockReturnValue(baseFieldsApi(fieldsApiOverrides))
  return mount(PanelProperties, {
    props: {
      resource: { id: 1, fieldValueDetails: {} },
      moduleName: 'asset_hardware',
      updateApi: vi.fn().mockResolvedValue({}),
      ...props,
    },
    global: {
      stubs: {
        FlotoScrollView: { template: '<div><slot /></div>' },
        MInput: {
          template:
            '<input :value="modelValue" @input="$emit(\'update:modelValue\', $event.target.value)" />',
          props: ['modelValue'],
        },
        MDropdown: {
          template: '<div><slot name="trigger" /></div>',
          props: ['options', 'modelValue'],
        },
        MButton: { template: '<button><slot /></button>' },
        MIcon: { template: '<i />' },
        MTooltip: { template: '<div><slot name="trigger" /><slot /></div>' },
        MModal: {
          template: '<div v-if="open"><slot name="title" /><slot /><slot name="footer" /></div>',
          props: ['open'],
        },
        MCollapse: { template: '<div class="collapse"><slot /></div>' },
        MCollapsePanel: {
          props: ['stableKey'],
          template:
            '<section class="collapse-panel" :data-key="stableKey"><slot name="header" /><slot /></section>',
        },
        PinnableFieldRow: {
          template:
            '<div class="pinnable-field-row" @click="$emit(\'toggle-pin\')">{{ label }}</div>',
          props: ['label', 'component', 'componentProps', 'pinned'],
        },
      },
    },
  })
}

const sectionKeys = (wrapper) =>
  wrapper.findAll('.collapse-panel').map((p) => p.attributes('data-key'))

describe('AssetPanelProperties', () => {
  beforeEach(() => {
    localStorage.clear()
    mockTogglePin.mockClear()
    mockTotalCustomFields.value = [{ id: 'cf1' }]
    mockPinnedCustom.value = []
  })

  // useAssetFields is mocked above, so nothing here exercises the props it reads
  // off the panel (hidden/required/rules). Pin them so they cannot be dropped as
  // "unused" again — the browser threw the day they were.
  it('keeps declaring the form-rules props useAssetFields consumes', () => {
    expect(Object.keys(PanelProperties.props)).toEqual(
      expect.arrayContaining(['hiddenFields', 'isRequiredFn', 'singleFieldRulesStateFn'])
    )
  })

  it('renders Key, Asset and System Information sections in order', () => {
    expect(sectionKeys(mountPanel())).toEqual(['key', 'assetInfo', 'system'])
  })

  it('renders the primary field rows and hides the rest until expanded', () => {
    const wrapper = mountPanel()
    const rows = wrapper.findAll('.pinnable-field-row')
    // System rows render in their own card regardless of "View more".
    expect(rows.map((r) => r.text())).toEqual(['label:name', 'label:assetType', 'label:createdBy'])
  })

  it('expands to show the remaining fields on "View more"', async () => {
    const wrapper = mountPanel()
    const toggle = wrapper.findComponent({ name: 'ViewMoreToggle' })
    expect(toggle.props('expanded')).toBe(false)
    await toggle.vm.$emit('toggle')
    expect(wrapper.findAll('.pinnable-field-row').map((r) => r.text())).toEqual([
      'label:name',
      'label:assetType',
      'label:hostName',
      'label:ipAddress',
      'label:createdBy',
    ])
    expect(wrapper.findComponent({ name: 'ViewMoreToggle' }).props('expanded')).toBe(true)
  })

  it('auto-expands hidden fields and drops the custom-fields card while searching', async () => {
    const wrapper = mountPanel()
    await wrapper.find('input').setValue('host')
    expect(wrapper.findAll('.pinnable-field-row')).toHaveLength(5)
    expect(sectionKeys(wrapper)).toEqual(['key', 'system'])
  })

  it('drops a field section with nothing left to show', () => {
    const wrapper = mountPanel({}, { unpinnedSecondaryKeys: ['hostName'] })
    expect(sectionKeys(wrapper)).toEqual(['key', 'assetInfo'])
  })

  it('drops the Asset Information card when there are no custom fields and no description', () => {
    mockTotalCustomFields.value = []
    expect(sectionKeys(mountPanel())).toEqual(['key', 'system'])
  })

  it('drops the Asset Information card even when the asset has a description', () => {
    // The description leads the Overview tab now; this card is custom fields only.
    mockTotalCustomFields.value = []
    const wrapper = mountPanel({
      resource: { id: 1, fieldValueDetails: {}, description: '<p>x</p>' },
    })
    expect(sectionKeys(wrapper)).toEqual(['key', 'system'])
  })

  it('shows the pinned-fields card only when there are pinned keys', () => {
    expect(sectionKeys(mountPanel())).not.toContain('pinned')
    expect(sectionKeys(mountPanel({}, { pinnedFieldKeys: ['status'] }))[0]).toBe('pinned')
  })

  it('toggles pin state when a field row requests it', async () => {
    const wrapper = mountPanel()
    await wrapper.find('.pinnable-field-row').trigger('click')
    expect(mockTogglePin).toHaveBeenCalledWith('name')
  })

  it('asks the detail page for the edit popover from the expand icon', async () => {
    const wrapper = mountPanel()
    await wrapper.find('.apv2-expand-icon').trigger('click')
    expect(wrapper.emitted('edit')).toHaveLength(1)
    // No local modal: the panel keeps only its own read-only section.
    expect(wrapper.findAllComponents({ name: 'CustomFieldsSection' })).toHaveLength(1)
  })

  it('renders the shared Customize Layout footer with the visible section count', () => {
    const footer = mountPanel().find('.panel-layout-footer')
    expect(footer.exists()).toBe(true)
    expect(footer.attributes('data-visible')).toBe('3')
  })

  it('merges id and change into a single updateApi call when a field changes', async () => {
    const updateApi = vi.fn().mockResolvedValue({})
    mountPanel({ updateApi })
    const opts = mockUseAssetFields.mock.calls.at(-1)[1]
    await opts.onChange({ statusId: 5 })
    expect(updateApi).toHaveBeenCalledWith({ id: 1, statusId: 5 })
  })

  // The popover only edits; on a read-only record the card already shows every field.
  it('hides the full-form control in a read-only state', () => {
    expect(mountPanel().text()).toContain('open_full_form')
    expect(mountPanel({ disabled: true }).text()).not.toContain('open_full_form')
  })

  describe('pinned custom fields', () => {
    const pinCustom = () => {
      mockPinnedCustom.value = [customFieldPinKey({ id: 'cf1' })]
    }

    it('shows the Pinned card for a pinned custom field alone and counts it', () => {
      pinCustom()
      const wrapper = mountPanel()
      expect(sectionKeys(wrapper)[0]).toBe('pinned')
      expect(wrapper.find('[data-key="pinned"] .detail-v2-tab-count').text()).toBe('1')
      expect(wrapper.find('[data-key="pinned"] .custom-fields-section').exists()).toBe(true)
    })

    it('adds pinned custom fields to the system pins in the count', () => {
      pinCustom()
      const wrapper = mountPanel({}, { pinnedFieldKeys: ['status'] })
      expect(wrapper.find('[data-key="pinned"] .detail-v2-tab-count').text()).toBe('2')
    })

    it('moves the field out of its own card once every custom field is pinned', () => {
      pinCustom()
      expect(sectionKeys(mountPanel())).toEqual(['pinned', 'key', 'system'])
    })

    it('hands the pinned section the live search and filter, read-only', async () => {
      pinCustom()
      const wrapper = mountPanel()
      const section = wrapper.find('[data-key="pinned"] .custom-fields-section')
      expect(section.attributes('disabled')).toBeDefined()
      expect(section.attributes('field-filter')).toBe('all')
    })

    it('does not show a pinned custom key whose field no longer exists', () => {
      mockPinnedCustom.value = [customFieldPinKey({ id: 'gone' })]
      expect(sectionKeys(mountPanel())).not.toContain('pinned')
    })
  })

  it('re-emits edit-property-tab from the Asset Information fields', () => {
    const wrapper = mountPanel()
    wrapper.findComponent({ name: 'CustomFieldsSection' }).vm.$emit('edit-property-tab')
    expect(wrapper.emitted('edit-property-tab')).toHaveLength(1)
  })
})
