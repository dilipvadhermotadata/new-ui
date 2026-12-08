/**
 * @testType Component
 * @covers src/modules/patch-management/views/patch-administration.vue
 * @description Tests the PatchAdministration settings view including tab switching across patch
 * repository, deployment notifications, audit, file server, access controls, and application updates.
 */
import { describe, it, expect, vi, beforeEach } from 'vitest'
import { shallowMount, mount, flushPromises } from '@vue/test-utils'
import { h } from 'vue'

const { mockPush } = vi.hoisted(() => ({ mockPush: vi.fn() }))

const { mockRoute } = vi.hoisted(() => ({ mockRoute: { query: {} } }))

vi.mock('vue-router', async (importOriginal) => ({
  ...(await importOriginal()),
  useRoute: () => mockRoute,
  useRouter: () => ({ push: mockPush, replace: vi.fn(), go: vi.fn(), back: vi.fn() }),
}))

vi.mock('@/composables/useI18n', () => ({
  useI18n: () => ({
    t: (key) => key,
    tc: (key) => key,
  }),
}))

vi.mock('../../components/patch-settings/patch-repository.vue', () => ({
  default: { name: 'PatchRepository', template: '<div />' },
}))
vi.mock('../../components/patch-settings/deployment-notifications.vue', () => ({
  default: { name: 'DeploymentNotifications', template: '<div />' },
}))
vi.mock('../../components/patch-settings/patch-audit.vue', () => ({
  default: { name: 'PatchAudit', template: '<div />' },
}))
vi.mock('../../components/patch-settings/file-server.vue', () => ({
  default: { name: 'FileServer', template: '<div />' },
}))
vi.mock('../access-controls.vue', () => ({
  default: { name: 'AccessControls', template: '<div />' },
}))
vi.mock('../../components/patch-settings/application-updates.vue', () => ({
  default: { name: 'ApplicationUpdates', template: '<div />' },
}))
vi.mock('../../components/patch-settings/patch-control.vue', () => ({
  default: { name: 'PatchControl', template: '<div />', props: ['saveFn', 'defaultValue'] },
}))
vi.mock('../../components/patch-settings/os-vendor-patches.vue', () => ({
  default: { name: 'OsVendorPatches', template: '<div />' },
}))

vi.mock('../../patch-management-api', () => ({
  getPatchApprovalPolicyApi: vi.fn().mockResolvedValue({ approvalType: 'pre_approved' }),
  updatePatchApprovalPolicyApi: vi.fn().mockResolvedValue({ approvalType: 'manual' }),
}))

import PatchAdministration from '../patch-administration.vue'
import { getPatchApprovalPolicyApi, updatePatchApprovalPolicyApi } from '../../patch-management-api'

