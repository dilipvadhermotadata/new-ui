import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest'
import { shallowMount } from '@vue/test-utils'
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

import ExecuteInstallationAgentNetworkScan from '@/modules/asset-management/components/discovery-component/action-menu-items/execute-installation-agent-network-scan.vue'

describe('ExecuteInstallationAgentNetworkScan', () => {
  let wrapper

  beforeEach(() => {
    vi.clearAllMocks()
    setActivePinia(createPinia())
    wrapper = shallowMount(ExecuteInstallationAgentNetworkScan, {
      props: { handleExecuteInstallation: vi.fn(() => Promise.resolve()) },
      global: { plugins: [createPinia()] },
    })
  })

  it('renders without errors', () => {
    expect(wrapper.exists()).toBe(true)
  })

  it('showModal defaults to false', () => {
    expect(wrapper.vm.showModal).toBe(false)
  })

  it('processing defaults to false', () => {
    expect(wrapper.vm.processing).toBe(false)
  })

  it('triggerAction emits trigger', () => {
    wrapper.vm.triggerAction()
    expect(wrapper.emitted('trigger')).toBeTruthy()
  })

  it('handleConfirmAction calls handleExecuteInstallation and emits done', async () => {
    const handleExecuteInstallation = vi.fn(() => Promise.resolve())
    const w = shallowMount(ExecuteInstallationAgentNetworkScan, {
      props: { handleExecuteInstallation },
      global: { plugins: [createPinia()] },
    })
    await w.vm.handleConfirmAction()
    expect(handleExecuteInstallation).toHaveBeenCalled()
    expect(w.emitted('done')).toBeTruthy()
  })
})

import { mount, flushPromises } from '@vue/test-utils'

describe('ExecuteInstallationAgentNetworkScan interactions', () => {
  const Confirm = {
    name: 'FlotoConfirmModal',
    props: ['open', 'processing'],
    emits: ['cancel', 'confirm'],
    template:
      '<div><slot name="message" /><slot name="actions" :processing="processing" :success="() => $emit(\'confirm\')" :cancel="() => $emit(\'cancel\')" /></div>',
  }
  const mountIt = (props = {}) =>
    mount(ExecuteInstallationAgentNetworkScan, {
      props,
      global: {
        stubs: {
          FlotoAnchorLink: {
            emits: ['click'],
            template: '<a @click="$emit(\'click\')"><slot /></a>',
          },
          MTooltip: { template: '<div><slot name="trigger" /><slot /></div>' },
          FlotoConfirmModal: Confirm,
          MButton: {
            emits: ['click'],
            template: '<button @click="$emit(\'click\', $event)"><slot /></button>',
          },
        },
      },
    })

  beforeEach(() => vi.useFakeTimers())
  afterEach(() => vi.useRealTimers())

  it('click emits trigger then opens the modal after delay', async () => {
    const w = mountIt()
    await w.find('a').trigger('click')
    expect(w.emitted('trigger')).toHaveLength(1)
    expect(w.findComponent(Confirm).props('open')).toBe(false)
    vi.advanceTimersByTime(400)
    await w.vm.$nextTick()
    expect(w.findComponent(Confirm).props('open')).toBe(true)
  })

  it('yes button runs handler, shows processing, then closes', async () => {
    let resolve
    const handler = vi.fn(() => new Promise((r) => (resolve = r)))
    const w = mountIt({ handleExecuteInstallation: handler })
    w.vm.showModal = true
    await w.find('#yes-btn').trigger('click')
    expect(handler).toHaveBeenCalledWith(true)
    expect(w.emitted('done')).toHaveLength(1)
    expect(w.vm.processing).toBe(true)
    expect(w.find('#cancel-btn').exists()).toBe(false)
    resolve()
    await flushPromises()
    expect(w.vm.processing).toBe(false)
    expect(w.vm.showModal).toBe(false)
  })

  it('without handler confirm just closes the modal', async () => {
    const w = mountIt()
    w.vm.showModal = true
    await w.find('#yes-btn').trigger('click')
    expect(w.emitted('done')).toHaveLength(1)
    expect(w.vm.showModal).toBe(false)
  })

  it('cancel button closes modal', async () => {
    const w = mountIt()
    w.vm.showModal = true
    await w.find('#cancel-btn').trigger('click')
    expect(w.vm.showModal).toBe(false)
  })
})
