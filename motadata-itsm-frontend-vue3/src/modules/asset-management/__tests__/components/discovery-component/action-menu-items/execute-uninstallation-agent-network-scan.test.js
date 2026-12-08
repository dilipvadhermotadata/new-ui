import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest'
import { shallowMount, mount } from '@vue/test-utils'
import { createPinia, setActivePinia } from 'pinia'

vi.mock('@/composables/useI18n', () => ({
  useI18n: vi.fn(() => ({ t: (k) => k, tc: (k) => k, __t: (k) => k })),
}))
vi.mock('vue-router', () => ({
  useRouter: () => ({
    push: vi.fn(),
    replace: vi.fn(),
    back: vi.fn(),
    currentRoute: { value: { params: {}, query: {}, meta: {} } },
  }),
  useRoute: () => ({ params: {}, query: {}, meta: {}, name: '' }),
}))

import ExecuteUninstallationAgentNetworkScan from '@/modules/asset-management/components/discovery-component/action-menu-items/execute-uninstallation-agent-network-scan.vue'

describe('ExecuteUninstallationAgentNetworkScan', () => {
  let wrapper

  beforeEach(() => {
    vi.clearAllMocks()
    setActivePinia(createPinia())
    wrapper = shallowMount(ExecuteUninstallationAgentNetworkScan, {
      props: { handleExecuteUninstallation: vi.fn(() => Promise.resolve()) },
      global: { plugins: [createPinia()] },
    })
  })

  it('renders without errors', () => {
    expect(wrapper.exists()).toBe(true)
  })

  it('showModal defaults to false', () => {
    expect(wrapper.vm.showModal).toBe(false)
  })

  it('triggerAction emits trigger', () => {
    wrapper.vm.triggerAction()
    expect(wrapper.emitted('trigger')).toBeTruthy()
  })

  it('handleConfirmAction calls handleExecuteUninstallation', async () => {
    const handleExecuteUninstallation = vi.fn(() => Promise.resolve())
    const w = shallowMount(ExecuteUninstallationAgentNetworkScan, {
      props: { handleExecuteUninstallation },
      global: { plugins: [createPinia()] },
    })
    await w.vm.handleConfirmAction()
    expect(handleExecuteUninstallation).toHaveBeenCalled()
  })

  it('handleConfirmAction without prop closes modal', () => {
    const w = shallowMount(ExecuteUninstallationAgentNetworkScan, {
      props: {},
      global: { plugins: [createPinia()] },
    })
    w.vm.handleConfirmAction()
    expect(w.vm.showModal).toBe(false)
  })
})

describe('ExecuteUninstallationAgentNetworkScan - modal flow', () => {
  const successSlot = vi.fn()
  const cancelSlot = vi.fn()
  const ModalStub = {
    name: 'FlotoConfirmModal',
    props: ['open', 'processing'],
    emits: ['cancel', 'confirm'],
    setup(props, { slots }) {
      return () => [
        slots.icon?.(),
        slots.message?.(),
        slots.actions?.({ processing: props.processing, success: successSlot, cancel: cancelSlot }),
      ]
    },
  }
  const TooltipStub = {
    setup:
      (_, { slots }) =>
      () => [slots.trigger?.(), slots.default?.()],
  }
  const build = (props = {}) =>
    mount(ExecuteUninstallationAgentNetworkScan, {
      props,
      global: {
        plugins: [createPinia()],
        stubs: { FlotoConfirmModal: ModalStub, MTooltip: TooltipStub },
      },
    })

  beforeEach(() => {
    vi.useFakeTimers()
    vi.clearAllMocks()
  })
  afterEach(() => {
    vi.useRealTimers()
  })

  it('renders the label and confirmation message', () => {
    const wrapper = build()
    expect(wrapper.findComponent({ name: 'FlotoAnchorLink' }).attributes('aria-label')).toBe(
      'execute_uninstallation'
    )
    expect(wrapper.text()).toContain('ask_execute_uninstallation')
  })

  it('clicking the link emits trigger and opens the modal after 400ms', async () => {
    const wrapper = build()
    wrapper.findComponent({ name: 'FlotoAnchorLink' }).vm.$emit('click')
    expect(wrapper.emitted('trigger')).toHaveLength(1)
    expect(wrapper.vm.showModal).toBe(false)
    await vi.advanceTimersByTimeAsync(400)
    expect(wrapper.vm.showModal).toBe(true)
  })

  it('cancel closes the modal', async () => {
    const wrapper = build()
    wrapper.vm.showModal = true
    wrapper.findComponent(ModalStub).vm.$emit('cancel')
    await wrapper.vm.$nextTick()
    expect(wrapper.vm.showModal).toBe(false)
  })

  it('confirm runs the handler, tracks processing and closes', async () => {
    const handler = vi.fn(() => Promise.resolve())
    const wrapper = build({ handleExecuteUninstallation: handler })
    wrapper.vm.showModal = true
    wrapper.findComponent(ModalStub).vm.$emit('confirm')
    expect(wrapper.vm.processing).toBe(true)
    expect(wrapper.emitted('done')).toHaveLength(1)
    await vi.advanceTimersByTimeAsync(0)
    expect(handler).toHaveBeenCalledWith(true)
    expect(wrapper.vm.processing).toBe(false)
    expect(wrapper.vm.showModal).toBe(false)
  })

  it('action buttons call the slot success and cancel and hide cancel while processing', async () => {
    const wrapper = build({ handleExecuteUninstallation: () => new Promise(() => {}) })
    await wrapper.find('#yes-btn').trigger('click')
    await wrapper.find('#cancel-btn').trigger('click')
    expect(successSlot).toHaveBeenCalled()
    expect(cancelSlot).toHaveBeenCalled()
    wrapper.findComponent(ModalStub).vm.$emit('confirm')
    await wrapper.vm.$nextTick()
    expect(wrapper.find('#cancel-btn').exists()).toBe(false)
  })
})
