import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest'
import { defineComponent, h } from 'vue'
import { mount } from '@vue/test-utils'

const { ctl, spies, Stubs } = await vi.hoisted(async () => {
  const { defineComponent, h, ref, reactive } = await import('vue')
  const { vi } = await import('vitest')
  const ctl = { work: reactive({}), loading: ref(false) }
  const spies = {
    resolve: vi.fn(() => ({ href: '/conflict?x=1' })),
    getModuleRoute: vi.fn((...a) => ({ route: a })),
    useWork: vi.fn(),
  }
  const Stubs = {
    Picker: defineComponent({
      name: 'FlotoDatePicker',
      props: ['disabled', 'minDate', 'maxDate', 'modelValue', 'disabledTime'],
      emits: ['change'],
      setup: () => () => h('div', { class: 'picker' }),
    }),
    Work: defineComponent({
      name: 'WorkDetail',
      props: ['disabled', 'propKey', 'modelValue', 'parentId', 'moduleName'],
      setup:
        (_, { slots }) =>
        () =>
          h('div', { class: 'work' }, slots.title?.()),
    }),
    Down: defineComponent({
      name: 'ChangeDownTimes',
      props: ['resource', 'disabled', 'downTimeSchedule'],
      emits: ['change'],
      setup: () => () => h('div', { class: 'down' }),
    }),
    Item: defineComponent({
      name: 'FlotoFormItem',
      props: ['rules', 'label'],
      setup:
        (_, { slots }) =>
        () =>
          h('div', { class: 'item' }, slots.default?.()),
    }),
  }
  return { ctl, spies, Stubs }
})

vi.mock('vue-router', () => ({ useRouter: () => ({ resolve: spies.resolve }) }))
vi.mock('@/composables/useI18n', () => ({ useI18n: () => ({ t: (k) => k, tc: (k) => k }) }))
vi.mock('@/state/modulesStore', () => ({
  useModulesStore: () => ({ getModuleRoute: spies.getModuleRoute }),
}))
vi.mock('@/modules/ticket/composables/useTicketWork', () => ({
  useTicketWork: (...a) => {
    spies.useWork(...a)
    return { work: ctl.work, loading: ctl.loading }
  },
}))
vi.mock('../../components/work-detail.vue', () => ({ default: Stubs.Work }))
vi.mock('../../components/change-down-times/change-down-times.vue', () => ({ default: Stubs.Down }))

import { stageConstants } from '@/utils/status'
import Tab from '../../components/change-activity-tab.vue'

const wrappers = []
const mountTab = (props = {}, resource = {}) => {
  const w = mount(Tab, {
    props: {
      moduleName: 'change',
      updateApi: vi.fn(() => Promise.resolve()),
      resource: { id: 4, startDate: 100, endDate: 200, ...resource },
      ...props,
    },
    global: {
      stubs: {
        FlotoDatePicker: Stubs.Picker,
        FlotoFormItem: Stubs.Item,
        MAlert: { template: '<div class="alert"><slot /></div>' },
      },
    },
  })
  wrappers.push(w)
  return w
}
const pickers = (w) => w.findAllComponents({ name: 'FlotoDatePicker' })
const works = (w) =>
  Object.fromEntries(
    w.findAllComponents({ name: 'WorkDetail' }).map((c) => [c.props('propKey'), c])
  )

