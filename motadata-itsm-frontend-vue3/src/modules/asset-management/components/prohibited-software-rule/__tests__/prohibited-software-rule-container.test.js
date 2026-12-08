import { describe, it, expect, vi, beforeEach } from 'vitest'
import { shallowMount } from '@vue/test-utils'
import { createPinia, setActivePinia } from 'pinia'

vi.mock('@/composables/useI18n', () => ({
  useI18n: () => ({ t: (k) => k, tc: (k) => k, __t: (k) => k }),
}))

const configuredPlatformMap = () => ({
  windows: {
    actionType: 'pre_uninstall_command',
    silentUninstallCommand: 'msiexec /x {GUID} /qn',
    uninstallScript: '',
    scriptType: null,
  },
})

vi.mock('../../../api/prohibited-rules-api', () => ({
  getProhibitedRulesApi: vi.fn(() => Promise.resolve({ items: [], total: 0 })),
  deleteProhibitedRuleApi: vi.fn(() => Promise.resolve()),
  updateProhibitedRuleApi: vi.fn(() => Promise.resolve({})),
  createProhibitedRuleApi: vi.fn(() => Promise.resolve({})),
  getSupportDataApi: vi.fn(() => Promise.resolve({ qualifications: [] })),
  scanExistingSoftwareApi: vi.fn(() => Promise.resolve()),
}))

vi.mock('@/filters/datetime', () => ({
  default: vi.fn((d) => String(d)),
}))

vi.mock('./prohibited-software-rule-form.vue', () => ({
  default: { name: 'ProhibitedSoftwareRuleForm', template: '<div/>' },
}))

vi.mock('./scan-existing-software-btn.vue', () => ({
  default: { name: 'ScanExistingSoftwareBtn', template: '<div/>' },
}))

vi.mock('./excluded-computer-drawer.vue', () => ({
  default: { name: 'ExcludedComputerDrawer', template: '<div/>' },
}))

vi.mock('./bulk-actions.vue', () => ({
  default: { name: 'BulkActions', template: '<div/>' },
}))

vi.mock('./bulk-update-error-drawer.vue', () => ({
  default: { name: 'BulkUpdateErrorDrawer', template: '<div/>' },
}))

import ProhibitedSoftwareRuleContainer from '../prohibited-software-rule-container.vue'
import {
  getProhibitedRulesApi,
  deleteProhibitedRuleApi,
  updateProhibitedRuleApi,
  createProhibitedRuleApi,
  getSupportDataApi,
  scanExistingSoftwareApi,
} from '../../../api/prohibited-rules-api'

