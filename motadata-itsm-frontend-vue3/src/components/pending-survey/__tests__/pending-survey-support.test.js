import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest'
import { mount, flushPromises } from '@vue/test-utils'
import { nextTick } from 'vue'

const routerMock = vi.hoisted(() => ({
  resolve: vi.fn(({ query }) => ({ href: `/user-survey-response?surveyId=${query.surveyId}` })),
  push: vi.fn(),
}))

vi.mock('vue-router', () => ({
  useRouter: () => routerMock,
}))

// Echo the interpolation params so the merged-key assertions stay meaningful.
vi.mock('@/composables/useI18n', () => ({
  useI18n: () => ({
    t: (k, params) => (params ? `${k}(${Object.values(params).join(',')})` : k),
    tc: (k, count) => (count === undefined ? k : `${k}(${count})`),
  }),
}))

vi.mock('@/filters/datetime', () => ({
  default: vi.fn((ts) => `dt:${ts}`),
}))

vi.mock('../pending-survey-api', () => ({
  getPendingSurveysApi: vi.fn(),
}))

import { getPendingSurveysApi } from '../pending-survey-api'
import PendingSurveySupport from '../pending-survey-support.vue'

// The global stubs render the default slot only, so #trigger and #content
// would never render. Stub the popover properly here.
const MPopoverStub = {
  name: 'MPopover',
  props: ['open', 'trigger', 'placement', 'overlayClassName'],
  emits: ['update:open'],
  template: `<div class="stub-MPopover">
      <slot name="trigger" />
      <slot name="content" />
    </div>`,
}
const MBadgeStub = {
  name: 'MBadge',
  props: ['count'],
  template: '<div class="stub-MBadge" :data-count="count"><slot /></div>',
}
const MButtonStub = {
  name: 'MButton',
  template: '<button class="stub-MButton" v-bind="$attrs"><slot name="icon" /><slot /></button>',
}
const FlotoScrollViewStub = {
  name: 'FlotoScrollView',
  template: '<div class="stub-FlotoScrollView"><slot /></div>',
}

// Every mount registers a document-level visibilitychange listener, so a
// wrapper left mounted would answer the next test's dispatched event too.
const mounted = []

const mountComponent = () => {
  const wrapper = mount(PendingSurveySupport, {
    global: {
      stubs: {
        MPopover: MPopoverStub,
        MBadge: MBadgeStub,
        MButton: MButtonStub,
        FlotoScrollView: FlotoScrollViewStub,
      },
    },
  })
  mounted.push(wrapper)
  return wrapper
}

const setVisibility = (state) =>
  Object.defineProperty(document, 'visibilityState', {
    configurable: true,
    get: () => state,
  })

const twoSurveys = {
  items: [
    { id: 11, name: 'Later Survey', surveyEndDate: 2000 },
    { id: 12, name: 'Sooner Survey', surveyEndDate: 1000 },
  ],
  total: 2,
}

