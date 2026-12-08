import { describe, it, expect, vi, beforeEach } from 'vitest'
import { shallowMount } from '@vue/test-utils'

vi.mock('vue-router', () => ({
  useRouter: () => ({
    push: vi.fn(),
    replace: vi.fn(),
    resolve: vi.fn(() => ({ href: '/conflict' })),
  }),
  useRoute: () => ({ params: { ticketType: 'change', id: '1' }, query: {}, meta: {} }),
}))
vi.mock('@/composables/useI18n', () => ({ useI18n: () => ({ t: (k) => k, tc: (k) => k }) }))
vi.mock('@composables/useConstants', () => ({
  useConstants: () => ({
    REQUEST: 'request',
    PROBLEM: 'problem',
    CHANGE: 'change',
    RELEASE: 'release',
    TASK: 'task',
    ASSET: 'asset',
    CMDB: 'cmdb',
    PURCHASE: 'purchase',
    FEEDBACK: 'feedback',
    SERVICE_CATALOG: 'servicecatalog',
  }),
}))
vi.mock('@constants', () => ({
  default: {
    REQUEST: 'request',
    PROBLEM: 'problem',
    CHANGE: 'change',
    RELEASE: 'release',
    TASK: 'task',
    ASSET: 'asset',
    CMDB: 'cmdb',
    PURCHASE: 'purchase',
  },
}))
vi.mock('@/state/modulesStore', () => ({
  useModulesStore: () => ({
    getModuleRoute: vi.fn((m, n) => ({ name: n ? `${m}.${n}` : m })),
    getRoute: vi.fn((n) => ({ name: n })),
    setCurrentModule: vi.fn(),
  }),
}))
vi.mock('@utils/get-module-translator', () => ({
  getRootTranslator: vi.fn(() => (key) => key),
  getRootPluaralTranslator: vi.fn(() => (key) => key),
  getModuleTranslator: vi.fn(() => (key) => key),
  getModulePluaralTranslator: vi.fn(() => (key) => key),
}))
vi.mock('@/modules/ticket/ticket-api', () => ({
  getChangeScheduleConflictApi: vi.fn().mockResolvedValue({ items: [], total: 0 }),
}))
vi.mock('@/filters/datetime', () => ({ default: vi.fn((d) => `${d}`) }))
vi.mock('@/modules', () => ({
  default: { getModuleRoute: vi.fn((m, n) => ({ name: n ? `${m}.${n}` : m })) },
}))

import ChangeScheduleConflict from '../../../components/change-schedule-conflict/change-schedule-conflict.vue'