describe('ProhibitedSoftwareRuleContainer', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    setActivePinia(createPinia())
  })

  const mountComponent = () =>
    shallowMount(ProhibitedSoftwareRuleContainer, {
      global: { plugins: [createPinia()] },
    })

  it('renders without error', () => {
    const wrapper = mountComponent()
    expect(wrapper.exists()).toBe(true)
  })

  it('supportData is initially empty array', () => {
    const wrapper = mountComponent()
    expect(wrapper.vm.$.setupState.supportData).toEqual([])
  })

  it('bulkUpdateErrors is initially null', () => {
    const wrapper = mountComponent()
    expect(wrapper.vm.$.setupState.bulkUpdateErrors).toBeNull()
  })

  it('moduleName is software_rules', () => {
    const wrapper = mountComponent()
    expect(wrapper.vm.$.setupState.moduleName).toBe('software_rules')
  })

  it('tableColumns has correct length', () => {
    const wrapper = mountComponent()
    expect(wrapper.vm.$.setupState.tableColumns).toHaveLength(4)
  })

  it('defaultItem has correct qualifications structure and an empty platform action map', () => {
    const wrapper = mountComponent()
    const defaultItem = wrapper.vm.$.setupState.defaultItem
    expect(defaultItem.qualifications).toEqual({ groups: [], operators: [] })
    expect(Object.keys(defaultItem.platformActionMap)).toEqual(['windows', 'unix', 'mac'])
    expect(defaultItem.platformActionMap.windows.actionType).toBe('pre_uninstall_command')
    expect(defaultItem.platformActionMap.windows.silentUninstallCommand).toBe('')
  })

  it('getSupportData is called on mount', async () => {
    mountComponent()
    await new Promise((r) => setTimeout(r, 0))
    expect(getSupportDataApi).toHaveBeenCalled()
  })

  it('getSupportData populates supportData', async () => {
    getSupportDataApi.mockResolvedValueOnce({ qualifications: [{ x: 1 }] })
    const wrapper = mountComponent()
    await new Promise((r) => setTimeout(r, 0))
    expect(wrapper.vm.$.setupState.supportData).toEqual(
      Object.freeze({ qualifications: [{ x: 1 }] })
    )
  })

  it('getProhibitedRules calls getProhibitedRulesApi', async () => {
    const wrapper = mountComponent()
    await wrapper.vm.$.setupState.getProhibitedRules(10, 0)
    expect(getProhibitedRulesApi).toHaveBeenCalledWith({}, 10, 0)
  })

  it('deleteProhibitedRule calls deleteProhibitedRuleApi with id', async () => {
    const wrapper = mountComponent()
    await wrapper.vm.$.setupState.deleteProhibitedRule({ id: 7 })
    expect(deleteProhibitedRuleApi).toHaveBeenCalledWith(7)
  })

  it('updateProhibitedRule calls updateProhibitedRuleApi', async () => {
    const wrapper = mountComponent()
    await wrapper.vm.$.setupState.updateProhibitedRule({
      id: 1,
      name: 'Test',
      qualifications: { groups: [{ x: 1 }] },
      platformActionMap: configuredPlatformMap(),
    })
    expect(updateProhibitedRuleApi).toHaveBeenCalled()
  })

  it('updateProhibitedRule resets qualifications when groups empty', async () => {
    const wrapper = mountComponent()
    const data = {
      id: 1,
      name: 'Test',
      qualifications: { groups: [], operators: [] },
      platformActionMap: configuredPlatformMap(),
    }
    await wrapper.vm.$.setupState.updateProhibitedRule(data)
    expect(updateProhibitedRuleApi).toHaveBeenCalledWith(
      expect.objectContaining({ qualifications: { groups: [], operators: [] } })
    )
  })

  it('addProhibitedRule calls createProhibitedRuleApi with enabled:true', async () => {
    const wrapper = mountComponent()
    await wrapper.vm.$.setupState.addProhibitedRule({
      name: 'New Rule',
      qualifications: { groups: [], operators: [] },
      platformActionMap: configuredPlatformMap(),
    })
    expect(createProhibitedRuleApi).toHaveBeenCalledWith(expect.objectContaining({ enabled: true }))
  })

  it('saves a rule whose script and command are still blank', async () => {
    const wrapper = mountComponent()
    const blankMap = wrapper.vm.$.setupState.defaultItem.platformActionMap
    await wrapper.vm.$.setupState.addProhibitedRule({
      name: 'New Rule',
      qualifications: { groups: [{ x: 1 }] },
      platformActionMap: blankMap,
    })
    await wrapper.vm.$.setupState.updateProhibitedRule({
      id: 1,
      name: 'New Rule',
      qualifications: { groups: [{ x: 1 }] },
      platformActionMap: blankMap,
    })
    expect(createProhibitedRuleApi).toHaveBeenCalled()
    expect(updateProhibitedRuleApi).toHaveBeenCalled()
  })

  it('handleScanExistingSoftware calls scanExistingSoftwareApi', async () => {
    const wrapper = mountComponent()
    await wrapper.vm.$.setupState.handleScanExistingSoftware()
    expect(scanExistingSoftwareApi).toHaveBeenCalled()
  })

  it('handleBulkUpdateErrors sets bulkUpdateErrors', () => {
    const wrapper = mountComponent()
    const state = wrapper.vm.$.setupState
    state.handleBulkUpdateErrors([{ id: 1, message: 'err' }])
    expect(state.bulkUpdateErrors).toEqual([{ id: 1, message: 'err' }])
  })

  // TFS-43110: the drawer footer showed a static "<OS> · Silent uninstall
  // command" summary next to Update/Cancel — removed as non-relevant since a
  // rule can carry multiple per-OS actions.
  it('no longer builds a platform action summary for the drawer footer', () => {
    const wrapper = mountComponent()
    expect(wrapper.vm.$.setupState.actionSummaryText).toBeUndefined()
  })
})

