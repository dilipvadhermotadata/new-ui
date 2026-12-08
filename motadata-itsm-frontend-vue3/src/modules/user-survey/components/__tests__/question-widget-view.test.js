import { describe, it, expect, vi, beforeEach } from 'vitest'
import { mount, flushPromises } from '@vue/test-utils'

vi.mock('@/composables/useI18n', () => ({
  useI18n: () => ({
    t: (k) => k,
    tc: (k) => k,
    __t: (k) => k,
    __tc: (k) => k,
  }),
}))

vi.mock('@/components/chart/helper', () => ({
  WidgetTypeConstants: { VERTICAL_BAR: 'vertical_bar' },
}))

const buildChartSeries = vi.fn(() => ({ series: [], categories: [] }))
vi.mock('@/components/chart/chart-series-builder', () => ({
  default: (...args) => buildChartSeries(...args),
}))

const getSurveyQuestionPreviewApi = vi.fn()
const updateQuestionWidgetApi = vi.fn()
vi.mock('@/modules/user-survey/user-survey-api', () => ({
  getSurveyQuestionPreviewApi: (...args) => getSurveyQuestionPreviewApi(...args),
  updateQuestionWidgetApi: (...args) => updateQuestionWidgetApi(...args),
}))

vi.mock('@/components/chart/chart.vue', () => ({
  default: { name: 'Chart', template: '<div class="stub-Chart" />' },
}))

vi.mock('@/components/chart/options/chart-options.vue', () => ({
  default: {
    name: 'ChartOptions',
    props: ['data', 'widgetType', 'widget', 'vertical', 'categories'],
    template: '<div class="stub-ChartOptions"><slot :options="{ series: data || [] }" /></div>',
  },
}))

import QuestionWidgetView from '../question-widget-view.vue'

const baseProps = {
  dashlet: { id: 100 },
  filters: { from: 0, to: 100 },
}

const baseSuccessResponse = {
  widget: { id: 100, name: 'Q1', description: 'desc', visulizationType: 'pie' },
  questionInfo: {
    type: 'overall',
    totalRequests: 5,
    respondedRequests: 4,
    notRespondedRequests: 1,
    waitingForResponse: 0,
  },
  data: { noData: false, series: [{ name: 'Yes', y: 4 }] },
}

const FlotoLoadErrorStub = {
  name: 'FlotoLoadError',
  props: ['size', 'message', 'authorizationError'],
  template: '<div class="stub-FlotoLoadError"><slot /></div>',
}

const mountWidget = (props = {}) =>
  mount(QuestionWidgetView, {
    props: { ...baseProps, ...props },
    global: { stubs: { FlotoLoadError: FlotoLoadErrorStub } },
  })

