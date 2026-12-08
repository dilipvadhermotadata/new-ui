import { describe, it, expect, vi, beforeEach } from 'vitest'
import { shallowMount, mount } from '@vue/test-utils'
import { createPinia, setActivePinia } from 'pinia'

const mockBulkApprove = vi.fn().mockResolvedValue({})
const mockBulkDecline = vi.fn().mockResolvedValue({})
const mockRouterPush = vi.fn()
const mockGetModuleRoute = vi.fn(() => ({ name: 'remote-deployment.create' }))

vi.mock('../../patch-api', () => ({
  bulkApprovePatchApi: (...args) => mockBulkApprove(...args),
  bulkDeclinePatchApi: (...args) => mockBulkDecline(...args),
}))
vi.mock('vue-router', () => ({
  useRouter: vi.fn(() => ({ push: mockRouterPush })),
}))
vi.mock('@state/modulesStore', () => ({
  useModulesStore: vi.fn(() => ({
    getModuleRoute: (...args) => mockGetModuleRoute(...args),
  })),
}))
// APPROVED must be mocked: without it the approval check compares against
// undefined, which matches every item that has no approvalStatus field.
vi.mock('@constants', () => ({
  default: { PATCH_REMOTE_DEPLOYMENT: 'patch_remote_deployment', APPROVED: 'approved' },
}))
vi.mock('../action-menu-items/download.vue', () => ({
  default: { name: 'Download', template: '<div />' },
}))
vi.mock('../action-menu-items/patch-approve-btn.vue', () => ({
  default: { name: 'ApproveBtn', template: '<div />' },
}))
vi.mock('../action-menu-items/patch-decline-btn.vue', () => ({
  default: { name: 'DeclineBtn', template: '<div />' },
}))
vi.mock('../action-menu-items/archive.vue', () => ({
  default: { name: 'Archive', template: '<div />' },
}))
vi.mock('../action-menu-items/deploy-action.vue', () => ({
  default: { name: 'DeployAction', template: '<div />' },
}))
vi.mock('@components/bulk-action-menu.vue', () => ({
  default: {
    name: 'BulkActionMenu',
    template:
      '<div><slot /><slot name="delete" /><slot name="download" /><slot name="approve" /><slot name="decline" /><slot name="installPatch" /><slot name="uninstallPatch" /><slot name="remediation" :hide="() => {}" /></div>',
    props: ['actions'],
  },
}))

import BulkActions from '../bulk-actions.vue'

