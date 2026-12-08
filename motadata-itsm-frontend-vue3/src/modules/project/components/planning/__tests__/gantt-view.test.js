import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest'
import { ref, nextTick } from 'vue'
import { mount, flushPromises } from '@vue/test-utils'

vi.mock('@utils/auth', () => ({ getCurrentUser: () => ({}) }))
vi.mock('@/utils/color', () => ({ resolveCssVar: () => '#64748b' }))
vi.mock('@/composables/useI18n', () => ({
  useI18n: () => ({
    t: (k, p) => (p ? `${k}:${JSON.stringify(p)}` : k),
    tc: (k, n, p) => (p ? `${k}:${p.count}` : k),
  }),
}))
vi.mock('@/state/auth/helpers', () => ({ useAuthComputed: () => ({ isRtl: ref(false) }) }))
vi.mock('@/state/task/helpers', () => ({
  useTaskComputed: () => ({ taskTypeOptions: ref([{ id: 99, systemName: 'Milestone' }]) }),
  useTaskMethods: () => ({ fetchTaskType: vi.fn() }),
}))
vi.mock('@/state/technician/helpers', () => ({
  useTechnicianComputed: () => ({ technicianOptions: ref([{ key: 5, name: 'Kavita Rao' }]) }),
  useTechnicianMethods: () => ({ fetchTechnicians: vi.fn() }),
}))
vi.mock('@/state/status/helpers', () => ({
  useStatusMethods: () => ({
    findStatus: (_, name) => (name === 'closed' ? { id: 9 } : undefined),
    findStatusFromId: () => ({ name: 'Open', color: '#3d8bd0' }),
    fetchTaskStatus: vi.fn(),
  }),
}))
vi.mock('@/state/priority', () => ({
  usePriorityComputed: () => ({
    priorityOptions: ref([{ id: 3, key: 3, text: 'High', color: '#f97316' }]),
  }),
  usePriorityMethods: () => ({ fetchPriorities: vi.fn() }),
}))
vi.mock('../../project-task/api', () => ({ getPlanningTasksApi: vi.fn() }))

// The chart itself is Highcharts' job (covered in gantt-chart-options.test.js); this stub
// records the options and hands the view a fake instance through `callback`.
const fakeChart = {
  chartWidth: 900,
  options: {
    exporting: {
      buttons: { contextButton: { menuClassName: 'highcharts-contextmenu', menuItems: ['a'] } },
    },
  },
  exporting: {
    openMenu: false,
    contextMenu: vi.fn(),
    svgElements: [{ menuClassName: 'highcharts-contextmenu', setState: vi.fn() }],
  },
  plotLeft: 280,
  pointer: { normalize: (e) => ({ chartX: e.clientX }) },
  xAxis: [{ toValue: vi.fn() }],
}
const rendered = { options: null, mounts: 0 }
vi.mock('@/components/chart/highchart.vue', () => ({
  default: {
    name: 'HighchartComponent',
    props: ['options', 'callback', 'highcharts', 'constructorType'],
    mounted() {
      rendered.options = this.options
      rendered.mounts += 1
      this.callback?.(fakeChart)
    },
    template: '<div class="chart-stub" />',
  },
}))

import GanttView from '../gantt-view.vue'
import { getPlanningTasksApi } from '../../project-task/api'

const day = (y, m, d) => new Date(y, m - 1, d).getTime()

const plan = () => [
  {
    id: 's1',
    type: 'summary_task',
    name: 'Implementation',
    completion: '49',
    timeRange: { startTime: day(2026, 3, 2), endTime: day(2026, 3, 20) },
    children: [
      {
        taskId: 1,
        type: 'task',
        name: 'TA-1',
        subject: 'Environment build-out',
        statusId: 2,
        technicianId: 5,
        completion: '50',
        timeRange: { startTime: day(2026, 3, 2), endTime: day(2026, 3, 10) },
      },
      {
        taskId: 2,
        type: 'task',
        name: 'TA-2',
        subject: 'Charter approved',
        taskTypeId: 99,
        statusId: 2,
        timeRange: { startTime: day(2026, 3, 15), endTime: day(2026, 3, 15) },
      },
    ],
  },
]

const baseProps = {
  resourceId: 1,
  resource: { id: 1, name: 'P1', displayName: 'Project 1' },
  moduleName: 'project',
}

