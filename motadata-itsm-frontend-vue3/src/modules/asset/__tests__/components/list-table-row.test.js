import { describe, it, expect, vi, beforeEach } from 'vitest'
import { shallowMount } from '@vue/test-utils'

vi.mock('@/composables/useI18n', () => ({
  useI18n: () => ({ t: (k) => k, tc: (k) => k }),
}))

vi.mock('vue-router', () => ({
  useRouter: () => ({ push: vi.fn() }),
  useRoute: () => ({ params: {}, query: {} }),
}))

vi.mock('@/constants', () => ({
  default: {
    ASSET_HARDWARE: 'asset_hardware',
    ASSET_SOFTWARE: 'asset_software',
    ASSET_NON_IT: 'asset_non_it',
    ASSET_CONSUMABLE: 'asset_consumable',
    CMDB: 'cmdb',
    ASSET: 'asset',
    CHANGE: 'change',
  },
}))

vi.mock('@/state/modulesStore', () => ({
  useModulesStore: () => ({
    getModuleRoute: vi.fn().mockReturnValue('/asset/view/1'),
  }),
}))

vi.mock('@/state/auth/helpers', () => ({
  useAuthComputed: vi.fn(() => ({
    isPortalLogin: { value: false },
  })),
}))

vi.mock('@/state/preference/helpers', () => ({
  usePreferenceComputed: vi.fn(() => ({
    tenantPrefrences: { value: { qrCodeSupport: false } },
  })),
}))

vi.mock('@/filters/datetime', () => ({
  default: vi.fn((v) => (v ? String(v) : '---')),
}))

vi.mock('@/filters/bytes', () => ({
  default: vi.fn((v) => String(v)),
}))

vi.mock('@/filters/hertz', () => ({
  default: vi.fn((v) => String(v)),
}))

vi.mock('@/components/custom-icon/asset-type-icon.vue', () => ({
  default: { name: 'AssetTypeIcon', template: '<div />' },
}))

vi.mock('@/components/data-picker/asset-group-picker.vue', () => ({
  default: { name: 'AssetGroupPicker', template: '<div />' },
}))

vi.mock('@/components/data-picker/asset-condition-picker.vue', () => ({
  default: { name: 'AssetConditionPicker', template: '<div />' },
}))

vi.mock('@/components/data-picker/software-type-picker.vue', () => ({
  default: { name: 'SoftwareTypePicker', template: '<div />' },
}))

vi.mock('@/components/resource/resource-list-title.vue', () => ({
  default: {
    name: 'ResourceListTitle',
    props: ['name', 'subject', 'externalLink', 'internalLink', 'link'],
    template: '<div class="resource-list-title">{{ name }}</div>',
  },
}))

vi.mock('@/modules/asset/helpers/asset-type', () => ({
  getAssetTypeSystemName: {
    asset_hardware: 'Hardware',
    asset_software: 'Software',
    computer: 'computer',
  },
  requiresUsedByConfirm: (moduleName) => ['asset_hardware', 'asset_non_it'].includes(moduleName),
}))

vi.mock('@/components/data-picker/company-picker.vue', () => ({
  default: { name: 'CompanyPicker', template: '<div />' },
}))

vi.mock('@/modules/asset/components/barcode-qrcode-renderer.vue', () => ({
  default: { name: 'BarcodeQrcodeRenderer', template: '<div />' },
}))

vi.mock('@/components/table/list-table-custom-field-value.vue', () => ({
  default: { name: 'ListTableCustomFieldValue', template: '<div />' },
}))

vi.mock('@/components/data-picker/manufacturer-picker.vue', () => ({
  default: { name: 'ManufacturerPicker', template: '<div />' },
}))

vi.mock('@/components/data-picker/hertz-picker.vue', () => ({
  default: { name: 'HertzPicker', template: '<div />' },
}))

import ListTableRow from '../../components/list-table-row.vue'