describe('PendingSurveySupport', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    setVisibility('visible')
    getPendingSurveysApi.mockResolvedValue({ items: [], total: 0 })
    window.open = vi.fn(() => ({}))
  })

  afterEach(() => {
    while (mounted.length) {
      mounted.pop().unmount()
    }
    vi.useRealTimers()
  })

  it('renders nothing at all when no survey is pending', async () => {
    const wrapper = mountComponent()
    await flushPromises()
    expect(wrapper.find('#pending-survey').exists()).toBe(false)
    expect(wrapper.find('.box').exists()).toBe(false)
    expect(wrapper.findComponent({ name: 'MPopover' }).exists()).toBe(false)
  })

  it('shows the pending count in the panel heading', async () => {
    getPendingSurveysApi.mockResolvedValue(twoSurveys)
    const wrapper = mountComponent()
    await flushPromises()
    expect(wrapper.text()).toContain('pending_survey_count(2)')
  })

  it('closes the panel from the header close button', async () => {
    getPendingSurveysApi.mockResolvedValue(twoSurveys)
    const wrapper = mountComponent()
    await flushPromises()
    wrapper.vm.$.setupState.isOpen = true
    await nextTick()
    expect(wrapper.findComponent({ name: 'MPopover' }).props('open')).toBe(true)

    await wrapper.find('#pending-survey-close-btn').trigger('click')
    expect(wrapper.findComponent({ name: 'MPopover' }).props('open')).toBe(false)
  })

  it('renders the badge count and one row per pending survey', async () => {
    getPendingSurveysApi.mockResolvedValue(twoSurveys)
    const wrapper = mountComponent()
    await flushPromises()

    expect(wrapper.find('#pending-survey').exists()).toBe(true)
    expect(wrapper.findComponent({ name: 'MBadge' }).props('count')).toBe(2)
    expect(wrapper.find('#pending-survey-11').exists()).toBe(true)
    expect(wrapper.find('#pending-survey-12').exists()).toBe(true)
    expect(wrapper.text()).toContain('Later Survey')
    expect(wrapper.text()).toContain('Sooner Survey')
    expect(wrapper.text()).toContain('submit_by(dt:1000)')
    expect(wrapper.text()).toContain('take_survey')
  })

  it('truncates a long survey name and keeps it readable on hover', async () => {
    getPendingSurveysApi.mockResolvedValue(twoSurveys)
    const wrapper = mountComponent()
    await flushPromises()
    const name = wrapper.find('#pending-survey-11 span')
    expect(name.classes()).toContain('truncate')
    expect(name.attributes('title')).toBe('Later Survey')
  })

  it('caps the list height so a long list scrolls instead of overflowing the viewport', async () => {
    getPendingSurveysApi.mockResolvedValue(twoSurveys)
    const wrapper = mountComponent()
    await flushPromises()
    const scroller = wrapper.findComponent({ name: 'FlotoScrollView' })
    expect(scroller.exists()).toBe(true)
    expect(scroller.classes().join(' ')).toMatch(/max-h-\[\d+vh\]/)
  })

  it('orders the rows by soonest expiry first', async () => {
    getPendingSurveysApi.mockResolvedValue(twoSurveys)
    const wrapper = mountComponent()
    await flushPromises()
    const ids = wrapper.findAll('.pending-survey-item').map((a) => a.attributes('id'))
    expect(ids).toEqual(['pending-survey-12', 'pending-survey-11'])
  })

  it('renders nothing and raises no notification when the fetch rejects', async () => {
    getPendingSurveysApi.mockRejectedValue(new Error('boom'))
    const wrapper = mountComponent()
    await flushPromises()
    expect(wrapper.find('#pending-survey').exists()).toBe(false)
    expect(wrapper.find('.box').exists()).toBe(false)
  })

  it('opens the survey in a new tab without any API call', async () => {
    getPendingSurveysApi.mockResolvedValue(twoSurveys)
    const wrapper = mountComponent()
    await flushPromises()
    getPendingSurveysApi.mockClear()

    await wrapper.find('#pending-survey-open-11').trigger('click')

    expect(window.open).toHaveBeenCalledWith('/user-survey-response?surveyId=11', '_blank')
    expect(wrapper.vm.$.setupState.isOpen).toBe(false)
    expect(getPendingSurveysApi).not.toHaveBeenCalled()
    expect(routerMock.push).not.toHaveBeenCalled()
  })

  it('opens the survey from a click anywhere on the row', async () => {
    getPendingSurveysApi.mockResolvedValue(twoSurveys)
    const wrapper = mountComponent()
    await flushPromises()

    await wrapper.find('#pending-survey-11').trigger('click')

    expect(window.open).toHaveBeenCalledWith('/user-survey-response?surveyId=11', '_blank')
  })

  it('keeps the button as the only focusable control in a row', async () => {
    getPendingSurveysApi.mockResolvedValue(twoSurveys)
    const wrapper = mountComponent()
    await flushPromises()

    const row = wrapper.find('#pending-survey-11')
    expect(row.attributes('role')).toBeUndefined()
    expect(row.attributes('tabindex')).toBeUndefined()
    expect(wrapper.find('#pending-survey-open-11').exists()).toBe(true)
  })

  it('navigates the current tab when the popup is blocked', async () => {
    window.open = vi.fn(() => null)
    getPendingSurveysApi.mockResolvedValue(twoSurveys)
    const wrapper = mountComponent()
    await flushPromises()

    await wrapper.find('#pending-survey-11').trigger('click')

    expect(routerMock.push).toHaveBeenCalledWith('/user-survey-response?surveyId=11')
  })

  it('refetches on every visibility return, with no throttle window', async () => {
    mountComponent()
    await flushPromises()
    getPendingSurveysApi.mockClear()

    document.dispatchEvent(new Event('visibilitychange'))
    await flushPromises()
    document.dispatchEvent(new Event('visibilitychange'))
    await flushPromises()

    expect(getPendingSurveysApi).toHaveBeenCalledTimes(2)
  })

  it('clears the badge when the user returns from submitting in the survey tab', async () => {
    getPendingSurveysApi.mockResolvedValue(twoSurveys)
    const wrapper = mountComponent()
    await flushPromises()
    await wrapper.find('#pending-survey-11').trigger('click')
    getPendingSurveysApi.mockResolvedValue({ items: [], total: 0 })

    document.dispatchEvent(new Event('visibilitychange'))
    await flushPromises()

    expect(getPendingSurveysApi).toHaveBeenCalled()
    expect(wrapper.find('#pending-survey').exists()).toBe(false)
  })

  it('does not refetch while the tab is hidden', async () => {
    mountComponent()
    await flushPromises()
    getPendingSurveysApi.mockClear()
    setVisibility('hidden')

    document.dispatchEvent(new Event('visibilitychange'))
    await flushPromises()

    expect(getPendingSurveysApi).not.toHaveBeenCalled()
  })

  it('removes the visibility listener on unmount', async () => {
    const remove = vi.spyOn(document, 'removeEventListener')
    const wrapper = mountComponent()
    await flushPromises()
    wrapper.unmount()
    expect(remove).toHaveBeenCalledWith('visibilitychange', expect.any(Function))
    remove.mockRestore()
  })

  it('uses defineOptions name = PendingSurveySupport', () => {
    expect(PendingSurveySupport.name).toBe('PendingSurveySupport')
  })
})
