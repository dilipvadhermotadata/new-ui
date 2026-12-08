import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest'
import { shallowMount } from '@vue/test-utils'
import { createPinia, setActivePinia } from 'pinia'

const mockPush = vi.fn()
const mockGetModuleRoute = vi.fn(() => '/remote-deployment/create')
vi.mock('vue-router', () => ({
  useRouter: vi.fn(() => ({ push: mockPush })),
}))
vi.mock('@state/modulesStore', () => ({
  useModulesStore: vi.fn(() => ({ getModuleRoute: mockGetModuleRoute })),
}))
vi.mock('@constants', () => ({ default: { PATCH_REMOTE_DEPLOYMENT: 'patch_remote_deployment' } }))

import DeployAction from '../deploy-action.vue'

describe('DeployAction', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    setActivePinia(createPinia())
  })

  afterEach(() => {
    vi.useRealTimers()
  })

  const SlotRenderStub = {
    template: '<div><slot name="icon" /><slot name="message" /><slot /></div>',
  }

  const mountComponent = (props = {}, renderSlots = false) => shallowMount(DeployAction, {
    props,
    global: renderSlots ? {
      stubs: {
        FlotoConfirmModal: SlotRenderStub,
        FlotoAnchorLink: { template: '<div><slot /></div>' },
        MIcon: { template: '<i />' },
      },
    } : undefined,
  })

  it('renders without errors', () => {
    expect(mountComponent().exists()).toBe(true)
  })

  it('displayTitle defaults to deploy_patch', () => {
    const wrapper = mountComponent()
    expect(wrapper.vm.displayTitle).toBe('deploy_patch')
  })

  it('displayTitle uses title prop when provided', () => {
    const wrapper = mountComponent({ title: 'Custom Deploy' })
    expect(wrapper.vm.displayTitle).toBe('Custom Deploy')
  })

  it('triggerAction emits trigger', () => {
    const wrapper = mountComponent()
    wrapper.vm.triggerAction()
    expect(wrapper.emitted('trigger')).toBeTruthy()
  })

  it('handleConfirmAction emits done and navigates', () => {
    const wrapper = mountComponent({ patchId: 1 })
    wrapper.vm.handleConfirmAction()
    expect(wrapper.emitted('done')).toBeTruthy()
    expect(mockPush).toHaveBeenCalled()
  })

  it('triggerAction with non-install action calls handleConfirmAction directly', () => {
    const wrapper = mountComponent({ action: 'uninstall' })
    wrapper.vm.triggerAction()
    expect(wrapper.emitted('done')).toBeTruthy()
  })

  it('triggerAction with install action shows modal after 400ms timeout', () => {
    vi.useFakeTimers()
    const wrapper = mountComponent({ action: 'install' })
    wrapper.vm.triggerAction()
    expect(wrapper.vm.showModal).toBe(false)
    vi.advanceTimersByTime(400)
    expect(wrapper.vm.showModal).toBe(true)
  })

  it('triggerAction with uninstall action does not show modal', () => {
    const wrapper = mountComponent({ action: 'uninstall' })
    wrapper.vm.triggerAction()
    expect(wrapper.vm.showModal).toBe(false)
    expect(mockPush).toHaveBeenCalled()
  })

  it('handleConfirmAction deep clones patchIds when provided', () => {
    const patchIds = [1, 2, 3]
    const wrapper = mountComponent({ patchIds })
    wrapper.vm.handleConfirmAction()
    expect(mockGetModuleRoute).toHaveBeenCalledWith(
      'remote-deployment',
      'create',
      expect.objectContaining({
        state: expect.objectContaining({
          patchIds: [1, 2, 3],
        }),
      })
    )
    // Verify deep clone (not same reference)
    const callArgs = mockGetModuleRoute.mock.calls[0][2]
    expect(callArgs.state.patchIds).not.toBe(patchIds)
  })

  it('handleConfirmAction deep clones agentIds when provided', () => {
    const endpointIds = [10, 20]
    const wrapper = mountComponent({ endpointIds })
    wrapper.vm.handleConfirmAction()
    const callArgs = mockGetModuleRoute.mock.calls[0][2]
    expect(callArgs.state.endPointIds).toEqual([10, 20])
    expect(callArgs.state.endPointIds).not.toBe(endpointIds)
  })

  it('handleConfirmAction passes undefined for patchIds and agentIds when not provided', () => {
    const wrapper = mountComponent({ patchId: 5 })
    wrapper.vm.handleConfirmAction()
    const callArgs = mockGetModuleRoute.mock.calls[0][2]
    expect(callArgs.state.patchIds).toBeUndefined()
    expect(callArgs.state.endPointIds).toBeUndefined()
  })

  it('handleConfirmAction closes modal', () => {
    const wrapper = mountComponent()
    wrapper.vm.showModal = true
    wrapper.vm.handleConfirmAction()
    expect(wrapper.vm.showModal).toBe(false)
  })

  it('renders confirm modal slot content (icon and message)', () => {
    const wrapper = mountComponent({}, true)
    expect(wrapper.html()).toContain('confirm_deploy_patch')
  })
})