describe('ListTableRow', () => {
  const defaultItem = {
    id: 1,
    name: 'Test Asset',
    displayName: 'Test Asset Display',
    barCode: '',
    statusId: 1,
    model: 'asset_hardware',
    archived: false,
  }

  const defaultProps = {
    index: 0,
    columnWidths: [],
    moduleName: 'asset_hardware',
    item: defaultItem,
    currentCursorPosition: -1,
    selectedItemIds: [],
    activeItem: undefined,
    onRowClick: vi.fn(),
    toggleSelectItem: vi.fn(),
    update: vi.fn(),
    columns: [{ key: 'name', label: 'Name' }],
    selectable: true,
    disabled: false,
  }

  beforeEach(() => {
    vi.clearAllMocks()
  })

  const wrap = (overrides = {}, propOverrides = {}) =>
    shallowMount(ListTableRow, {
      props: { ...defaultProps, ...propOverrides },
      global: {
        provide: {
          activeTechniciansContext: { activeTechnicians: [] },
        },
        renderStubDefaultSlot: true,
      },
    })

  it('renders without errors', () => {
    const wrapper = wrap()
    expect(wrapper.exists()).toBe(true)
  })

  it('renders a tr element', () => {
    const wrapper = wrap()
    expect(wrapper.element.tagName).toBe('TR')
  })

  it('renders ResourceListTitle for name column', () => {
    const wrapper = wrap()
    const title = wrapper.findComponent({ name: 'ResourceListTitle' })
    expect(title.exists()).toBe(true)
    expect(title.props('name')).toBe('Test Asset')
  })

  it('applies active-item class when item is selected', () => {
    const wrapper = wrap({}, { selectedItemIds: [1] })
    expect(wrapper.classes()).toContain('active-item')
  })

  it('applies active-cursor class at current cursor position', () => {
    const wrapper = wrap({}, { currentCursorPosition: 0 })
    expect(wrapper.classes()).toContain('active-cursor')
  })

  it('calls onRowClick when tr is clicked', async () => {
    const onRowClick = vi.fn()
    const wrapper = wrap({}, { onRowClick })
    await wrapper.trigger('click')
    expect(onRowClick).toHaveBeenCalledWith(defaultItem)
  })

  it('renders checkbox when selectable is true', () => {
    const wrapper = wrap()
    const checkbox = wrapper.findComponent({ name: 'MCheckbox' })
    expect(checkbox.exists()).toBe(true)
  })

  it('does not render checkbox when selectable is false', () => {
    const wrapper = wrap({}, { selectable: false })
    const checkbox = wrapper.findComponent({ name: 'MCheckbox' })
    expect(checkbox.exists()).toBe(false)
  })

  it('parentModuleName computed maps asset_hardware to asset', () => {
    const wrapper = wrap()
    const state = wrapper.vm.$.setupState
    expect(state.parentModuleName).toBe('asset')
  })

  it('parentModuleName returns cmdb for cmdb module', () => {
    const wrapper = wrap({}, { moduleName: 'cmdb' })
    const state = wrapper.vm.$.setupState
    expect(state.parentModuleName).toBe('cmdb')
  })

  it('isFieldDisabled is true when item is archived', () => {
    const wrapper = wrap({}, { item: { ...defaultItem, archived: true } })
    const state = wrapper.vm.$.setupState
    expect(state.isFieldDisabled).toBe(true)
  })

  it('isFieldDisabled is false for non-archived item', () => {
    const wrapper = wrap()
    const state = wrapper.vm.$.setupState
    expect(state.isFieldDisabled).toBe(false)
  })

  it('hasBarcodeSupport is false by default', () => {
    const wrapper = wrap()
    const state = wrapper.vm.$.setupState
    expect(state.hasBarcodeSupport).toBe(false)
  })

  it('agentStatus returns empty string when no agentActiveStatus', () => {
    const wrapper = wrap()
    const state = wrapper.vm.$.setupState
    expect(state.agentStatus).toBe('')
  })

  it('agentStatus returns green for active agent', () => {
    const wrapper = wrap({}, { item: { ...defaultItem, agentActiveStatus: 'active' } })
    const state = wrapper.vm.$.setupState
    expect(state.agentStatus).toBe('#6bda7b')
  })

  it('agentStatus returns yellow for not_active agent', () => {
    const wrapper = wrap({}, { item: { ...defaultItem, agentActiveStatus: 'not_active' } })
    const state = wrapper.vm.$.setupState
    expect(state.agentStatus).toBe('#ffe000')
  })

  it('renders version column with fallback', () => {
    const wrapper = wrap(
      {},
      {
        columns: [{ key: 'version', label: 'Version' }],
        item: { ...defaultItem, version: null },
      }
    )
    expect(wrapper.text()).toContain('---')
  })

  describe('createdById column', () => {
    const createdByProps = {
      columns: [{ key: 'createdById', label: 'Created By' }],
      item: { ...defaultItem, createdBy: 42 },
    }

    it('lets the portal requester pill span the full cell so the email is not truncated', async () => {
      const { useAuthComputed } = await import('@/state/auth/helpers')
      useAuthComputed.mockReturnValueOnce({ isPortalLogin: { value: true } })
      const wrapper = wrap({}, createdByProps)
      const picker = wrapper.findComponent({ name: 'FlotoRequesterPicker' })
      expect(picker.exists()).toBe(true)
      // Without an explicit max-width the pill trigger caps itself at 180px and clips the email.
      const passedProps = picker.vm.$.vnode.props
      expect(passedProps['max-width']).toBe('100%')
      expect(passedProps['model-value']).toBe(42)
      expect(passedProps).toHaveProperty('disabled')
    })

    it('renders FlotoUserDrawer for non-portal login', () => {
      const wrapper = wrap({}, createdByProps)
      expect(wrapper.findComponent({ name: 'FlotoRequesterPicker' }).exists()).toBe(false)
      expect(wrapper.findComponent({ name: 'FlotoUserDrawer' }).exists()).toBe(true)
    })
  })

  it('renders barcode column with fallback', () => {
    const wrapper = wrap(
      {},
      {
        columns: [{ key: 'barcode', label: 'Barcode' }],
        item: { ...defaultItem, barCode: null },
      }
    )
    expect(wrapper.text()).toContain('---')
  })

  describe('Used By column', () => {
    const usedByProps = (moduleName) => ({
      moduleName,
      item: { ...defaultItem, assignedUserIds: [4] },
      columns: [{ key: 'assignedUserIds', label: 'Used By' }],
    })

    it.each([
      ['asset_hardware', true],
      ['asset_non_it', true],
      ['cmdb', false],
    ])('passes confirm=%s to UsedByPicker for %s', (moduleName, expected) => {
      const wrapper = wrap({}, usedByProps(moduleName))
      const picker = wrapper.findComponent({ name: 'UsedByPicker' })
      expect(picker.props('confirm')).toBe(expected)
      expect(picker.props('modelValue')).toEqual([4])
    })

    it('calls update with assignedUserIds once UsedByPicker emits', async () => {
      const update = vi.fn()
      const wrapper = wrap({}, { ...usedByProps('asset_hardware'), update })
      await wrapper.findComponent({ name: 'UsedByPicker' }).vm.$emit('update:modelValue', [9])
      expect(update).toHaveBeenCalledWith({ id: 1, assignedUserIds: [9] })
    })
  })
})
