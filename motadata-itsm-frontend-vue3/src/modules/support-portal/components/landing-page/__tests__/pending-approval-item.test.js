import { describe, it, expect, vi, beforeEach } from 'vitest'

vi.mock('@/composables/useI18n', () => ({
  useI18n: () => ({ t: (k) => k, tc: (k) => k }),
}))

vi.mock('vue-router', () => ({
  useRouter: () => ({ push: vi.fn() }),
}))

vi.mock('@modules/my-approval/components/approve-btn.vue', () => ({
  default: {
    name: 'ApproveBtn',
    template: '<div><slot name="trigger" :onUpdate="() => {}" /></div>',
  },
}))

vi.mock('@modules/my-approval/components/reject-btn.vue', () => ({
  default: {
    name: 'RejectBtn',
    template: '<div><slot name="trigger" :onUpdate="() => {}" /></div>',
  },
}))

vi.mock('@modules/my-approval/components/refer-back-btn.vue', () => ({
  default: {
    name: 'ReferBackBtn',
    template: '<div><slot name="trigger" :onUpdate="() => {}" /></div>',
  },
}))

vi.mock('@state/license/helpers', () => ({
  useLicenseComputed: () => ({
    availableModules: { value: ['request', 'asset', 'change'] },
  }),
}))

vi.mock('@state/preference/helpers', () => ({
  usePreferenceComputed: () => ({
    theme: { value: 'light' },
  }),
}))

vi.mock('@/state/modulesStore', () => ({
  useModulesStore: () => ({
    getRoute: vi.fn((name, opts) => ({ name, ...opts })),
    getModuleRoute: vi.fn((mod, name, opts) => ({ name: `${mod}.${name}`, ...opts })),
  }),
}))

vi.mock('@constants', () => ({
  default: {
    ASSET_HARDWARE: 'asset_hardware',
    ASSET_SOFTWARE: 'asset_software',
    ASSET_NON_IT: 'asset_non_it',
    ASSET_CONSUMABLE: 'asset_consumable',
    ASSET: 'asset',
    CMDB: 'cmdb',
  },
}))

vi.mock('@utils/color', () => ({
  getTagStyleFromColor: vi.fn((color, theme) => ({ background: color })),
}))

vi.mock('@components/resource/resource-list-title.vue', () => ({
  default: { name: 'ResourceListTitle', template: '<div />' },
}))

vi.mock('@/filters/datetime', () => ({
  default: vi.fn((v) => `formatted-${v}`),
}))

import { shallowMount } from '@vue/test-utils'
import { createPinia, setActivePinia } from 'pinia'
import PendingApprovalItem from '../pending-approval-item.vue'

const defaultItem = {
  id: 1,
  name: 'Approval #1',
  subject: 'Approve this',
  approverId: 10,
  requesterId: 5,
  approvalRequesterName: 'John Doe',
  createdAt: 1700000000000,
  module: 'request',
}

const defaultApprovalSettings = { canApprove: true, canReject: true }

const stubs = {
  ResourceListTitle: true,
  ApproveBtn: {
    name: 'ApproveBtn',
    template: '<div><slot name="trigger" :onUpdate="() => {}" /></div>',
  },
  RejectBtn: {
    name: 'RejectBtn',
    template: '<div><slot name="trigger" :onUpdate="() => {}" /></div>',
  },
  ReferBackBtn: {
    name: 'ReferBackBtn',
    template: '<div><slot name="trigger" :onUpdate="() => {}" /></div>',
  },
  FlotoUserAvatar: true,
  MTooltip: { name: 'MTooltip', template: '<div><slot /><slot name="trigger" /></div>' },
  MButton: true,
  MIcon: true,
}

function mountComponent(item = defaultItem, approvalSettings = defaultApprovalSettings) {
  return shallowMount(PendingApprovalItem, {
    props: { item, approvalSettings },
    global: { stubs },
  })
}

describe('PendingApprovalItem', () => {
  beforeEach(() => {
    setActivePinia(createPinia())
    vi.clearAllMocks()
    // Mock getComputedStyle
    global.getComputedStyle = vi.fn(() => ({
      getPropertyValue: vi.fn(() => '#ff0000'),
    }))
  })

  it('renders without errors', () => {
    const wrapper = mountComponent()
    expect(wrapper.exists()).toBe(true)
  })

  it('component name is PendingApprovalItem', () => {
    const wrapper = mountComponent()
    expect(wrapper.vm.$options.name).toBe('PendingApprovalItem')
  })

  it('isDisabled returns false when module is in availableModules', () => {
    const wrapper = mountComponent({ ...defaultItem, module: 'request' })
    expect(wrapper.vm.isDisabled).toBe(false)
  })

  it('isDisabled returns true when module is not in availableModules', () => {
    const wrapper = mountComponent({ ...defaultItem, module: 'problem' })
    expect(wrapper.vm.isDisabled).toBe(true)
  })

  it('isDisabled maps asset_hardware to asset module', () => {
    const wrapper = mountComponent({ ...defaultItem, module: 'asset_hardware' })
    expect(wrapper.vm.isDisabled).toBe(false)
  })

  it('isDisabled maps asset_software to asset module', () => {
    const wrapper = mountComponent({ ...defaultItem, module: 'asset_software' })
    expect(wrapper.vm.isDisabled).toBe(false)
  })

  it('isDisabled maps asset_non_it to asset module', () => {
    const wrapper = mountComponent({ ...defaultItem, module: 'asset_non_it' })
    expect(wrapper.vm.isDisabled).toBe(false)
  })

  it('isDisabled maps asset_consumable to asset module', () => {
    const wrapper = mountComponent({ ...defaultItem, module: 'asset_consumable' })
    expect(wrapper.vm.isDisabled).toBe(false)
  })

  it('formatDatetime returns formatted date string', () => {
    const wrapper = mountComponent()
    const result = wrapper.vm.formatDatetime(1700000000000)
    expect(result).toBe('formatted-1700000000000')
  })

  it('emits refresh when handleRefresh is called', async () => {
    const wrapper = mountComponent()
    wrapper.vm.handleRefresh()
    await wrapper.vm.$nextTick()
    expect(wrapper.emitted('refresh')).toBeTruthy()
  })

  it('handleRefresh emits refresh exactly once', async () => {
    const wrapper = mountComponent()
    wrapper.vm.handleRefresh()
    await wrapper.vm.$nextTick()
    expect(wrapper.emitted('refresh')).toHaveLength(1)
  })

  it('errorButtonStyle returns computed style object', () => {
    const wrapper = mountComponent()
    expect(wrapper.vm.errorButtonStyle).toBeDefined()
    expect(typeof wrapper.vm.errorButtonStyle).toBe('object')
  })

  it('successButtonStyle returns computed style object', () => {
    const wrapper = mountComponent()
    expect(wrapper.vm.successButtonStyle).toBeDefined()
  })

  it('warningButtonStyle returns computed style object', () => {
    const wrapper = mountComponent()
    expect(wrapper.vm.warningButtonStyle).toBeDefined()
  })
})