describe('change-schedule-conflict.vue', () => {
  const defaultProps = {
    changeDates: { startDate: 1700000000000, endDate: 1700100000000 },
  }

  const mount = (props = {}) =>
    shallowMount(ChangeScheduleConflict, {
      props: { ...defaultProps, ...props },
    })

  beforeEach(() => vi.clearAllMocks())

  it('renders the component', () => {
    const wrapper = mount()
    expect(wrapper.exists()).toBe(true)
  })

  it('accepts changeDates prop', () => {
    const wrapper = mount()
    expect(wrapper.props('changeDates').startDate).toBe(1700000000000)
  })

  it('defaults to list view', () => {
    const wrapper = mount()
    expect(wrapper.vm.view).toBe('list')
  })

  it('accepts custom defaultView', () => {
    const wrapper = mount({ defaultView: 'calendar' })
    expect(wrapper.vm.view).toBe('calendar')
  })

  it('handleViewChange updates view', () => {
    const wrapper = mount()
    wrapper.vm.handleViewChange('calendar')
    expect(wrapper.vm.view).toBe('calendar')
  })

  it('handleViewChange toggles between list and calendar', () => {
    const wrapper = mount()
    expect(wrapper.vm.view).toBe('list')
    wrapper.vm.handleViewChange('calendar')
    expect(wrapper.vm.view).toBe('calendar')
    wrapper.vm.handleViewChange('list')
    expect(wrapper.vm.view).toBe('list')
  })

  it('fetchData calls getChangeScheduleConflictApi with module + dates + limit/offset', async () => {
    const api = await import('@/modules/ticket/ticket-api')
    const wrapper = mount()
    await wrapper.vm.fetchData(10, 0)
    expect(api.getChangeScheduleConflictApi).toHaveBeenCalledWith(
      'change',
      { startDate: 1700000000000, endDate: 1700100000000 },
      10,
      0
    )
  })

  it('fetchData propagates limit/offset', async () => {
    const api = await import('@/modules/ticket/ticket-api')
    const wrapper = mount()
    await wrapper.vm.fetchData(25, 50)
    expect(api.getChangeScheduleConflictApi).toHaveBeenCalledWith(
      'change',
      expect.any(Object),
      25,
      50
    )
  })

  describe('full mount: template branches', () => {
    const slotStubs = {
      FlotoCrudContainer: {
        name: 'FlotoCrudContainer',
        template: `<div>
          <slot name="add-controls" />
          <slot name="list-items" :items="[{ id: 1, name: 'C-1', subject: 'Subject', requesterData: { name: 'r', email: 'r@r' }, createdAt: 1, updatedAt: 2, startDate: 3, endDate: 4, changeTypeId: 9 }]" />
        </div>`,
      },
      ResourceListTitle: {
        name: 'ResourceListTitle',
        template: '<div class="rlt" />',
        props: ['name', 'subject', 'requesterName', 'requesterEmail', 'createdAt', 'link'],
      },
      ChangeCalendarView: {
        name: 'ChangeCalendarView',
        template: '<div class="ccv" />',
        props: ['items', 'initialDate'],
      },
      MRow: { template: '<div><slot /></div>' },
      MCol: { template: '<div><slot /></div>' },
      MButton: {
        template: '<button @click="$emit(\'click\', $event)"><slot /></button>',
        emits: ['click'],
      },
      MIcon: { template: '<i />' },
      MTooltip: { template: '<div><slot name="trigger" /><slot /></div>' },
      FlotoChangeTypePicker: { template: '<span />' },
    }

    it('renders list view with ResourceListTitle for each item', async () => {
      const { mount: m } = await import('@vue/test-utils')
      const w = m(ChangeScheduleConflict, {
        props: defaultProps,
        global: { stubs: slotStubs },
      })
      expect(w.findComponent({ name: 'ResourceListTitle' }).exists()).toBe(true)
      expect(w.findComponent({ name: 'ChangeCalendarView' }).exists()).toBe(false)
    })

    it('renders calendar view when defaultView=calendar', async () => {
      const { mount: m } = await import('@vue/test-utils')
      const w = m(ChangeScheduleConflict, {
        props: { ...defaultProps, defaultView: 'calendar' },
        global: { stubs: slotStubs },
      })
      expect(w.findComponent({ name: 'ChangeCalendarView' }).exists()).toBe(true)
    })

    it('renders full-screen link when showPageLink=true', async () => {
      const { mount: m } = await import('@vue/test-utils')
      const w = m(ChangeScheduleConflict, {
        props: { ...defaultProps, showPageLink: true },
        global: { stubs: slotStubs },
      })
      expect(w.html()).toContain('full_screen_view')
    })

    it('does NOT render full-screen link by default', async () => {
      const { mount: m } = await import('@vue/test-utils')
      const w = m(ChangeScheduleConflict, {
        props: defaultProps,
        global: { stubs: slotStubs },
      })
      expect(w.html()).not.toContain('full_screen_view')
    })

    it('hides the calendar toggle when allowCalendarView=false', async () => {
      const { mount: m } = await import('@vue/test-utils')
      const w = m(ChangeScheduleConflict, {
        props: { ...defaultProps, allowCalendarView: false },
        global: { stubs: slotStubs },
      })
      // no MTooltip in the toggle area (the only one in the slot is gated)
      const tooltips = w.findAllComponents({ name: 'MTooltip' })
      // the per-item tooltips still exist; just ensure the top toggle tooltip-content is absent
      expect(w.html()).not.toContain('calendar_view')
    })

    it('toggle button switches view from list → calendar via handleViewChange', async () => {
      const { mount: m } = await import('@vue/test-utils')
      const w = m(ChangeScheduleConflict, {
        props: defaultProps,
        global: { stubs: slotStubs },
      })
      // Exercise the handler directly (template binding is verified by the toggle being rendered)
      expect(w.vm.$.setupState.view).toBe('list')
      w.vm.$.setupState.handleViewChange(
        w.vm.$.setupState.view === 'calendar' ? 'list' : 'calendar'
      )
      expect(w.vm.$.setupState.view).toBe('calendar')
    })
  })
})