describe('ChangeActivityTab behaviour', () => {
  beforeEach(() => {
    ctl.loading.value = false
    Object.keys(ctl.work).forEach((k) => delete ctl.work[k])
    Object.values(spies).forEach((s) => s.mockClear())
  })
  afterEach(() => wrappers.splice(0).forEach((w) => w.unmount()))

  describe('date pickers save through updateApi', () => {
    it.each([
      [0, 'startDate', 500, { startDate: 500 }],
      [0, 'startDate', null, { startDate: 0 }],
      [1, 'endDate', 600, { endDate: 600 }],
      [1, 'endDate', null, { endDate: 0 }],
      [2, 'rollOutDateStartTime', 150, { rollOutDateStartTime: 150 }],
      [2, 'rollOutDateStartTime', null, { rollOutDateStartTime: 0 }],
      [3, 'rollOutDateEndTime', 160, { rollOutDateEndTime: 160 }],
      [3, 'rollOutDateEndTime', null, { rollOutDateEndTime: 0 }],
    ])('picker %i (%s) with %s', (index, _key, value, expected) => {
      const updateApi = vi.fn()
      const w = mountTab({ updateApi })
      pickers(w)[index].vm.$emit('change', value)
      expect(updateApi).toHaveBeenCalledWith({ id: 4, ...expected })
    })
  })

  it('schedule pickers bound each other and the rollout pickers use the window', () => {
    const w = mountTab({}, { rollOutDateStartTime: 120, rollOutDateEndTime: 180 })
    const p = pickers(w)
    expect(p[0].props('maxDate')).toBe(200)
    expect(p[1].props('minDate')).toBe(100)
    expect(p[2].props('minDate')).toBe(100)
    expect(p[3].props('minDate')).toBe(120)
  })

  it('end-date picker disables times before the start, and nothing when start is unset', () => {
    const fn = pickers(mountTab())[1].props('disabledTime')
    expect(fn(99)).toBe(true)
    expect(fn(100)).toBe(false)
    const none = pickers(mountTab({}, { startDate: 0 }))[1].props('disabledTime')
    expect(none(1)).toBe(false)
  })

  describe('field rules on the schedule', () => {
    it('mandatory dates get a required rule, others none', () => {
      const w = mountTab({
        singleFieldRulesStateFn: (k) => (k === 'startDate' ? { mandatory: true } : {}),
      })
      const items = w.findAllComponents({ name: 'FlotoFormItem' })
      expect(items[0].props('rules')).toBe('required')
      expect(items[1].props('rules')).toBe('')
    })

    it('disable rule locks the pickers, and so does the disabled prop', () => {
      const w = mountTab({ singleFieldRulesStateFn: (k) => ({ disable: k === 'endDate' }) })
      expect(pickers(w)[0].props('disabled')).toBe(false)
      expect(pickers(w)[1].props('disabled')).toBe(true)
      const d = mountTab({ disabled: true })
      expect(pickers(d)[0].props('disabled')).toBe(true)
      expect(pickers(d)[2].props('disabled')).toBe(true)
    })
  })

  describe('schedule conflict', () => {
    it('links to the conflict page with the current window when detected', () => {
      const w = mountTab({}, { changeScheduleDetected: true })
      expect(w.find('a').attributes('href')).toBe('/conflict?x=1')
      expect(spies.getModuleRoute).toHaveBeenCalledWith('ticket', 'change-schedule-conflict', {
        query: { startDate: 100, endDate: 200 },
        params: { ticketType: 'change' },
      })
      expect(w.find('.alert').exists()).toBe(true)
    })

    it('shows no banner without a detected conflict', () => {
      expect(mountTab().find('.alert').exists()).toBe(false)
    })
  })

  describe('resource sync', () => {
    it('adopts new truthy values from the resource and ignores empty ones', async () => {
      const w = mountTab({}, { rollOutDateStartTime: 120, rollOutDateEndTime: 180 })
      await w.setProps({
        resource: {
          id: 4,
          startDate: 110,
          endDate: 210,
          rollOutDateStartTime: 130,
          rollOutDateEndTime: 190,
        },
      })
      expect(pickers(w).map((p) => p.props('modelValue'))).toEqual([110, 210, 130, 190])
      await w.setProps({
        resource: {
          id: 4,
          startDate: 0,
          endDate: 0,
          rollOutDateStartTime: 0,
          rollOutDateEndTime: 0,
        },
      })
      expect(pickers(w).map((p) => p.props('modelValue'))).toEqual([110, 210, 130, 190])
    })
  })

  describe('work details', () => {
    it('shows a loader state without work cards while loading', () => {
      ctl.loading.value = true
      expect(works(mountTab())).toEqual({})
    })

    it('change shows impact, rollout and backout only', () => {
      expect(Object.keys(works(mountTab()))).toEqual(['impact', 'rolloutPlan', 'backoutPlan'])
    })

    it('release also shows build and test plans', () => {
      const w = mountTab({ moduleName: 'release' })
      expect(Object.keys(works(w))).toEqual([
        'impact',
        'rolloutPlan',
        'backoutPlan',
        'buildPlan',
        'testPlan',
      ])
      expect(works(w).impact.props('moduleName')).toBe('release')
      expect(works(w).impact.props('parentId')).toBe(4)
    })

    it('titles each work card from its translation key', () => {
      const w = mountTab({ moduleName: 'release' })
      expect(w.findAll('.work').map((n) => n.text())).toEqual([
        'impact',
        'rolloutplan',
        'backoutplan',
        'buildplan',
        'testplan',
      ])
    })

    it('loads work for the module and resource ids', () => {
      mountTab()
      const [m, id] = spies.useWork.mock.calls[0]
      expect([m.value, id.value]).toEqual(['change', 4])
    })

    it('change is locked by field rules or the disabled prop', () => {
      const w = mountTab({ singleFieldRulesStateFn: (k) => ({ disable: k === 'impact' }) })
      expect(works(w).impact.props('disabled')).toBe(true)
      expect(works(w).rolloutPlan.props('disabled')).toBeFalsy()
      expect(works(mountTab({ disabled: true })).backoutPlan.props('disabled')).toBe(true)
    })

    it('a disabled change tolerates a missing rule state', () => {
      const w = mountTab({ disabled: true, singleFieldRulesStateFn: () => undefined })
      expect(works(w).impact.props('disabled')).toBe(true)
    })

    it.each([
      [stageConstants.TESTING, 'testPlan', false],
      [stageConstants.TESTING, 'buildPlan', true],
      [stageConstants.BUILD, 'buildPlan', false],
      [stageConstants.BUILD, 'testPlan', true],
      [stageConstants.DEPLOYMENT, 'testPlan', true],
    ])('disabled release in %s: %s locked=%s', (changeStage, key, locked) => {
      const w = mountTab({ moduleName: 'release', disabled: true, changeStage })
      expect(Boolean(works(w)[key].props('disabled'))).toBe(locked)
    })

    it.each([
      [stageConstants.DEPLOYMENT, true],
      [stageConstants.BUILD, true],
      [stageConstants.TESTING, true],
      [stageConstants.PLANNING, false],
      [undefined, false],
    ])('editable release at stage %s locks work=%s', (changeStage, locked) => {
      const w = mountTab({ moduleName: 'release', changeStage })
      expect(works(w).rolloutPlan.props('disabled')).toBe(locked)
    })
  })

  describe('downtimes', () => {
    it('appear only when both rollout times are set and save the schedule', () => {
      expect(mountTab().findComponent({ name: 'ChangeDownTimes' }).exists()).toBe(false)
      expect(
        mountTab({}, { rollOutDateStartTime: 120 })
          .findComponent({ name: 'ChangeDownTimes' })
          .exists()
      ).toBe(false)
      const updateApi = vi.fn()
      const w = mountTab(
        { updateApi },
        { rollOutDateStartTime: 120, rollOutDateEndTime: 180, downTimeSchedule: [{ a: 1 }] }
      )
      const down = w.findComponent({ name: 'ChangeDownTimes' })
      expect(down.props('downTimeSchedule')).toEqual([{ a: 1 }])
      down.vm.$emit('change', [{ b: 2 }])
      expect(updateApi).toHaveBeenCalledWith({ id: 4, downTimeSchedule: [{ b: 2 }] })
    })
  })
})
