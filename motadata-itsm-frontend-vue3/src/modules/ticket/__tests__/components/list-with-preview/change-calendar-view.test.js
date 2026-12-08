import { describe, it, expect, vi, beforeEach } from 'vitest'
import { shallowMount } from '@vue/test-utils'

vi.mock('@/composables/useI18n', () => ({
  useI18n: () => ({ t: (k) => k, tc: (k) => k }),
}))
vi.mock('vue-router', () => ({
  useRouter: () => ({ push: vi.fn(), replace: vi.fn(), resolve: vi.fn(() => ({ href: '/test' })) }),
  useRoute: () => ({ params: { ticketType: 'change', id: '1' }, query: {}, meta: {} }),
}))
vi.mock('@/state/auth/helpers', () => ({
  useAuthComputed: () => ({
    isPortalLogin: { value: false },
  }),
}))
vi.mock('@/state/change-type/helpers', () => ({
  useChangeTypeComputed: () => ({
    changeTypeOptions: { value: [{ id: 1, text: 'Standard' }] },
    isChangeTypeLoaded: { value: true },
    changeTypeColorsMap: { value: { 1: '#ff0000' } },
  }),
  useChangeTypeMethods: () => ({
    fetchChangeTypes: vi.fn(),
  }),
}))
vi.mock('@/components/full-calendar/event-utils', () => ({
  initialEventAdapter: vi.fn((items) => items),
}))
vi.mock('@/utils/date', () => ({
  formatDateTime: vi.fn((v) => String(v)),
}))
vi.mock('@/filters/timeago', () => ({
  default: vi.fn(() => '1 hour ago'),
}))
vi.mock('@/constants', () => ({
  default: { CHANGE: 'change' },
}))
vi.mock('@/modules', () => ({
  default: {
    getModuleRoute: vi.fn(() => ({ name: 'ticket.view' })),
  },
}))

import ChangeCalendarView from '../../../components/list-with-preview/change-calendar-view.vue'

describe('change-calendar-view.vue', () => {
  const FullCalendarStub = {
    name: 'FullCalendar',
    template: '<div class="full-calendar-stub"><slot /></div>',
    props: ['calendarOptions'],
  }

  const mount = (props = {}) =>
    shallowMount(ChangeCalendarView, {
      props: { items: [], ...props },
      global: {
        stubs: {
          FullCalendar: FullCalendarStub,
        },
      },
    })

  beforeEach(() => vi.clearAllMocks())

  it('renders', () => {
    expect(mount().exists()).toBe(true)
  })

  it('renders FullCalendar when changeType is loaded', () => {
    const wrapper = mount()
    const calendar = wrapper.findComponent({ name: 'FullCalendar' })
    expect(calendar.exists()).toBe(true)
  })

  it('computes calendarOptions with initialEvents', () => {
    const wrapper = mount({ items: [{ id: 1, changeTypeId: 1 }] })
    expect(wrapper.vm.calendarOptions).toHaveProperty('initialEvents')
  })

  it('accepts moduleName prop with default change', () => {
    const wrapper = mount()
    expect(wrapper.vm.moduleName).toBe('change')
  })

  it('computes hrefLink for events', () => {
    const wrapper = mount()
    const link = wrapper.vm.hrefLink({
      event: { extendedProps: { id: 5 } },
    })
    expect(link).toBe('/test')
  })
})
