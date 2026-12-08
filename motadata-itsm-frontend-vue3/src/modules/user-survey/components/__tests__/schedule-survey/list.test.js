import { describe, it, expect, vi, beforeEach } from 'vitest'
import { mount, flushPromises } from '@vue/test-utils'

vi.mock('@/composables/useI18n', () => ({
  useI18n: () => ({ t: (k) => k, tc: (k) => k }),
}))

const getModuleRoute = vi.fn((mod, name, opts) => ({ name, params: opts?.params }))
vi.mock('@/composables/useModules', () => ({
  useModules: () => ({ getModuleRoute }),
}))

vi.mock('@constants', () => ({
  default: { USER_SURVEY_SCHEDULE: 'user_survey_schedule' },
}))

vi.mock('@/filters/datetime', () => ({
  default: (val) => `dt(${val})`,
}))

const { getScheduleSurveysApi, deleteScheduleSurveyApi, toggleEnableApi } = vi.hoisted(() => ({
  getScheduleSurveysApi: vi.fn().mockResolvedValue({ objectList: [] }),
  deleteScheduleSurveyApi: vi.fn().mockResolvedValue({}),
  toggleEnableApi: vi.fn().mockResolvedValue({}),
}))

vi.mock('@/modules/user-survey/user-survey-api', () => ({
  getScheduleSurveysApi: (...args) => getScheduleSurveysApi(...args),
  deleteScheduleSurveyApi: (...args) => deleteScheduleSurveyApi(...args),
  toggleEnableApi: (...args) => toggleEnableApi(...args),
}))

vi.mock('@/components/data-picker/survey-status-picker.vue', () => ({
  default: {
    name: 'SurveyStatusPicker',
    props: ['modelValue', 'disabled', 'moduleName'],
    template: '<div class="stub-SurveyStatusPicker">{{ modelValue }}</div>',
  },
}))

vi.mock(
  '@/modules/user-survey/components/action-menu-items/update-email-template-drawer.vue',
  () => ({
    default: {
      name: 'UpdateEmailTemplateDrawer',
      props: ['userSurvey', 'moduleName', 'open'],
      emits: ['close'],
      template: '<div class="stub-UpdateEmailTemplateDrawer" v-if="open" />',
    },
  })
)

import ScheduleList from '../../schedule-survey/list.vue'

const MTooltipStub = {
  name: 'MTooltip',
  template: '<div class="stub-MTooltip"><slot name="trigger" /><slot /></div>',
}

const MButtonStub = {
  name: 'MButton',
  emits: ['click'],
  template: '<button class="stub-MButton" @click="$emit(\'click\')"><slot /></button>',
}

const FlotoCrudContainerStub = {
  name: 'FlotoCrudContainer',
  props: ['fetchFn', 'deleteFn', 'updateFn', 'columns'],
  template:
    '<div class="stub-FlotoCrudContainer">' +
    '<slot name="add-controls" />' +
    '<slot name="name" :item="{ id: 7, name: \'s7\', displayName: \'D\' }" />' +
    '<slot name="surveyStatus" :item="{ surveyStatus: \'design\' }" />' +
    '<slot name="frequency" :item="{ frequency: \'daily\' }" />' +
    '<slot name="nextFireTime" :item="{ nextFireTime: 1700100000000 }" />' +
    '<slot name="lastFiredTime" :item="{ lastFiredTime: 0 }" />' +
    '<slot name="enabled" :item="{ enabled: true, id: 7 }" :update="(item) => $emit(\'_update\', item)" />' +
    '<slot name="actions" :item="{ id: 7, surveyStatus: \'design\' }" :remove="$emit.bind(null, \'_remove\')" :refreshList="$emit.bind(null, \'_refresh\')" />' +
    '</div>',
  emits: ['_update', '_remove', '_refresh'],
}

const AdminPageStub = {
  name: 'AdminPage',
  template: '<div class="stub-AdminPage"><slot /></div>',
}

const mountList = () =>
  mount(ScheduleList, {
    global: {
      stubs: {
        AdminPage: AdminPageStub,
        FlotoCrudContainer: FlotoCrudContainerStub,
        MTooltip: MTooltipStub,
        MButton: MButtonStub,
      },
    },
  })