const stubs = {
  FlotoContentLoader: {
    props: ['loading'],
    template: '<div :data-loading="String(loading)"><slot /></div>',
  },
  MTooltip: { template: '<div><slot name="trigger" /></div>' },
  MButton: { template: '<button v-bind="$attrs"><slot /></button>' },
  MIcon: { template: '<i />' },
  MInput: {
    props: ['modelValue'],
    emits: ['update:modelValue'],
    template:
      '<input class="plan-search-input" :value="modelValue" @input="$emit(\'update:modelValue\', $event.target.value)" />',
  },
  MRadioGroup: {
    name: 'MRadioGroup',
    props: ['modelValue'],
    emits: ['update:modelValue'],
    template: '<div><slot /></div>',
  },
  MRadio: { props: ['value'], template: '<span><slot /></span>' },
  FlotoTaskDrawer: { name: 'FlotoTaskDrawer', props: ['defaultTask'], template: '<div />' },
}

const mountGantt = async (props = {}) => {
  const wrapper = mount(GanttView, { props: { ...baseProps, ...props }, global: { stubs } })
  await flushPromises()
  return wrapper
}

const rowKeys = () => rendered.options.series.flatMap((s) => s.data).map((p) => p.id)

describe('GanttView', () => {
  beforeEach(() => {
    vi.useFakeTimers({ toFake: ['Date'] })
    vi.setSystemTime(new Date(2026, 2, 12, 10))
    vi.clearAllMocks()
    rendered.options = null
    rendered.mounts = 0
    getPlanningTasksApi.mockResolvedValue({ hierarchy: plan(), items: [] })
  })
  afterEach(() => vi.useRealTimers())

  it('opens on the month holding the plan', async () => {
    const wrapper = await mountGantt()
    expect(wrapper.find('#gantt-period-title').text()).toBe('March 2026')
    expect(wrapper.text()).toContain('gantt_items_in_month:2')
  })

  it('charts the phase with its task and milestone', async () => {
    await mountGantt()
    expect(rowKeys()).toEqual(['summary-s1', 'task-1', 'task-2'])
    expect(rendered.options.xAxis[0].min).toBe(day(2026, 3, 1))
  })

  it('switches grain and steps through periods, redrawing the chart', async () => {
    const wrapper = await mountGantt()
    const mounts = rendered.mounts
    wrapper.findComponent({ name: 'MRadioGroup' }).vm.$emit('update:modelValue', 'week')
    await nextTick()
    expect(wrapper.find('#gantt-period-title').text()).toBe('March 1 – 7, 2026')
    await wrapper.find('#gantt-next').trigger('click')
    expect(wrapper.find('#gantt-period-title').text()).toBe('March 8 – 14, 2026')
    expect(rendered.mounts).toBeGreaterThan(mounts)
    expect(rendered.options.xAxis[0].min).toBe(day(2026, 3, 8))
  })

  it('keeps the whole plan on the chart when nothing is scheduled in the period', async () => {
    const wrapper = await mountGantt()
    const planSize = rendered.options.series[0].data.length
    await wrapper.find('#gantt-next').trigger('click')
    expect(wrapper.find('.chart-stub').exists()).toBe(true)
    expect(rendered.options.series[0].data).toHaveLength(planSize)
    expect(wrapper.text()).toContain('gantt_items_in_month:0')
  })

  it('zooms into a drag selection and resets from the header', async () => {
    const wrapper = await mountGantt()
    rendered.options.chart.events.selection({
      xAxis: [{ min: day(2026, 3, 3) + 3600e3, max: day(2026, 3, 6) }],
    })
    await nextTick()
    expect(wrapper.find('#gantt-period-title').text()).toBe('Mar 3 – Mar 5, 2026')
    expect(wrapper.text()).toContain('gantt_items_in_range')
    await wrapper.find('#gantt-reset-zoom').trigger('click')
    expect(wrapper.find('#gantt-period-title').text()).toBe('March 2026')
  })

  it('opens the read-only task drawer from a bar', async () => {
    const wrapper = await mountGantt()
    rendered.options.plotOptions.series.point.events.click.call({
      options: { rowKey: 'task-1' },
    })
    await nextTick()
    const drawer = wrapper.findComponent({ name: 'FlotoTaskDrawer' })
    expect(drawer.props('defaultTask')).toMatchObject({ id: 1, taskId: 1 })
  })

  it('searches the plan from the PLAN header', async () => {
    const wrapper = await mountGantt()
    await wrapper.find('#gantt-plan-search').trigger('click')
    vi.useFakeTimers()
    try {
      await wrapper.find('.plan-search-input').setValue('charter')
      expect(rowKeys()).toEqual(['summary-s1', 'task-1', 'task-2'])
      await vi.advanceTimersByTimeAsync(300)
      expect(rowKeys()).toEqual(['summary-s1', 'task-2'])
      await wrapper.find('.plan-search-input').setValue('zzz')
      await vi.advanceTimersByTimeAsync(300)
    } finally {
      vi.useRealTimers()
    }
    expect(wrapper.find('#gantt-empty').text()).toContain('gantt_no_match')
  })

  describe('search debounce', () => {
    const openSearch = async (wrapper) => {
      await wrapper.find('#gantt-plan-search').trigger('click')
      vi.useFakeTimers()
    }

    it('resets the rows at once when the term is cleared, without waiting out the debounce', async () => {
      const wrapper = await mountGantt()
      await openSearch(wrapper)
      try {
        await wrapper.find('.plan-search-input').setValue('charter')
        await vi.advanceTimersByTimeAsync(300)
        expect(rowKeys()).toEqual(['summary-s1', 'task-2'])
        await wrapper.find('.plan-search-input').setValue('')
        expect(rowKeys()).toEqual(['summary-s1', 'task-1', 'task-2'])
      } finally {
        vi.useRealTimers()
      }
    })

    it('drops a pending keystroke when the term is cleared before 300ms', async () => {
      const wrapper = await mountGantt()
      await openSearch(wrapper)
      try {
        await wrapper.find('.plan-search-input').setValue('charter')
        await vi.advanceTimersByTimeAsync(299)
        expect(rowKeys()).toEqual(['summary-s1', 'task-1', 'task-2'])
        await wrapper.find('.plan-search-input').setValue('')
        await vi.advanceTimersByTimeAsync(1000)
        expect(rowKeys()).toEqual(['summary-s1', 'task-1', 'task-2'])
      } finally {
        vi.useRealTimers()
      }
    })
  })

  describe('PLAN header sizing', () => {
    it('exposes the plan width and header height as CSS variables on the root', async () => {
      const wrapper = await mountGantt()
      const style = wrapper.element.style
      expect(style.getPropertyValue('--gantt-plan-w')).toMatch(/^\d+px$/)
      expect(style.getPropertyValue('--gantt-header-h')).toMatch(/^\d+px$/)
    })

    it('sizes the PLAN header cell from the variables, not inline styles', async () => {
      const wrapper = await mountGantt()
      const cell = wrapper.find('#gantt-plan-search').element.closest('.justify-between')
      expect(cell.getAttribute('style')).toBeNull()
      expect(cell.className).toContain('h-[var(--gantt-header-h)]')
      expect(cell.className).toContain('w-[var(--gantt-plan-w)]')
    })
  })

  describe('stale responses', () => {
    const deferred = () => {
      let resolve
      const promise = new Promise((r) => (resolve = r))
      return { promise, resolve }
    }
    const withTasks = (subject) => ({
      hierarchy: [
        {
          taskId: 7,
          type: 'task',
          name: 'TA-7',
          subject,
          statusId: 2,
          timeRange: { startTime: day(2026, 3, 2), endTime: day(2026, 3, 5) },
        },
      ],
    })
    const loadingFlag = (wrapper) => wrapper.find('[data-loading]').attributes('data-loading')

    it('keeps the newest result when an older request resolves last', async () => {
      const first = deferred()
      const second = deferred()
      getPlanningTasksApi.mockReset()
      getPlanningTasksApi.mockReturnValueOnce(first.promise).mockReturnValueOnce(second.promise)
      const wrapper = mount(GanttView, { props: baseProps, global: { stubs } })
      await wrapper.setProps({ resourceId: 2 })
      second.resolve(withTasks('Newest'))
      await flushPromises()
      expect(rowKeys()).toEqual(['task-7'])
      expect(loadingFlag(wrapper)).toBe('false')
      first.resolve({ hierarchy: plan() })
      await flushPromises()
      expect(rowKeys()).toEqual(['task-7'])
      expect(loadingFlag(wrapper)).toBe('false')
    })

    it('stays loading until the newest request settles, whatever the older one does', async () => {
      const first = deferred()
      const second = deferred()
      getPlanningTasksApi.mockReset()
      getPlanningTasksApi.mockReturnValueOnce(first.promise).mockReturnValueOnce(second.promise)
      const wrapper = mount(GanttView, { props: baseProps, global: { stubs } })
      await wrapper.setProps({ qualification: { type: 'FlatQualificationRest', quals: [] } })
      first.resolve({ hierarchy: plan() })
      await flushPromises()
      expect(loadingFlag(wrapper)).toBe('true')
      expect(rendered.options).toBeNull()
      second.resolve(withTasks('Newest'))
      await flushPromises()
      expect(loadingFlag(wrapper)).toBe('false')
      expect(rowKeys()).toEqual(['task-7'])
    })

    it('ignores a stale rejection that lands after the newest result', async () => {
      const first = deferred()
      getPlanningTasksApi.mockReset()
      getPlanningTasksApi
        .mockReturnValueOnce(first.promise)
        .mockResolvedValueOnce(withTasks('Newest'))
      const wrapper = mount(GanttView, { props: baseProps, global: { stubs } })
      await wrapper.setProps({ resourceId: 2 })
      await flushPromises()
      first.promise.catch(() => {})
      first.resolve(Promise.reject(new Error('boom')))
      await flushPromises()
      expect(rowKeys()).toEqual(['task-7'])
      expect(loadingFlag(wrapper)).toBe('false')
    })
  })

  describe('chart menu', () => {
    beforeEach(() => {
      fakeChart.exporting.openMenu = false
    })

    it("opens Highcharts' own menu from the header, right-aligned under it", async () => {
      const wrapper = await mountGantt()
      const button = wrapper.find('#gantt-chart-menu')
      await button.trigger('mousedown')
      await button.trigger('click')
      expect(fakeChart.exporting.contextMenu).toHaveBeenCalledWith(
        'highcharts-contextmenu',
        ['a'],
        900,
        0,
        0,
        0,
        // Highcharts' own hidden button, so its menu cleanup has the state it expects.
        fakeChart.exporting.svgElements[0]
      )
    })

    it('closes rather than reopens when the menu is already open', async () => {
      const wrapper = await mountGantt()
      fakeChart.exporting.openMenu = true
      const button = wrapper.find('#gantt-chart-menu')
      await button.trigger('mousedown')
      await button.trigger('click')
      expect(fakeChart.exporting.contextMenu).not.toHaveBeenCalled()
    })

    it('sits after the Week / Month / Quarter switch', async () => {
      const wrapper = await mountGantt()
      const html = wrapper.html()
      expect(html.indexOf('gantt-chart-menu')).toBeGreaterThan(html.indexOf('gantt-grain-toggle'))
    })

    it('is hidden when there is nothing to export', async () => {
      getPlanningTasksApi.mockResolvedValue({ hierarchy: [], items: [] })
      const wrapper = await mountGantt()
      expect(wrapper.find('#gantt-chart-menu').exists()).toBe(false)
    })
  })

  // priorityOptions label each priority as `text`; reading `name` left the tooltip blank.
  it('names the priority in the tooltip', async () => {
    getPlanningTasksApi.mockResolvedValue({
      hierarchy: [{ ...plan()[0], children: [{ ...plan()[0].children[0], priorityId: 3 }] }],
      items: [],
    })
    await mountGantt()
    const tip = rendered.options.tooltip.formatter.call({
      point: { options: { rowKey: 'task-1' } },
    })
    expect(tip).toContain('High')
  })

  it('shows the PLAN label beside the search icon', async () => {
    const wrapper = await mountGantt()
    const header = wrapper.find('#gantt-plan-search').element.closest('.justify-between')
    expect(header.textContent).toContain('gantt_plan')
  })

  // Exporting builds its copy through the same callback; tracking it broke the menu after
  // the first download.
  it('keeps the live chart when an export copy reports in', async () => {
    const wrapper = await mountGantt()
    const callback = wrapper.findComponent({ name: 'HighchartComponent' }).props('callback')
    callback({ options: { chart: { forExport: true } } })
    const button = wrapper.find('#gantt-chart-menu')
    await button.trigger('mousedown')
    await button.trigger('click')
    expect(fakeChart.exporting.contextMenu).toHaveBeenCalled()
  })

  it("titles the series with the project, as the old chart's export did", async () => {
    await mountGantt()
    expect(rendered.options.series[0].name).toBe('P1: Project 1')
  })

  // The Gantt view previously sent no filter at all, so the applied task filter was
  // ignored in this pane — these lock the qualification into the request.
  describe('qualification', () => {
    const qual = {
      type: 'FlatQualificationRest',
      quals: [{ type: 'RelationalQualificationRest' }],
    }

    it('sends the qualification with the fetch', async () => {
      await mountGantt({ qualification: qual })
      expect(getPlanningTasksApi).toHaveBeenCalledWith(
        expect.objectContaining({ moduleName: 'project', qualification: qual }),
        1
      )
    })

    it('refetches when the qualification changes or clears', async () => {
      const wrapper = await mountGantt()
      expect(getPlanningTasksApi).toHaveBeenCalledTimes(1)
      await wrapper.setProps({ qualification: qual })
      expect(getPlanningTasksApi).toHaveBeenLastCalledWith(
        expect.objectContaining({ qualification: qual }),
        1
      )
      await wrapper.setProps({ qualification: undefined })
      expect(getPlanningTasksApi).toHaveBeenLastCalledWith(
        expect.objectContaining({ qualification: undefined }),
        1
      )
    })

    it('empties the chart when a filtered fetch matches nothing', async () => {
      getPlanningTasksApi.mockResolvedValue({ hierarchy: [], items: [] })
      const wrapper = await mountGantt({ qualification: qual })
      expect(wrapper.find('#gantt-empty').exists()).toBe(true)
    })
  })
})
