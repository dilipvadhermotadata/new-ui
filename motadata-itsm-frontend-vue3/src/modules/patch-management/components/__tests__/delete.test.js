/**
 * @testType Component
 * @covers src/modules/patch-management/components/delete.vue
 * @description Tests rendering, prop validation, confirmation dialog trigger, and delete action callback behavior for the Delete component.
 */
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest'
import { shallowMount } from '@vue/test-utils'

// Echo interpolated params so the confirmation wording is observable — a bare
// (key) => key mock renders 'computer' and 'endpoint' identically.
vi.mock('@/composables/useI18n', () => ({
  useI18n: () => ({
    t: (key, named) =>
      named && typeof named === 'object' ? `${key}:${Object.values(named).join(',')}` : key,
    tc: (key) => key,
    __t: (key) => key,
    __tc: (key) => key,
  }),
}))

import DeleteComponent from '../delete.vue'

describe('Delete Component', () => {
  let wrapper

  const createWrapper = (props = {}) => {
    return shallowMount(DeleteComponent, {
      props: {
        ...props,
      },
    })
  }

  beforeEach(() => {
    vi.clearAllMocks()
    vi.useFakeTimers()
  })

  afterEach(() => {
    vi.useRealTimers()
  })

  it('renders without errors', () => {
    wrapper = createWrapper()
    expect(wrapper.exists()).toBe(true)
  })

  it('shows remove text', () => {
    wrapper = createWrapper()
    expect(wrapper.text()).toContain('remove')
  })

  it('emits trigger event when triggerAction is called', async () => {
    wrapper = createWrapper()
    wrapper.vm.triggerAction()
    expect(wrapper.emitted('trigger')).toHaveLength(1)
  })

  it('shows modal after delay when triggered', async () => {
    wrapper = createWrapper()
    wrapper.vm.triggerAction()
    expect(wrapper.vm.showModal).toBe(false)
    vi.advanceTimersByTime(400)
    expect(wrapper.vm.showModal).toBe(true)
  })

  it('emits done event when confirmed', async () => {
    wrapper = createWrapper()
    wrapper.vm.showModal = true
    wrapper.vm.handleConfirmAction()
    expect(wrapper.emitted('done')).toHaveLength(1)
  })

  it('calls bulkDeleteItems when provided and confirmed', async () => {
    const bulkDeleteItems = vi.fn().mockResolvedValue({})
    wrapper = createWrapper({ bulkDeleteItems })
    wrapper.vm.showModal = true
    wrapper.vm.handleConfirmAction()
    expect(bulkDeleteItems).toHaveBeenCalled()
  })

  it('hides modal when bulkDeleteItems is not provided', () => {
    wrapper = createWrapper()
    wrapper.vm.showModal = true
    wrapper.vm.handleConfirmAction()
    expect(wrapper.vm.showModal).toBe(false)
  })

  it('accepts showNote prop', () => {
    wrapper = createWrapper({ showNote: true })
    expect(wrapper.props('showNote')).toBe(true)
  })

  it('defaults showNote to false', () => {
    wrapper = createWrapper()
    expect(wrapper.props('showNote')).toBe(false)
  })

  // Bug 43057: this confirmation fires from patch-management endpoint lists, so
  // it must say Endpoint. The global FlotoConfirmModal stub renders only its
  // default slot, so reaching #message needs a local stub.
  describe('endpoint terminology', () => {
    const mountForText = (props = {}) =>
      shallowMount(DeleteComponent, {
        props,
        global: {
          stubs: {
            FlotoConfirmModal: {
              name: 'FlotoConfirmModal',
              template: '<div class="stub-FlotoConfirmModal"><slot name="message" /></div>',
            },
          },
        },
      })

    it('words the removal confirmation with endpoint, not computer', () => {
      expect(mountForText().text()).toContain('confirm_remove_item:endpoint')
      expect(mountForText().text()).not.toContain('confirm_remove_item:computer')
    })

    it('still renders the scope note alongside the endpoint wording', () => {
      const text = mountForText({ showNote: true }).text()
      expect(text).toContain('confirm_remove_item:endpoint')
      expect(text).toContain('remove_computer_from_endpoint_scope')
    })

    it('omits the scope note by default', () => {
      expect(mountForText().text()).not.toContain('remove_computer_from_endpoint_scope')
    })
  })
})