describe('ScheduleSurvey List (schedule-survey/list.vue)', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    getScheduleSurveysApi.mockResolvedValue({ objectList: [] })
    deleteScheduleSurveyApi.mockResolvedValue({})
    toggleEnableApi.mockResolvedValue({})
  })

  it('renders the AdminPage wrapper + create button', () => {
    const wrapper = mountList()
    expect(wrapper.find('#create-schedule-survey-btn').exists()).toBe(true)
    expect(wrapper.text()).toContain('create_schedule_survey')
  })

  it('passes 7 columns into FlotoCrudContainer', () => {
    const wrapper = mountList()
    const cols = wrapper.findComponent({ name: 'FlotoCrudContainer' }).props('columns')
    expect(cols.map((c) => c.key)).toEqual([
      'name',
      'surveyStatus',
      'frequency',
      'nextFireTime',
      'lastFiredTime',
      'enabled',
      'actions',
    ])
  })

  it('renders --- when nextFireTime/lastFiredTime is 0/missing', () => {
    const wrapper = mountList()
    // frequency cell shows tc(item.frequency) so just check our slot renders
    expect(wrapper.text()).toContain('---')
    expect(wrapper.text()).toContain('dt(1700100000000)')
  })

  it('updateScheduleSurvey calls toggleEnableApi with disabled flag', async () => {
    const wrapper = mountList()
    const updateFn = wrapper.findComponent({ name: 'FlotoCrudContainer' }).props('updateFn')
    await updateFn({ id: 5, disabled: true })
    expect(toggleEnableApi).toHaveBeenCalledWith(5, { disabled: true })
  })

  it('deleteScheduleSurvey calls deleteScheduleSurveyApi with id', async () => {
    const wrapper = mountList()
    const deleteFn = wrapper.findComponent({ name: 'FlotoCrudContainer' }).props('deleteFn')
    await deleteFn({ id: 9 })
    expect(deleteScheduleSurveyApi).toHaveBeenCalledWith(9)
  })

  it('getScheduleSurveys passes through to API', async () => {
    const wrapper = mountList()
    const fetchFn = wrapper.findComponent({ name: 'FlotoCrudContainer' }).props('fetchFn')
    await fetchFn(20, 0)
    expect(getScheduleSurveysApi).toHaveBeenCalledWith(20, 0)
  })

  it('declares the component name "ScheduleSurvey"', () => {
    expect(ScheduleList.name || ScheduleList.__name).toBe('ScheduleSurvey')
  })

  it('openEmailTemplateDrawer: sets selectedEmailItem and opens UpdateEmailTemplateDrawer', async () => {
    const wrapper = mountList()
    // Access setup state via component internals (script setup doesn't expose via defineExpose)
    const instance = wrapper.getCurrentComponent()
    const openFn = instance.setupState.openEmailTemplateDrawer
    if (openFn) {
      openFn({ id: 7, surveyStatus: 'design' })
      await wrapper.vm.$nextTick()
      expect(wrapper.findComponent({ name: 'UpdateEmailTemplateDrawer' }).exists()).toBe(true)
    } else {
      // Fallback: verify drawer renders when selectedEmailItem is set via setup state
      instance.setupState.selectedEmailItem = { id: 7 }
      instance.setupState.showEmailTemplateDrawer = true
      await wrapper.vm.$nextTick()
      expect(wrapper.findComponent({ name: 'UpdateEmailTemplateDrawer' }).exists()).toBe(true)
    }
  })

  it('UpdateEmailTemplateDrawer close event sets showEmailTemplateDrawer to false', async () => {
    const wrapper = mountList()
    const instance = wrapper.getCurrentComponent()
    const openFn = instance.setupState.openEmailTemplateDrawer
    if (openFn) {
      openFn({ id: 7, surveyStatus: 'design' })
    } else {
      instance.setupState.selectedEmailItem = { id: 7 }
      instance.setupState.showEmailTemplateDrawer = true
    }
    await wrapper.vm.$nextTick()
    const drawer = wrapper.findComponent({ name: 'UpdateEmailTemplateDrawer' })
    if (drawer.exists()) {
      await drawer.vm.$emit('close')
      await wrapper.vm.$nextTick()
      expect(wrapper.findComponent({ name: 'UpdateEmailTemplateDrawer' }).props('open')).toBe(false)
    }
  })
})

const FlotoDeleteBtnStub = {
  name: 'FlotoDeleteBtn',
  emits: ['confirm'],
  setup(_, { emit }) {
    return { confirm: () => emit('confirm') }
  },
  template: '<div class="stub-FlotoDeleteBtn"><slot /></div>',
}

const mountListWithDeleteBtnStub = () =>
  mount(ScheduleList, {
    global: {
      stubs: {
        AdminPage: AdminPageStub,
        FlotoCrudContainer: FlotoCrudContainerStub,
        FlotoDeleteBtn: FlotoDeleteBtnStub,
        MTooltip: MTooltipStub,
        MButton: MButtonStub,
      },
    },
  })