describe('QuestionWidgetView', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    getSurveyQuestionPreviewApi.mockReset()
    updateQuestionWidgetApi.mockReset()
  })

  it('renders a loading spinner before data resolves', () => {
    getSurveyQuestionPreviewApi.mockReturnValue(new Promise(() => {})) // never resolves
    const wrapper = mountWidget()
    expect(wrapper.find('.fa-spin').exists()).toBe(true)
  })

  it('fetches survey-question preview on mount with dashlet.id + filters', async () => {
    getSurveyQuestionPreviewApi.mockResolvedValueOnce(baseSuccessResponse)
    mountWidget()
    expect(getSurveyQuestionPreviewApi).toHaveBeenCalledWith(100, { from: 0, to: 100 })
  })

  it('renders widget.name and description after data resolves', async () => {
    getSurveyQuestionPreviewApi.mockResolvedValueOnce(baseSuccessResponse)
    const wrapper = mountWidget()
    await flushPromises()
    await wrapper.vm.$nextTick()
    expect(wrapper.text()).toContain('Q1')
    expect(wrapper.text()).toContain('desc')
  })

  it('renders the FlotoNoData panel when API reports noData', async () => {
    getSurveyQuestionPreviewApi.mockResolvedValueOnce({
      ...baseSuccessResponse,
      data: { noData: true },
    })
    const wrapper = mountWidget()
    await flushPromises()
    await wrapper.vm.$nextTick()
    expect(wrapper.find('.no-data').exists()).toBe(true)
  })

  it('renders FlotoLoadError on rejection', async () => {
    getSurveyQuestionPreviewApi.mockRejectedValueOnce({
      response: { status: 500, data: { userMessage: 'srv' } },
    })
    const wrapper = mountWidget()
    await flushPromises()
    // FlotoLoadError is globally stubbed — check via the stub class
    expect(wrapper.find('.stub-FlotoLoadError').exists()).toBe(true)
  })

  it('overall question shows total/responded/not-responded/waiting counts', async () => {
    getSurveyQuestionPreviewApi.mockResolvedValueOnce(baseSuccessResponse)
    const wrapper = mountWidget()
    await flushPromises()
    await wrapper.vm.$nextTick()
    expect(wrapper.text()).toContain('total_request')
    expect(wrapper.text()).toContain('responded')
    expect(wrapper.text()).toContain('notresponded')
    expect(wrapper.text()).toContain('waiting_for_response')
  })

  it('non-overall question hides waiting-for-response counter, shows question_answered etc.', async () => {
    getSurveyQuestionPreviewApi.mockResolvedValueOnce({
      ...baseSuccessResponse,
      questionInfo: { ...baseSuccessResponse.questionInfo, type: 'rating' },
    })
    const wrapper = mountWidget()
    await flushPromises()
    await wrapper.vm.$nextTick()
    expect(wrapper.text()).toContain('overall_response')
    expect(wrapper.text()).toContain('question_answered')
    expect(wrapper.text()).toContain('question_notanswered')
  })

  it('handleVisulizationTypeChange calls updateQuestionWidgetApi and refetches', async () => {
    getSurveyQuestionPreviewApi.mockResolvedValue(baseSuccessResponse)
    updateQuestionWidgetApi.mockResolvedValueOnce({})
    const wrapper = mountWidget()
    await flushPromises()
    getSurveyQuestionPreviewApi.mockClear()
    await wrapper.vm.handleVisulizationTypeChange('column')
    await flushPromises()
    expect(updateQuestionWidgetApi).toHaveBeenCalledWith(100, 'column')
    expect(getSurveyQuestionPreviewApi).toHaveBeenCalled()
  })

  it('refetches when filters prop changes', async () => {
    getSurveyQuestionPreviewApi.mockResolvedValue(baseSuccessResponse)
    const wrapper = mountWidget()
    await flushPromises()
    getSurveyQuestionPreviewApi.mockClear()
    await wrapper.setProps({ filters: { from: 1, to: 2 } })
    await flushPromises()
    expect(getSurveyQuestionPreviewApi).toHaveBeenCalledWith(100, { from: 1, to: 2 })
  })

  it('refetches when isOutOfSync becomes true', async () => {
    getSurveyQuestionPreviewApi.mockResolvedValue(baseSuccessResponse)
    const wrapper = mountWidget({ isOutOfSync: false })
    await flushPromises()
    getSurveyQuestionPreviewApi.mockClear()
    await wrapper.setProps({ isOutOfSync: true })
    await flushPromises()
    expect(getSurveyQuestionPreviewApi).toHaveBeenCalled()
  })

  it('declares dashlet + filters as required props', () => {
    expect(QuestionWidgetView.props.dashlet.required).toBe(true)
    expect(QuestionWidgetView.props.filters.required).toBe(true)
    expect(QuestionWidgetView.props.disabled.default).toBe(false)
    expect(QuestionWidgetView.props.isOutOfSync.default).toBe(false)
  })
})