describe('PatchAdministration View', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    mockRoute.query = {}
  })

  it('renders without errors', () => {
    expect(shallowMount(PatchAdministration).exists()).toBe(true)
  })

  it('defaults to patch_repository tab', () => {
    expect(shallowMount(PatchAdministration).vm.currentTab).toBe('patch_repository')
  })

  it('fetches patch approval policy on created', () => {
    shallowMount(PatchAdministration)
    expect(getPatchApprovalPolicyApi).toHaveBeenCalled()
  })

  // handleNavigate must drive the ?tab= query (not just the local ref) so the left
  // admin sidebar — which highlights off that query — stays in sync on a jump.
  it('handleNavigate routes to the target tab query', () => {
    const wrapper = shallowMount(PatchAdministration)
    wrapper.vm.handleNavigate('file_server')
    expect(mockPush).toHaveBeenCalledWith({ query: { tab: 'file_server' } })
  })

  // The tab components no longer render their own header; the active tab's title/
  // description is pushed into the single admin shell header via setAdminPageHeader.
  it('pushes the active tab header into the admin shell header on mount', () => {
    const setHeader = vi.fn()
    shallowMount(PatchAdministration, {
      global: { provide: { setAdminPageHeader: setHeader } },
    })
    expect(setHeader).toHaveBeenCalledWith({
      title: 'patch_repository',
      description: 'patch_repository_description',
    })
  })

  it('updates the admin shell header when the active tab changes', async () => {
    const setHeader = vi.fn()
    const wrapper = shallowMount(PatchAdministration, {
      global: { provide: { setAdminPageHeader: setHeader } },
    })
    wrapper.vm.currentTab = 'file_server'
    await flushPromises()
    expect(setHeader).toHaveBeenLastCalledWith({
      title: 'file_server',
      description: 'configure_file_server_settings',
    })
  })

  it('pushes the application updates header for its tab', async () => {
    const setHeader = vi.fn()
    const wrapper = shallowMount(PatchAdministration, {
      global: { provide: { setAdminPageHeader: setHeader } },
    })
    wrapper.vm.currentTab = 'application_updates'
    await flushPromises()
    expect(setHeader).toHaveBeenLastCalledWith({
      title: 'application_updates',
      description: 'configuration_application_updates',
    })
  })

  // TFS-47564 folded the Microsoft Office tab into the Application Updates drawer.
  it('no longer has a Microsoft Office updates tab', () => {
    const wrapper = shallowMount(PatchAdministration)
    expect(wrapper.html()).not.toContain('microsoft_office_updates')
  })

  it('saveApprovalPolicy calls update API', async () => {
    const wrapper = shallowMount(PatchAdministration)
    await wrapper.vm.saveApprovalPolicy({ approvalType: 'manual' })
    expect(updatePatchApprovalPolicyApi).toHaveBeenCalledWith({ approvalType: 'manual' })
  })

  it('stores fetched approval policy data', async () => {
    const wrapper = shallowMount(PatchAdministration)
    await flushPromises()
    expect(wrapper.vm.approvalPolicyData.approvalType).toBe('pre_approved')
  })

  it('saveApprovalPolicy updates local data with API response', async () => {
    const wrapper = shallowMount(PatchAdministration)
    await flushPromises()
    await wrapper.vm.saveApprovalPolicy({ approvalType: 'manual' })
    expect(wrapper.vm.approvalPolicyData.approvalType).toBe('manual')
  })

  it('getPatchApprovalPolicy is called during component creation', async () => {
    shallowMount(PatchAdministration)
    await flushPromises()
    expect(getPatchApprovalPolicyApi).toHaveBeenCalledTimes(1)
  })

  it('starts on the tab named in the route query', () => {
    mockRoute.query = { tab: 'file_server' }
    expect(shallowMount(PatchAdministration).vm.currentTab).toBe('file_server')
  })

  it('handleNavigate does nothing when already on the target tab', () => {
    mockRoute.query = { tab: 'file_server' }
    shallowMount(PatchAdministration).vm.handleNavigate('file_server')
    expect(mockPush).not.toHaveBeenCalled()
  })

  it('handleNavigate keeps other query params', () => {
    mockRoute.query = { tab: 'patch_audit', foo: 'bar' }
    shallowMount(PatchAdministration).vm.handleNavigate('file_server')
    expect(mockPush).toHaveBeenCalledWith({ query: { tab: 'file_server', foo: 'bar' } })
  })

  describe('tab panes', () => {
    const TabStub = {
      name: 'MTab',
      props: ['activeKey'],
      setup:
        (_, { slots }) =>
        () =>
          h('div', slots.default?.()),
    }
    const PaneStub = {
      name: 'MTabPane',
      props: ['tab'],
      setup:
        (_, { slots }) =>
        () =>
          h('section', slots.default?.()),
    }
    const mountTab = (tab) => {
      mockRoute.query = { tab }
      return mount(PatchAdministration, {
        global: {
          stubs: {
            AdminPage: { name: 'AdminPage', template: '<div><slot /></div>' },
            MTab: TabStub,
            MTabPane: PaneStub,
          },
        },
      })
    }

    it('renders the lazily mounted tab only when it is active', () => {
      const wrapper = mountTab('file_server')
      expect(wrapper.findComponent({ name: 'FileServer' }).exists()).toBe(true)
      expect(wrapper.findComponent({ name: 'PatchControl' }).exists()).toBe(false)
    })

    it('passes the approval policy and save function to patch control', async () => {
      const wrapper = mountTab('patch_control')
      await flushPromises()
      const control = wrapper.findComponent({ name: 'PatchControl' })
      expect(control.props('defaultValue')).toEqual({ approvalType: 'pre_approved' })
      await control.props('saveFn')({ approvalType: 'manual' })
      expect(updatePatchApprovalPolicyApi).toHaveBeenCalledWith({ approvalType: 'manual' })
    })

    it('navigates when patch repository or file server emit navigate', () => {
      mountTab('patch_repository')
        .findComponent({ name: 'PatchRepository' })
        .vm.$emit('navigate', 'file_server')
      expect(mockPush).toHaveBeenCalledWith({ query: { tab: 'file_server' } })
      mockPush.mockClear()
      mountTab('file_server')
        .findComponent({ name: 'FileServer' })
        .vm.$emit('navigate', 'patch_audit')
      expect(mockPush).toHaveBeenCalledWith({ query: { tab: 'patch_audit' } })
    })

    it('renders os vendor and audit tabs when active', () => {
      expect(
        mountTab('os_vendor_patches').findComponent({ name: 'OsVendorPatches' }).exists()
      ).toBe(true)
      expect(mountTab('patch_audit').findComponent({ name: 'PatchAudit' }).exists()).toBe(true)
    })
  })
})