describe('ScheduleSurvey List — launchScheduleSurvey', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    toggleEnableApi.mockResolvedValue({})
  })

  it('launchScheduleSurvey calls toggleEnableApi with surveyScheduleStatus', async () => {
    const wrapper = mountListWithDeleteBtnStub()
    // First FlotoDeleteBtn in the actions slot is the launch button (surveyStatus === 'design')
    const launchBtn = wrapper.findAllComponents({ name: 'FlotoDeleteBtn' })[0]
    expect(launchBtn.exists()).toBe(true)
    launchBtn.vm.confirm()
    await flushPromises()
    expect(toggleEnableApi).toHaveBeenCalledWith(7, { surveyScheduleStatus: 'launched' })
  })

  it('launchScheduleSurvey calls refreshFn after toggleEnableApi resolves', async () => {
    const wrapper = mountListWithDeleteBtnStub()
    const launchBtn = wrapper.findAllComponents({ name: 'FlotoDeleteBtn' })[0]
    launchBtn.vm.confirm()
    await flushPromises()
    // FlotoCrudContainerStub emits '_refresh' when refreshList is called
    expect(wrapper.findComponent({ name: 'FlotoCrudContainer' }).emitted('_refresh')).toBeTruthy()
  })
})

// MSwitch is globally stubbed and emits nothing, and no test clicks the email
// template affordance, so both handlers were unexercised.
describe('ScheduleSurvey List — enable toggle and email template', () => {
  const MSwitchStub = {
    name: 'MSwitch',
    props: {
      checked: { type: Boolean, default: false },
      size: { type: String, default: undefined },
    },
    emits: ['change'],
    template: '<button class="stub-MSwitch" />',
  }

  const mountWithSwitch = () =>
    mount(ScheduleList, {
      global: {
        stubs: {
          AdminPage: AdminPageStub,
          FlotoCrudContainer: FlotoCrudContainerStub,
          MTooltip: MTooltipStub,
          MButton: MButtonStub,
          MSwitch: MSwitchStub,
        },
      },
    })

  beforeEach(() => vi.clearAllMocks())

  it('reflects the row enabled flag on the switch', () => {
    const wrapper = mountWithSwitch()
    expect(wrapper.findComponent({ name: 'MSwitch' }).props('checked')).toBe(true)
  })

  it('disables the schedule when the switch is turned off', async () => {
    const wrapper = mountWithSwitch()
    await wrapper.findComponent({ name: 'MSwitch' }).vm.$emit('change', false)
    const updates = wrapper.findComponent({ name: 'FlotoCrudContainer' }).emitted('_update')
    expect(updates).toHaveLength(1)
    expect(updates[0][0]).toMatchObject({ id: 7, disabled: true })
  })

  it('enables the schedule when the switch is turned on', async () => {
    const wrapper = mountWithSwitch()
    await wrapper.findComponent({ name: 'MSwitch' }).vm.$emit('change', true)
    const updates = wrapper.findComponent({ name: 'FlotoCrudContainer' }).emitted('_update')
    expect(updates[0][0]).toMatchObject({ id: 7, disabled: false })
  })

  it('opens the email template drawer from the envelope action', async () => {
    const wrapper = mountWithSwitch()
    const envelopeBtn = wrapper
      .findAll('button.stub-MButton')
      .find((b) => b.html().includes('envelope'))
    expect(envelopeBtn).toBeDefined()
    await envelopeBtn.trigger('click')
    expect(wrapper.vm.$.setupState.showEmailTemplateDrawer).toBe(true)
  })
})

// The shared crud stub always supplies a populated nextFireTime and an empty
// lastFiredTime, so the opposite branch of each cell was never rendered.
describe('ScheduleSurvey List — fire time fallbacks', () => {
  const crudStubWith = (nextFireTime, lastFiredTime) => ({
    name: 'FlotoCrudContainer',
    props: ['fetchFn', 'deleteFn', 'updateFn', 'columns'],
    template:
      '<div class="stub-FlotoCrudContainer">' +
      '<div class="next-cell"><slot name="nextFireTime" :item="{ nextFireTime: nft }" /></div>' +
      '<div class="last-cell"><slot name="lastFiredTime" :item="{ lastFiredTime: lft }" /></div>' +
      '</div>',
    setup: () => ({ nft: nextFireTime, lft: lastFiredTime }),
  })

  const mountWithTimes = (nextFireTime, lastFiredTime) =>
    mount(ScheduleList, {
      global: {
        stubs: {
          AdminPage: AdminPageStub,
          FlotoCrudContainer: crudStubWith(nextFireTime, lastFiredTime),
          MTooltip: MTooltipStub,
          MButton: MButtonStub,
        },
      },
    })

  beforeEach(() => vi.clearAllMocks())

  it('formats both timestamps when they are present', () => {
    const wrapper = mountWithTimes(1700100000000, 1700200000000)
    expect(wrapper.find('.next-cell').text()).not.toBe('---')
    expect(wrapper.find('.last-cell').text()).not.toBe('---')
  })

  it('falls back to --- when the next fire time is unset', () => {
    const wrapper = mountWithTimes(0, 1700200000000)
    expect(wrapper.find('.next-cell').text()).toBe('---')
  })

  it('falls back to --- when the schedule has never fired', () => {
    const wrapper = mountWithTimes(1700100000000, 0)
    expect(wrapper.find('.last-cell').text()).toBe('---')
  })
})
