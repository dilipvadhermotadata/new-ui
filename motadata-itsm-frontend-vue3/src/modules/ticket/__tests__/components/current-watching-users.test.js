import { describe, it, expect, vi, beforeEach } from 'vitest'
import { shallowMount } from '@vue/test-utils'

vi.mock('@/composables/useI18n', () => ({
  useI18n: () => ({ t: (k) => k, tc: (k) => k }),
}))
vi.mock('vue-router', () => ({
  useRouter: () => ({ push: vi.fn(), replace: vi.fn() }),
  useRoute: () => ({ params: { ticketType: 'request', id: '1' }, query: {}, meta: {} }),
}))
vi.mock('@/state/technician', () => ({
  useTechnicianComputed: () => ({
    technicianOptions: {
      value: [
        { id: 1, name: 'John', avatar: '' },
        { id: 2, name: 'Jane', avatar: '' },
        { id: 3, name: 'Bob', avatar: '' },
        { id: 4, name: 'Alice', avatar: '' },
        { id: 5, name: 'Eve', avatar: '' },
      ],
    },
  }),
}))

import CurrentWatchingUsers from '../../components/current-watching-users.vue'

describe('current-watching-users.vue', () => {
  beforeEach(() => vi.clearAllMocks())

  const mount = (props = {}) =>
    shallowMount(CurrentWatchingUsers, { props: { userIds: [], ...props } })

  it('renders', () => {
    expect(mount().exists()).toBe(true)
  })

  it('resolves users from technician options', () => {
    const wrapper = mount({ userIds: [1, 2] })
    expect(wrapper.vm.resolvedUsers).toHaveLength(2)
  })

  it('countUsers returns max 4 items', () => {
    const wrapper = mount({ userIds: [1, 2, 3, 4, 5] })
    expect(wrapper.vm.countUsers).toHaveLength(4)
  })

  it('handles empty userIds', () => {
    const wrapper = mount({ userIds: [] })
    expect(wrapper.vm.resolvedUsers).toHaveLength(0)
  })

  it('shows dropdown picker when more than 4 users', () => {
    const wrapper = mount({ userIds: [1, 2, 3, 4, 5] })
    expect(wrapper.find('.stub-FlotoDropdownPicker').exists()).toBe(true)
  })
})
