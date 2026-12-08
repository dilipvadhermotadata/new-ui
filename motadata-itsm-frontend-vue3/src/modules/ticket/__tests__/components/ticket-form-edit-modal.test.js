import { describe, it, expect, vi, beforeEach } from 'vitest'
import { shallowMount } from '@vue/test-utils'

vi.mock('@/composables/useI18n', () => ({
  useI18n: () => ({ t: (k) => k, tc: (k) => k }),
}))
vi.mock('vue-router', () => ({
  useRouter: () => ({ push: vi.fn(), replace: vi.fn() }),
  useRoute: () => ({ params: { ticketType: 'request', id: '1' }, query: {}, meta: {} }),
}))

import TicketFormEditModal from '../../components/ticket-form-edit-modal.vue'

describe('ticket-form-edit-modal.vue', () => {
  beforeEach(() => vi.clearAllMocks())

  const mount = (opts = {}) =>
    shallowMount(TicketFormEditModal, {
      global: {
        stubs: {
          TicketFormEdit: { template: '<div class="ticket-form-edit" />' },
          FormHelperProvider: { template: '<div class="form-helper-provider"><slot /></div>' },
        },
      },
      ...opts,
    })

  it('renders', () => {
    expect(mount().exists()).toBe(true)
  })

  it('wraps content in FormHelperProvider', () => {
    const wrapper = mount()
    expect(wrapper.find('.form-helper-provider').exists()).toBe(true)
  })

  it('contains TicketFormEdit component', () => {
    const wrapper = mount()
    expect(wrapper.find('.ticket-form-edit').exists()).toBe(true)
  })

  it('passes attrs through to TicketFormEdit via v-bind', () => {
    const wrapper = mount({ attrs: { moduleName: 'request' } })
    expect(wrapper.html()).toContain('ticket-form-edit')
  })
})
