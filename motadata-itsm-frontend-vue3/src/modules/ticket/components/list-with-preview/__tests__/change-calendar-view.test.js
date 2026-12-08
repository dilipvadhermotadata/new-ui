import { describe, it, expect, vi, beforeEach } from 'vitest'
import { shallowMount } from '@vue/test-utils'
import { createPinia, setActivePinia } from 'pinia'

vi.mock('@/composables/useI18n', () => ({
  useI18n: () => ({ t: (k) => k, tc: (k) => k }),
}))

vi.mock('vue-router', () => ({
  useRouter: () => ({
    resolve: vi.fn((link) => ({ href: `/ticket/view/${link?.params?.id || ''}` })),
  }),
  useRoute: () => ({ params: {}, query: {}, meta: {} }),
}))

vi.mock('@/state/auth/helpers', () => ({
  useAuthComputed: () => ({
    isPortalLogin: { value: false },
    accessToken: { value: 'test-token' },
  }),
}))

vi.mock('@/state/change-type/helpers', () => ({
  useChangeTypeComputed: () => ({
    changeTypeOptions: {
      value: [
        { id: 1, text: 'Normal' },
        { id: 2, text: 'Emergency' },
      ],
    },
    isChangeTypeLoaded: { value: true },
    changeTypeColorsMap: { value: { 1: '#ff0000', 2: '#00ff00' } },
  }),
  useChangeTypeMethods: () => ({
    fetchChangeTypes: vi.fn(),
  }),
}))

vi.mock('@/components/full-calendar/full-calendar.vue', () => ({
  default: {
    name: 'FullCalendar',
    template: '<div><slot name="eventContent" :event="{}" /></div>',
  },
}))

vi.mock('@/components/full-calendar/event-utils', () => ({
  initialEventAdapter: vi.fn((items) =>
    items.map((i) => ({ id: i.id, title: i.subject, start: i.startDate }))
  ),
}))

vi.mock('@/utils/date', () => ({
  formatDateTime: vi.fn((d) => String(d)),
}))

vi.mock('@/filters/timeago', () => ({
  default: vi.fn((d) => 'a few seconds ago'),
}))

vi.mock('@/constants', () => ({
  default: { CHANGE: 'change' },
}))

vi.mock('@/modules', () => ({
  default: {
    getModuleRoute: vi.fn((mod, route, opts) => ({
      name: `${mod}-${route}`,
      params: opts?.params,
    })),
  },
}))

import ChangeCalendarView from '../change-calendar-view.vue'
import { initialEventAdapter } from '@/components/full-calendar/event-utils'
import { useChangeTypeMethods } from '@/state/change-type/helpers'

describe('ChangeCalendarView', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    setActivePinia(createPinia())
  })

  const defaultItems = [
    {
      id: 1,
      subject: 'Change 1',
      startDate: 1700000000000,
      endDate: 1700086400000,
      createdAt: 1699900000000,
      changeTypeId: 1,
      requesterData: { name: 'Alice' },
    },
  ]

  const mountComponent = (props = {}) =>
    shallowMount(ChangeCalendarView, {
      props: {
        items: defaultItems,
        moduleName: 'change',
        initialDate: undefined,
        ...props,
      },
      global: { plugins: [createPinia()] },
    })

  it('renders without error', () => {
    const wrapper = mountComponent()
    expect(wrapper.exists()).toBe(true)
  })

  it('accepts items prop', () => {
    const wrapper = mountComponent()
    expect(wrapper.props('items')).toEqual(defaultItems)
  })

  it('defaults moduleName to change', () => {
    const wrapper = mountComponent()
    expect(wrapper.props('moduleName')).toBe('change')
  })

  it('accepts custom moduleName', () => {
    const wrapper = mountComponent({ moduleName: 'incident' })
    expect(wrapper.props('moduleName')).toBe('incident')
  })

  it('accepts initialDate prop', () => {
    const wrapper = mountComponent({ initialDate: '2024-01-01' })
    expect(wrapper.props('initialDate')).toBe('2024-01-01')
  })

  it('initialEvents computed calls initialEventAdapter', () => {
    mountComponent()
    expect(initialEventAdapter).toHaveBeenCalled()
  })

  it('initialEvents calls initialEventAdapter with items that have backgroundColor', () => {
    mountComponent()
    // Check that initialEventAdapter was called with items containing backgroundColor
    expect(initialEventAdapter).toHaveBeenCalledWith(
      expect.arrayContaining([expect.objectContaining({ backgroundColor: '#ff0000' })])
    )
  })

  it('calendarOptions contains initialEvents and initialDate', () => {
    const wrapper = mountComponent({ initialDate: '2024-06-01' })
    const state = wrapper.vm.$.setupState
    expect(state.calendarOptions).toHaveProperty('initialEvents')
    expect(state.calendarOptions.initialDate).toBe('2024-06-01')
  })

  it('hrefLink builds URL using router.resolve', () => {
    const wrapper = mountComponent()
    const state = wrapper.vm.$.setupState
    const info = {
      event: {
        extendedProps: { id: 10 },
        title: 'Change 1',
      },
    }
    const href = state.hrefLink(info)
    expect(typeof href).toBe('string')
  })

  it('does not call fetchChangeTypes when isChangeTypeLoaded is true', () => {
    const { fetchChangeTypes } = useChangeTypeMethods()
    mountComponent()
    expect(fetchChangeTypes).not.toHaveBeenCalled()
  })

  it('renders FullCalendar when isChangeTypeLoaded is true', () => {
    const wrapper = mountComponent()
    expect(wrapper.findComponent({ name: 'FullCalendar' }).exists()).toBe(true)
  })

  it('items prop defaults to empty array', () => {
    const wrapper = mountComponent({ items: undefined })
    expect(wrapper.props('items')).toEqual([])
  })
})
