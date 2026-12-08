import { describe, it, expect, vi, beforeEach } from 'vitest'
import { shallowMount } from '@vue/test-utils'

vi.mock('@/composables/useI18n', () => ({
  useI18n: () => ({ t: (k) => k, tc: (k, n) => `${k}${n ? `-${n}` : ''}`, __tc: (k) => `__${k}` }),
}))

vi.mock('@/state/modulesStore', () => ({
  useModulesStore: () => ({
    getModuleRoute: vi.fn((m, n, opts) => ({ name: `${m}.${n}`, params: opts?.params })),
  }),
}))

const mockSearchAssetsApi = vi.fn()
vi.mock('@modules/asset/asset-api', () => ({
  searchAssetsApi: (...args) => mockSearchAssetsApi(...args),
}))

vi.mock('@/filters/datetime', () => ({
  default: vi.fn((v) => `dt-${v}`),
}))

vi.mock('@components/data-picker/asset-movement-repair-type-picker.vue', () => ({
  default: { name: 'AssetMovementRepairTypePicker', props: ['modelValue'], template: '<div />' },
}))

vi.mock('@components/data-picker/asset-picker-drawer.vue', () => ({
  default: { name: 'AssetPickerDrawer', props: ['modelValue'], template: '<div />' },
}))

vi.mock('@components/resource/resource-list-title.vue', () => ({
  default: { name: 'ResourceListTitle', template: '<div />' },
}))

vi.mock('@components/data-picker/vendor-picker.vue', () => ({
  default: { name: 'VendorPicker', props: ['modelValue'], template: '<div />' },
}))

import RepairHistoryViewDrawer from '../repair-history-view-drawer.vue'

const globalStubs = {
  FlotoDrawer: {
    template: '<div><slot name="title" /><slot /><slot name="actions" :hide="hide" /></div>',
    methods: { hide() {} },
  },
  FlotoFormItemReadOnly: { template: '<div><slot /></div>' },
  FlotoRequesterPicker: { template: '<div />' },
  MRow: { template: '<div><slot /></div>' },
  MCol: { template: '<div><slot /></div>' },
  MDivider: { template: '<hr />' },
  MButton: { template: '<button><slot /></button>' },
}

describe('RepairHistoryViewDrawer', () => {
  const history = {
    requesterId: 1,
    referenceNumber: 'REF-1',
    vendorId: 2,
    contectNo: '12345',
    vendorEmail: 'a@b.com',
    movementDate: '2024-01-01',
    expectedDate: '2024-02-01',
    inWarranty: true,
    remarks: 'good',
    movementOut: 10,
    movementOutName: 'OUT-1',
    returnDate: '2024-03-01',
    fault: 'broken',
    repairType: 'replace',
    repairCost: 100,
    solution: 'fix',
    warrantyCovered: true,
    replaced: true,
    replaceBy: 5,
    refModel: 'asset',
    movementIn: 11,
    movementInName: 'IN-1',
  }

  beforeEach(() => {
    vi.clearAllMocks()
    mockSearchAssetsApi.mockResolvedValue({ items: [] })
  })

  const mountComponent = (props = {}) =>
    shallowMount(RepairHistoryViewDrawer, {
      props: { show: true, history, ...props },
      global: { stubs: globalStubs },
    })

  it('renders', () => {
    expect(mountComponent().exists()).toBe(true)
  })

  it('renders without history (no MRow)', () => {
    expect(mountComponent({ history: undefined }).exists()).toBe(true)
  })

  it('handleDrawerHide emits update:show false', () => {
    const wrapper = mountComponent()
    wrapper.vm.$.setupState.handleDrawerHide()
    expect(wrapper.emitted('update:show')).toEqual([[false]])
  })

  it('fetchAssetData calls searchAssetsApi', () => {
    const wrapper = mountComponent()
    wrapper.vm.$.setupState.fetchAssetData('asset', { a: 1 }, 10, 0)
    expect(mockSearchAssetsApi).toHaveBeenCalledWith('asset', { a: 1 }, 10, 0)
  })

  it('exposes modulesStore for template', () => {
    const wrapper = mountComponent()
    expect(wrapper.vm.$.setupState.modulesStore).toBeTruthy()
  })

  it('renders with zero replaceBy and zero repairCost', () => {
    const wrapper = mountComponent({
      history: {
        ...history,
        replaceBy: 0,
        repairCost: 0,
        inWarranty: false,
        warrantyCovered: false,
        replaced: false,
      },
    })
    expect(wrapper.exists()).toBe(true)
  })

  // Bug TFS-42187: drawer pickers were bound with :value instead of :model-value,
  // so the value dropped into $attrs and the picker rendered the "---" placeholder.
  // These assert the value reaches the picker via model-value (fails on :value).
  it('binds vendorId to VendorPicker via model-value (TFS-42187)', () => {
    const picker = mountComponent().findComponent({ name: 'VendorPicker' })
    expect(picker.exists()).toBe(true)
    expect(picker.props('modelValue')).toBe(history.vendorId)
  })

  it('binds repairType to AssetMovementRepairTypePicker via model-value (TFS-42187)', () => {
    const picker = mountComponent().findComponent({ name: 'AssetMovementRepairTypePicker' })
    expect(picker.exists()).toBe(true)
    expect(picker.props('modelValue')).toBe(history.repairType)
  })

  it('binds replaceBy to AssetPickerDrawer via model-value (TFS-42187)', () => {
    const picker = mountComponent().findComponent({ name: 'AssetPickerDrawer' })
    expect(picker.exists()).toBe(true)
    expect(picker.props('modelValue')).toBe(history.replaceBy)
  })

  it('renders with missing optional fields', () => {
    const wrapper = mountComponent({
      history: {
        requesterId: null,
        referenceNumber: null,
        vendorId: null,
        contectNo: null,
        vendorEmail: null,
        movementDate: null,
        expectedDate: null,
        inWarranty: false,
        remarks: null,
        movementOut: null,
        movementOutName: null,
        returnDate: null,
        fault: null,
        repairType: null,
        repairCost: -1,
        solution: null,
        warrantyCovered: false,
        replaced: false,
        replaceBy: null,
        refModel: null,
        movementIn: null,
        movementInName: null,
      },
    })
    expect(wrapper.exists()).toBe(true)
  })
})
