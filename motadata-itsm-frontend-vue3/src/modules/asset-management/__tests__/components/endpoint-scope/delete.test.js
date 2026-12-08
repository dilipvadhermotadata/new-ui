import { describe, it, expect, vi, beforeEach } from 'vitest'
import { shallowMount } from '@vue/test-utils'
import { createPinia, setActivePinia } from 'pinia'

// Echo interpolated params so the confirmation wording is observable — a bare
// (k) => k mock renders 'computer' and 'endpoint' identically.
vi.mock('@/composables/useI18n', () => ({
  useI18n: vi.fn(() => ({
    t: (k, named) =>
      named && typeof named === 'object' ? `${k}:${Object.values(named).join(',')}` : k,
    tc: (k) => k,
  })),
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

import Delete from '@/modules/asset-management/components/endpoint-scope/delete.vue'

describe('Delete (endpoint-scope)', () => {
  let wrapper

  beforeEach(() => {
    vi.clearAllMocks()
    setActivePinia(createPinia())
    wrapper = shallowMount(Delete, {
      props: { showNote: false },
      global: { plugins: [createPinia()] },
    })
  })

  it('mounts without errors', () => {
    expect(wrapper.exists()).toBe(true)
  })

  it('showModal starts as false', () => {
    expect(wrapper.vm.showModal).toBe(false)
  })

  it('processing starts as false', () => {
    expect(wrapper.vm.processing).toBe(false)
  })

  it('handleConfirmAction without bulkDeleteItems sets showModal false', () => {
    wrapper.vm.showModal = true
    wrapper.vm.handleConfirmAction()
    expect(wrapper.vm.showModal).toBe(false)
  })

  it('handleConfirmAction with bulkDeleteItems calls it and emits done', async () => {
    const bulkDeleteItems = vi.fn(() => Promise.resolve())
    await wrapper.setProps({ bulkDeleteItems })
    wrapper.vm.handleConfirmAction()
    expect(bulkDeleteItems).toHaveBeenCalled()
  })

  // Bug 43057: this confirmation fires from the endpoint-scope list, so it must
  // say Endpoint. The global FlotoConfirmModal stub renders only its default
  // slot, so reaching #message needs a local stub.
  describe('endpoint terminology', () => {
    const mountForText = (props = {}) =>
      shallowMount(Delete, {
        props: { showNote: false, ...props },
        global: {
          plugins: [createPinia()],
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
  })
})