describe('ProhibitedSoftwareRuleContainer slots', () => {
  const slotProps = {
    'add-controls': { create: vi.fn(), items: [{ id: 1 }] },
    'form-header': { item: { id: 5 } },
    'form-items': { item: { id: 5 } },
    'before-list': {},
    'bulk-actions': { selected: [1] },
    'form-actions': { submit: vi.fn(), cancel: vi.fn(), item: { id: 5 }, processing: false },
    name: { item: { name: 'N1' }, edit: vi.fn() },
    description: { item: { description: 'D1' }, edit: vi.fn() },
    enabled: { item: { enabled: true, canEdit: true }, update: vi.fn() },
    createdBy: { item: { createdBy: 3, createdAt: 123 } },
    actions: { item: { canDelete: false }, remove: vi.fn(), edit: vi.fn() },
  }

  const CrudStub = {
    name: 'FlotoCrudContainer',
    emits: ['pageChange'],
    template: '<div><slot v-for="(p, n) in sp" :name="n" v-bind="p" /></div>',
    data: () => ({ sp: slotProps }),
  }

  const mountWithSlots = () =>
    shallowMount(ProhibitedSoftwareRuleContainer, {
      global: {
        plugins: [createPinia()],
        stubs: {
          FlotoCrudContainer: CrudStub,
          MTooltip: { template: '<div><slot name="trigger" /><slot /></div>' },
          MAlert: { template: '<div><slot /><slot name="close-btn" /></div>' },
        },
      },
    })

  beforeEach(() => {
    Object.values(slotProps).forEach((p) =>
      Object.values(p).forEach((v) => typeof v === 'function' && v.mockClear?.())
    )
  })

  it('renders slot content for rows and header', () => {
    const wrapper = mountWithSlots()
    expect(wrapper.text()).toContain('value_software_rule')
    expect(wrapper.text()).toContain('N1')
    expect(wrapper.text()).toContain('D1')
    expect(wrapper.text()).toContain('123')
    expect(wrapper.text()).toContain('update')
  })

  it('invokes slot handlers (create, enable switch, bulk errors)', async () => {
    const wrapper = mountWithSlots()
    const state = wrapper.vm.$.setupState
    const buttons = wrapper.findAllComponents({ name: 'MButton' })
    await buttons[0].trigger('click')
    expect(slotProps['add-controls'].create).toHaveBeenCalled()

    await wrapper.findComponent({ name: 'MSwitch' }).vm.$emit('change', false)
    expect(slotProps.enabled.update).toHaveBeenCalledWith({
      enabled: false,
      canEdit: true,
    })

    wrapper.findComponent({ name: 'BulkActions' }).vm.$emit('bulk-update-error', [{ id: 1 }])
    await wrapper.vm.$nextTick()
    expect(state.bulkUpdateErrors).toEqual([{ id: 1 }])
    expect(wrapper.text()).toContain('bulk_update_error')
    expect(wrapper.text()).toContain('view_error_details')
  })

  it('page change resets bulk errors', async () => {
    const wrapper = mountWithSlots()
    const state = wrapper.vm.$.setupState
    state.handleBulkUpdateErrors([{ id: 1 }])
    wrapper.findComponent({ name: 'FlotoCrudContainer' }).vm.$emit('pageChange')
    await wrapper.vm.$nextTick()
    expect(state.bulkUpdateErrors).toBeNull()
  })
})