// MDropdown's #trigger/#menu and MTooltip's #trigger are dropped by the global stubs,
// so the visualization-type menu is never rendered.
describe('QuestionWidgetView — visualization menu and chart fallbacks', () => {
  const menuStubs = {
    FlotoLoadError: FlotoLoadErrorStub,
    MTooltip: { name: 'MTooltip', template: '<span><slot name="trigger" /><slot /></span>' },
    MDropdown: {
      name: 'MDropdown',
      template: '<div class="dropdown"><slot name="trigger" /><slot name="menu" /></div>',
    },
    MMenu: { name: 'MMenu', template: '<div class="menu"><slot /></div>' },
    MMenuItem: { name: 'MMenuItem', template: '<div class="menu-item"><slot /></div>' },
    MButton: { name: 'MButton', template: '<button><slot /></button>' },
    MIcon: { name: 'MIcon', props: ['name'], template: '<i :data-name="name" />' },
    MRow: { name: 'MRow', template: '<div><slot /></div>' },
    MCol: { name: 'MCol', template: '<div><slot /></div>' },
    MLoader: { name: 'MLoader', template: '<div class="loader" />' },
    FlotoNoData: { name: 'FlotoNoData', template: '<div class="no-data-stub" />' },
  }

  const mountMenu = async (props = {}) => {
    const wrapper = mount(QuestionWidgetView, {
      props: { ...baseProps, ...props },
      global: { stubs: menuStubs },
    })
    await flushPromises()
    await flushPromises()
    return wrapper
  }

  beforeEach(() => {
    vi.clearAllMocks()
    getSurveyQuestionPreviewApi.mockReset().mockResolvedValue(baseSuccessResponse)
    updateQuestionWidgetApi.mockReset().mockResolvedValue({})
    buildChartSeries.mockReturnValue({ series: [{ name: 'Yes', y: 4 }], categories: ['a'] })
  })

  describe('header', () => {
    it('shows the widget name', async () => {
      const wrapper = await mountMenu()
      expect(wrapper.find('h5').text()).toBe('Q1')
    })

    it('shows an info tooltip carrying the widget description', async () => {
      const wrapper = await mountMenu()
      const tooltip = wrapper.findComponent({ name: 'MTooltip' })
      expect(tooltip.exists()).toBe(true)
      expect(tooltip.find('[data-name="info-circle"]').exists()).toBe(true)
      expect(tooltip.text()).toContain('desc')
    })

    it('omits the tooltip when the widget has no description', async () => {
      getSurveyQuestionPreviewApi.mockResolvedValue({
        ...baseSuccessResponse,
        widget: { ...baseSuccessResponse.widget, description: '' },
      })
      const wrapper = await mountMenu()
      expect(wrapper.findComponent({ name: 'MTooltip' }).exists()).toBe(false)
    })

    it('renders the overflow trigger', async () => {
      const wrapper = await mountMenu()
      expect(wrapper.find('[data-name="ellipsis-v"]').exists()).toBe(true)
    })
  })

  describe('visualization menu', () => {
    it('offers pie, column and bar with their icons', async () => {
      const wrapper = await mountMenu()
      const items = wrapper.findAll('.menu-item')
      expect(items).toHaveLength(3)
      expect(items[0].text()).toContain('pie-chart')
      expect(items[0].find('[data-name="dashboard-pie-chart"]').exists()).toBe(true)
      expect(items[1].find('[data-name="dashboard-column-chart"]').exists()).toBe(true)
      expect(items[2].find('[data-name="dashboard-bar-chart"]').exists()).toBe(true)
    })

    it('dims the icons of the types that are not currently selected', async () => {
      const wrapper = await mountMenu()
      const items = wrapper.findAll('.menu-item')
      // widget.visulizationType is 'pie'
      expect(items[0].find('i').classes()).not.toContain('text-neutral-light')
      expect(items[1].find('i').classes()).toContain('text-neutral-light')
      expect(items[2].find('i').classes()).toContain('text-neutral-light')
    })

    it('persists the chosen type and refetches the widget', async () => {
      const wrapper = await mountMenu()
      getSurveyQuestionPreviewApi.mockClear()
      await wrapper.findAll('.menu-item')[2].trigger('click')
      expect(updateQuestionWidgetApi).toHaveBeenCalledWith(100, 'bar')
      await flushPromises()
      expect(getSurveyQuestionPreviewApi).toHaveBeenCalledWith(100, baseProps.filters)
    })
  })

  describe('chart orientation', () => {
    it('stays horizontal for a pie widget', async () => {
      const wrapper = await mountMenu()
      expect(wrapper.findComponent({ name: 'ChartOptions' }).props('vertical')).toBe(false)
    })

    it('switches to vertical for a vertical-bar widget', async () => {
      getSurveyQuestionPreviewApi.mockResolvedValue({
        ...baseSuccessResponse,
        widget: { ...baseSuccessResponse.widget, visulizationType: 'vertical_bar' },
      })
      const wrapper = await mountMenu()
      expect(wrapper.findComponent({ name: 'ChartOptions' }).props('vertical')).toBe(true)
    })
  })

  describe('chart rendering', () => {
    it('passes the built categories through to the chart options', async () => {
      const wrapper = await mountMenu()
      expect(wrapper.findComponent({ name: 'ChartOptions' }).props('categories')).toEqual(['a'])
    })

    it('falls back to an empty category list when the builder returns none', async () => {
      buildChartSeries.mockReturnValue({ series: [{ name: 'Yes', y: 4 }] })
      const wrapper = await mountMenu()
      expect(wrapper.findComponent({ name: 'ChartOptions' }).props('categories')).toEqual([])
    })

    it('renders the chart once the series has points', async () => {
      const wrapper = await mountMenu()
      expect(wrapper.findComponent({ name: 'Chart' }).exists()).toBe(true)
    })

    it('shows a building placeholder while the series is empty', async () => {
      buildChartSeries.mockReturnValue({ series: [], categories: [] })
      const wrapper = await mountMenu()
      expect(wrapper.findComponent({ name: 'Chart' }).exists()).toBe(false)
      expect(wrapper.text()).toContain('Building Chart...')
    })
  })

  describe('error states', () => {
    it('surfaces the server message for a 404', async () => {
      getSurveyQuestionPreviewApi.mockRejectedValue({
        response: { status: 404, data: { userMessage: 'Widget removed' } },
      })
      const wrapper = await mountMenu()
      const err = wrapper.findComponent({ name: 'FlotoLoadError' })
      expect(err.props('message')).toBe('Widget removed')
      expect(err.props('authorizationError')).toBe(false)
      expect(err.find('button').exists()).toBe(false)
    })

    it('flags an authorization error and offers a reload for a 403', async () => {
      getSurveyQuestionPreviewApi.mockRejectedValue({ response: { status: 403 } })
      const wrapper = await mountMenu()
      const err = wrapper.findComponent({ name: 'FlotoLoadError' })
      expect(err.props('message')).toBeUndefined()
      expect(err.props('authorizationError')).toBe(true)
      expect(err.find('button').text()).toBe('reload')
    })

    it('refetches when the reload button is clicked', async () => {
      getSurveyQuestionPreviewApi.mockRejectedValue({ response: { status: 500 } })
      const wrapper = await mountMenu()
      getSurveyQuestionPreviewApi.mockClear().mockResolvedValue(baseSuccessResponse)
      await wrapper.findComponent({ name: 'FlotoLoadError' }).find('button').trigger('click')
      expect(getSurveyQuestionPreviewApi).toHaveBeenCalledTimes(1)
    })

    it('renders the no-data panel when the widget reports none', async () => {
      getSurveyQuestionPreviewApi.mockResolvedValue({
        ...baseSuccessResponse,
        data: { noData: true },
      })
      const wrapper = await mountMenu()
      expect(wrapper.findComponent({ name: 'FlotoNoData' }).exists()).toBe(true)
      expect(wrapper.findComponent({ name: 'ChartOptions' }).exists()).toBe(false)
    })
  })

  describe('refetch triggers', () => {
    it('refetches when the filters change', async () => {
      const wrapper = await mountMenu()
      getSurveyQuestionPreviewApi.mockClear()
      await wrapper.setProps({ filters: { from: 1, to: 2 } })
      await flushPromises()
      expect(getSurveyQuestionPreviewApi).toHaveBeenCalledWith(100, { from: 1, to: 2 })
    })

    it('refetches when the widget goes out of sync', async () => {
      const wrapper = await mountMenu({ isOutOfSync: false })
      getSurveyQuestionPreviewApi.mockClear()
      await wrapper.setProps({ isOutOfSync: true })
      await flushPromises()
      expect(getSurveyQuestionPreviewApi).toHaveBeenCalledTimes(1)
    })

    it('does not refetch when the widget comes back into sync', async () => {
      const wrapper = await mountMenu({ isOutOfSync: true })
      getSurveyQuestionPreviewApi.mockClear()
      await wrapper.setProps({ isOutOfSync: false })
      await flushPromises()
      expect(getSurveyQuestionPreviewApi).not.toHaveBeenCalled()
    })
  })
})