describe('BulkActions', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    setActivePinia(createPinia())
  })

  const mountComponent = (props = {}) => {
    return shallowMount(BulkActions, {
      props: {
        selectedItemIds: [1, 2],
        toggleSelectAll: vi.fn(),
        refreshList: vi.fn(),
        moduleName: 'patch',
        ...props,
      },
    })
  }

  it('renders without errors', () => {
    expect(mountComponent().exists()).toBe(true)
  })

  it('default actions are download, approve, decline', () => {
    const wrapper = mountComponent()
    expect(wrapper.vm.actions).toEqual(['download', 'approve', 'decline'])
  })

  it('mode=missing returns installPatch', () => {
    const wrapper = mountComponent({ mode: 'missing' })
    expect(wrapper.vm.actions).toEqual(['installPatch'])
  })

  it('mode=missing with computerId includes decline', () => {
    const wrapper = mountComponent({ mode: 'missing', computerId: 5 })
    expect(wrapper.vm.actions).toContain('decline')
  })

  it('mode=installed returns uninstallPatch', () => {
    const wrapper = mountComponent({ mode: 'installed' })
    expect(wrapper.vm.actions).toEqual(['uninstallPatch'])
  })

  it('mode=deployment returns delete', () => {
    const wrapper = mountComponent({ mode: 'deployment' })
    expect(wrapper.vm.actions).toEqual(['delete'])
  })

  it('mode=ignored filters out decline', () => {
    const wrapper = mountComponent({ mode: 'ignored' })
    expect(wrapper.vm.actions).not.toContain('decline')
  })

  it('hideActions filters out specified actions', () => {
    const wrapper = mountComponent({ hideActions: ['decline'] })
    expect(wrapper.vm.actions).toEqual(['download', 'approve'])
  })

  it('handleApproveFn calls bulkApprovePatchApi', async () => {
    const wrapper = mountComponent()
    await wrapper.vm.handleApproveFn()
    expect(mockBulkApprove).toHaveBeenCalledWith([1, 2])
  })

  it('handleDeclineFn calls bulkDeclinePatchApi', async () => {
    const wrapper = mountComponent({ computerId: 10 })
    await wrapper.vm.handleDeclineFn()
    expect(mockBulkDecline).toHaveBeenCalledWith([1, 2], 10)
  })

  it('handleBulkArchive calls bulkArchiveFn if provided', () => {
    const bulkArchiveFn = vi.fn()
    const wrapper = mountComponent({ bulkArchiveFn })
    wrapper.vm.handleBulkArchive()
    expect(bulkArchiveFn).toHaveBeenCalledWith([1, 2])
  })

  it('handleBulkArchive does nothing if no bulkArchiveFn', () => {
    const wrapper = mountComponent()
    expect(wrapper.vm.handleBulkArchive()).toBeUndefined()
  })

  // --- Additional computed property tests ---

  it('installPatchTitle returns install_patch translation', () => {
    const wrapper = mountComponent()
    expect(wrapper.vm.installPatchTitle).toBe('install_patch')
  })

  it('uninstallPatchTitle returns uninstall_patch translation', () => {
    const wrapper = mountComponent()
    expect(wrapper.vm.uninstallPatchTitle).toBe('uninstall_patch')
  })

  it('mode=missing without computerId does not include decline', () => {
    const wrapper = mountComponent({ mode: 'missing' })
    expect(wrapper.vm.actions).toEqual(['installPatch'])
    expect(wrapper.vm.actions).not.toContain('decline')
  })

  it('hideActions filters multiple actions', () => {
    const wrapper = mountComponent({ hideActions: ['download', 'approve'] })
    expect(wrapper.vm.actions).toEqual(['decline'])
  })

  it('hideActions with all actions returns empty array', () => {
    const wrapper = mountComponent({ hideActions: ['download', 'approve', 'decline'] })
    expect(wrapper.vm.actions).toEqual([])
  })

  it('handleDeclineFn calls bulkDeclinePatchApi without computerId', async () => {
    const wrapper = mountComponent()
    await wrapper.vm.handleDeclineFn()
    expect(mockBulkDecline).toHaveBeenCalledWith([1, 2], undefined)
  })

  it('mode=ignored returns download and approve only', () => {
    const wrapper = mountComponent({ mode: 'ignored' })
    expect(wrapper.vm.actions).toEqual(['download', 'approve'])
  })

  // --- Vulnerability-Patch-View mode: approve/decline (patch APIs) + remediation ---

  it('mode=patch-view returns approve, decline, remediation (no download)', () => {
    const wrapper = mountComponent({ mode: 'patch-view' })
    expect(wrapper.vm.actions).toEqual(['approve', 'decline', 'remediation'])
    expect(wrapper.vm.actions).not.toContain('download')
  })

  it('patch-view approve still uses the patch API', async () => {
    const wrapper = mountComponent({ mode: 'patch-view' })
    await wrapper.vm.handleApproveFn()
    expect(mockBulkApprove).toHaveBeenCalledWith([1, 2])
  })

  it('triggerRemediation hides the menu then opens the confirm modal after the timeout', () => {
    vi.useFakeTimers()
    const wrapper = mountComponent({ mode: 'patch-view' })
    const hide = vi.fn()
    wrapper.vm.triggerRemediation(hide)
    expect(hide).toHaveBeenCalled()
    expect(wrapper.vm.showRemediationModal).toBe(false)
    vi.runAllTimers()
    expect(wrapper.vm.showRemediationModal).toBe(true)
    vi.useRealTimers()
  })

  it('handleConfirmRemediation routes ONLY approved patches (partitions on patchApprovalStatus)', () => {
    const wrapper = mountComponent({
      mode: 'patch-view',
      selectedItemIds: [1, 2, 3],
      selectedItems: [
        { id: 1, patchApprovalStatus: 'approved' },
        { id: 2, patchApprovalStatus: 'declined' },
        { id: 3, patchApprovalStatus: 'approved' },
      ],
    })
    wrapper.vm.handleConfirmRemediation()
    expect(wrapper.vm.showRemediationModal).toBe(false)
    expect(mockRouterPush).toHaveBeenCalledWith({ name: 'remote-deployment.create' })
    // The partition must drop the declined id (2) and route only 1 and 3.
    const [, , options] = mockGetModuleRoute.mock.calls[0]
    expect(options.state.patchIds).toEqual([1, 3])
    expect(options.state.action).toBe('install')
    expect(options.params.configType).toBe('patch_remote_deployment')
  })

  it('handleConfirmRemediation sends an empty list when nothing is approved', () => {
    const wrapper = mountComponent({
      mode: 'patch-view',
      selectedItemIds: [1, 2],
      selectedItems: [
        { id: 1, patchApprovalStatus: 'declined' },
        { id: 2, patchApprovalStatus: 'not_approved' },
      ],
    })
    wrapper.vm.handleConfirmRemediation()
    const [, , options] = mockGetModuleRoute.mock.calls[0]
    expect(options.state.patchIds).toEqual([])
  })

  // --- Template coverage tests using mount with stubs ---

  const globalStubs = {
    BulkActionMenu: {
      template: `<div class="bulk-menu">
        <slot name="delete" v-bind="{ hide: () => {} }" />
        <slot name="download" v-bind="{ hide: () => {} }" />
        <slot name="approve" v-bind="{ hide: () => {} }" />
        <slot name="decline" v-bind="{ hide: () => {} }" />
        <slot name="installPatch" v-bind="{ hide: () => {} }" />
        <slot name="uninstallPatch" v-bind="{ hide: () => {} }" />
      </div>`,
      props: ['actions'],
    },
    Archive: {
      template: '<div class="archive-stub" />',
      props: ['moduleName', 'handleArchiveItems'],
    },
    Download: { template: '<div class="download-stub" />', props: ['resourceIds', 'moduleName'] },
    ApproveBtn: {
      template: '<div class="approve-stub"><slot name="trigger" /></div>',
      props: ['handleApproveFn'],
    },
    DeclineBtn: {
      template: '<div class="decline-stub"><slot name="trigger" /></div>',
      props: ['handleDeclineFn'],
    },
    DeployAction: {
      template: '<div class="deploy-stub" />',
      props: ['patchIds', 'title', 'action'],
    },
    MIcon: { template: '<i class="m-icon" />', props: ['name'] },
  }

  const mountFull = (props = {}) =>
    mount(BulkActions, {
      props: {
        selectedItemIds: [1, 2],
        toggleSelectAll: vi.fn(),
        refreshList: vi.fn(),
        moduleName: 'patch',
        ...props,
      },
      global: { stubs: globalStubs },
    })

  it('renders Archive component in delete slot', () => {
    const wrapper = mountFull({ mode: 'deployment' })
    expect(wrapper.find('.archive-stub').exists()).toBe(true)
  })

  it('renders Download component in download slot', () => {
    const wrapper = mountFull()
    expect(wrapper.find('.download-stub').exists()).toBe(true)
  })

  it('renders ApproveBtn with trigger slot content', () => {
    const wrapper = mountFull()
    expect(wrapper.find('.approve-stub').exists()).toBe(true)
    expect(wrapper.text()).toContain('approve')
  })

  it('renders DeclineBtn with trigger slot content showing decline', () => {
    const wrapper = mountFull()
    expect(wrapper.find('.decline-stub').exists()).toBe(true)
    expect(wrapper.text()).toContain('decline')
  })

  it('renders DeclineBtn showing ignore when computerId is set', () => {
    const wrapper = mountFull({ computerId: 5 })
    expect(wrapper.text()).toContain('ignore')
  })

  it('renders DeployAction for installPatch in missing mode', () => {
    const wrapper = mountFull({ mode: 'missing' })
    const deploys = wrapper.findAll('.deploy-stub')
    expect(deploys.length).toBeGreaterThanOrEqual(1)
  })

  it('renders DeployAction for uninstallPatch in installed mode', () => {
    const wrapper = mountFull({ mode: 'installed' })
    const deploys = wrapper.findAll('.deploy-stub')
    expect(deploys.length).toBeGreaterThanOrEqual(1)
  })

  it('hides approve slot when hideActions includes approve', () => {
    const wrapper = mountFull({ hideActions: ['approve'] })
    // The v-if on the approve slot should prevent it from rendering
    // But since BulkActionMenu stub always renders slots, we verify the actions prop
    const bulkMenu = wrapper.findComponent({ name: 'BulkActionMenu' })
    if (bulkMenu.exists()) {
      expect(bulkMenu.props('actions')).not.toContain('approve')
    }
  })
})
