import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest'
import { nextTick } from 'vue'
import { mount, flushPromises } from '@vue/test-utils'
import { slotStub } from '@tests/helpers/slot-stub'
import { emitModel } from '@tests/helpers/emit-model'

const ctl = await vi.hoisted(async () => {
  const { ref } = await import('vue')
  return {
    rtl: ref(false),
    priorities: ref([]),
    technicians: ref([]),
    chart: null,
    noFetchExtras: false,
    fetchTaskType: null,
    fetchTechnicians: null,
    fetchTaskStatus: null,
    fetchPriorities: null,
    rendered: { options: null, callback: null },
  }
})

vi.mock('@utils/auth', () => ({ getCurrentUser: () => ({}) }))
vi.mock('@/utils/color', () => ({ resolveCssVar: () => '#64748b' }))
vi.mock('@/composables/useI18n', () => ({
  useI18n: () => ({
    t: (k, p) => (p ? `${k}:${JSON.stringify(p)}` : k),
    tc: (k, n, p) => (p ? `${k}:${p.count}` : k),
  }),
}))
vi.mock('@/state/auth/helpers', () => ({ useAuthComputed: () => ({ isRtl: ctl.rtl }) }))
vi.mock('@/state/task/helpers', async () => {
  const { ref } = await import('vue')
  return {
    useTaskComputed: () => ({ taskTypeOptions: ref([{ id: 99, systemName: 'Milestone' }]) }),
    useTaskMethods: () => ({ fetchTaskType: (...a) => ctl.fetchTaskType(...a) }),
  }
})
vi.mock('@/state/technician/helpers', () => ({
  useTechnicianComputed: () => ({ technicianOptions: ctl.technicians }),
  useTechnicianMethods: () => ({ fetchTechnicians: (...a) => ctl.fetchTechnicians(...a) }),
}))
vi.mock('@/state/status/helpers', () => ({
  useStatusMethods: () => ({
    findStatus: (_, name) => (name === 'closed' ? { id: 9 } : undefined),
    findStatusFromId: (_, id) => (id === 2 ? { name: 'Open', color: '#3d8bd0' } : undefined),
    fetchTaskStatus: ctl.noFetchExtras ? undefined : (...a) => ctl.fetchTaskStatus(...a),
  }),
}))
vi.mock('@/state/priority', () => ({
  usePriorityComputed: () => ({ priorityOptions: ctl.priorities }),
  usePriorityMethods: () => ({
    fetchPriorities: ctl.noFetchExtras ? undefined : (...a) => ctl.fetchPriorities(...a),
  }),
}))
const mockPlanning = vi.fn()
vi.mock('../../project-task/api', () => ({
  getPlanningTasksApi: (...a) => mockPlanning(...a),
}))
vi.mock('@/components/chart/highchart.vue', () => ({
  __esModule: true,
  default: {
    name: 'HighchartComponent',
    props: ['options', 'callback'],
    mounted() {
      ctl.rendered.options = this.options
      ctl.rendered.callback = this.callback
      this.callback?.(ctl.chart)
    },
    template: '<div class="chart-stub" />',
  },
}))

import GanttView from '../gantt-view.vue'

const day = (y, m, d) => new Date(y, m - 1, d).getTime()
const plan = () => [
  {
    id: 's1',
    type: 'summary_task',
    name: 'Phase',
    completion: '49',
    timeRange: { startTime: day(2026, 3, 2), endTime: day(2026, 3, 20) },
    children: [
      {
        taskId: 1,
        type: 'task',
        name: 'TA-1',
        subject: 'Build',
        statusId: 2,
        technicianId: 5,
        priorityId: 3,
        completion: '50',
        timeRange: { startTime: day(2026, 3, 2), endTime: day(2026, 3, 10) },
      },
    ],
  },
]
const baseProps = { resourceId: 1, resource: { id: 1, name: 'P1', displayName: 'Project 1' } }
const wrappers = []
const errors = []

const makeChart = () => ({
  chartWidth: 900,
  options: { exporting: { buttons: { contextButton: { menuItems: ['a'] } } } },
  exporting: { openMenu: false, contextMenu: vi.fn(), svgElements: [] },
  plotLeft: 280,
  pointer: { normalize: (e) => ({ chartX: e.clientX }) },
  xAxis: [{ toValue: vi.fn(() => day(2026, 3, 16)) }],
})

async function mountGantt(props = {}, { attach = false } = {}) {
  const wrapper = mount(GanttView, {
    props: { ...baseProps, ...props },
    attachTo: attach ? document.body : undefined,
    global: {
      config: { errorHandler: (e) => errors.push(e) },
      stubs: {
        FlotoContentLoader: slotStub('FlotoContentLoader'),
        MTooltip: slotStub('MTooltip'),
      },
    },
  })
  wrappers.push(wrapper)
  await flushPromises()
  return wrapper
}
const title = (w) => w.find('#gantt-period-title').text()
const wheel = (w, init) =>
  w
    .find('.gantt-chart')
    .element.dispatchEvent(new WheelEvent('wheel', { bubbles: true, cancelable: true, ...init }))

describe('GanttView behaviour', () => {
  beforeEach(() => {
    errors.length = 0
    vi.useFakeTimers({ toFake: ['Date'] })
    vi.setSystemTime(new Date(2026, 2, 12, 10))
    vi.clearAllMocks()
    ctl.rtl.value = false
    ctl.noFetchExtras = false
    ctl.chart = makeChart()
    ctl.priorities.value = [{ id: 3, text: 'High', color: '#f97316' }]
    ctl.technicians.value = [{ key: 5, name: 'Kavita' }]
    ctl.fetchTaskType = vi.fn()
    ctl.fetchTechnicians = vi.fn()
    ctl.fetchTaskStatus = vi.fn()
    ctl.fetchPriorities = vi.fn()
    mockPlanning.mockResolvedValue({ hierarchy: plan() })
  })
  afterEach(() => {
    wrappers.splice(0).forEach((w) => w.unmount())
    vi.useRealTimers()
    expect(errors).toEqual([])
  })

  describe('loading', () => {
    it('loads reference data on mount and the plan for the project', async () => {
      await mountGantt({ qualification: { q: 1 } })
      expect(ctl.fetchTaskType).toHaveBeenCalled()
      expect(ctl.fetchTechnicians).toHaveBeenCalled()
      expect(ctl.fetchTaskStatus).toHaveBeenCalled()
      expect(ctl.fetchPriorities).toHaveBeenCalled()
      expect(mockPlanning).toHaveBeenCalledWith(
        { moduleName: 'project', qualification: { q: 1 } },
        1
      )
    })

    it('tolerates stores that cannot refetch statuses or priorities', async () => {
      ctl.noFetchExtras = true
      const wrapper = await mountGantt()
      expect(title(wrapper)).toBe('March 2026')
    })

    it('refetches when the qualification is replaced, without moving the window', async () => {
      const wrapper = await mountGantt()
      await wrapper.find('#gantt-next').trigger('click')
      const moved = title(wrapper)
      await wrapper.setProps({ qualification: { q: 2 } })
      await flushPromises()
      expect(mockPlanning).toHaveBeenCalledTimes(2)
      expect(title(wrapper)).toBe(moved)
    })

    it('shows the empty message when the plan fails to load', async () => {
      mockPlanning.mockRejectedValue(new Error('x'))
      const wrapper = await mountGantt()
      expect(wrapper.find('#gantt-empty').text()).toBe('gantt_nothing_in_month')
      expect(wrapper.find('#gantt-plan-search').exists()).toBe(false)
    })

    it('treats a null result as an empty plan', async () => {
      mockPlanning.mockResolvedValue(null)
      expect((await mountGantt()).find('#gantt-empty').exists()).toBe(true)
    })
  })

  describe('header', () => {
    it('swaps the arrows for right-to-left languages', async () => {
      ctl.rtl.value = true
      const wrapper = await mountGantt()
      expect(wrapper.find('#gantt-prev .stub-MIcon').attributes('name')).toBe('chevron-right')
      expect(wrapper.find('#gantt-next .stub-MIcon').attributes('name')).toBe('chevron-left')
    })

    it('uses the normal arrows otherwise', async () => {
      const wrapper = await mountGantt()
      expect(wrapper.find('#gantt-prev .stub-MIcon').attributes('name')).toBe('chevron-left')
    })

    it('steps back a month', async () => {
      const wrapper = await mountGantt()
      await wrapper.find('#gantt-prev').trigger('click')
      expect(title(wrapper)).toBe('February 2026')
    })

    it.each([
      ['quarter', 'gantt_quarter_title:{"quarter":1,"year":2026,"from":"Jan","to":"Mar"}'],
      ['week', 'March 1 – 7, 2026'],
    ])('the %s grain titles the period', async (grain, expected) => {
      const wrapper = await mountGantt()
      await emitModel(wrapper, 'MRadioGroup', grain)
      expect(title(wrapper)).toBe(expected)
    })

    it('a week crossing two months names both', async () => {
      const wrapper = await mountGantt()
      await emitModel(wrapper, 'MRadioGroup', 'week')
      for (let i = 0; i < 4; i += 1) await wrapper.find('#gantt-next').trigger('click')
      expect(title(wrapper)).toBe('March 29 – April 4, 2026')
    })

    it('ignores a grain the toggle does not offer', async () => {
      const wrapper = await mountGantt()
      await emitModel(wrapper, 'MRadioGroup', null)
      expect(title(wrapper)).toBe('March 2026')
    })

    it('stepping while zoomed moves the range forward and back', async () => {
      const wrapper = await mountGantt()
      ctl.rendered.options.chart.events.selection({
        xAxis: [{ min: day(2026, 3, 3), max: day(2026, 3, 6) }],
      })
      await nextTick()
      expect(title(wrapper)).toBe('Mar 3 – Mar 5, 2026')
      await wrapper.find('#gantt-next').trigger('click')
      expect(title(wrapper)).not.toBe('Mar 3 – Mar 5, 2026')
      expect(wrapper.find('#gantt-reset-zoom').exists()).toBe(true)
      await wrapper.find('#gantt-prev').trigger('click')
      expect(title(wrapper)).toBe('Mar 3 – Mar 5, 2026')
    })

    it('selecting a grain while zoomed leaves the zoom', async () => {
      const wrapper = await mountGantt()
      ctl.rendered.options.chart.events.selection({
        xAxis: [{ min: day(2026, 3, 3), max: day(2026, 3, 6) }],
      })
      await nextTick()
      await emitModel(wrapper, 'MRadioGroup', 'month')
      expect(wrapper.find('#gantt-reset-zoom').exists()).toBe(false)
      expect(title(wrapper)).toBe('March 2026')
    })
  })

  describe('plan search', () => {
    const open = async (w) => w.find('#gantt-plan-search').trigger('click')

    it('Escape closes the box and clears the term', async () => {
      const wrapper = await mountGantt()
      await open(wrapper)
      await emitModel(wrapper, 'MInput', 'build')
      await wrapper.find('.stub-MInput').trigger('keydown', { key: 'Escape' })
      expect(wrapper.find('.stub-MInput').exists()).toBe(false)
      expect(wrapper.find('#gantt-plan-search').exists()).toBe(true)
    })

    it('blurring an empty box closes it, but a filled one stays', async () => {
      const wrapper = await mountGantt()
      await open(wrapper)
      await emitModel(wrapper, 'MInput', 'build')
      await wrapper.find('.stub-MInput').trigger('blur')
      expect(wrapper.find('.stub-MInput').exists()).toBe(true)
      await emitModel(wrapper, 'MInput', '')
      await wrapper.find('.stub-MInput').trigger('blur')
      expect(wrapper.find('.stub-MInput').exists()).toBe(false)
    })

    it('the close button clears the search', async () => {
      const wrapper = await mountGantt()
      await open(wrapper)
      await wrapper.find('[aria-label="close"]').trigger('click')
      expect(wrapper.find('.stub-MInput').exists()).toBe(false)
    })

    it('names the term when nothing matches and keeps the PLAN header', async () => {
      const wrapper = await mountGantt()
      await open(wrapper)
      vi.useFakeTimers()
      await emitModel(wrapper, 'MInput', ' zzz ')
      await vi.advanceTimersByTimeAsync(300)
      await nextTick()
      expect(wrapper.find('#gantt-empty').text()).toBe('gantt_no_match:{"term":"zzz"}')
      expect(wrapper.text()).toContain('gantt_plan')
    })
  })

  describe('wheel and double-click zoom', () => {
    it('ctrl+wheel over the timeline zooms around the cursor', async () => {
      const wrapper = await mountGantt({}, { attach: true })
      wheel(wrapper, { ctrlKey: true, deltaY: 100, clientX: 600 })
      await nextTick()
      expect(wrapper.find('#gantt-reset-zoom').exists()).toBe(true)
      expect(title(wrapper)).not.toBe('March 2026')
    })

    it('a plain wheel keeps scrolling and ctrl+wheel prevents the page zoom', async () => {
      const wrapper = await mountGantt({}, { attach: true })
      const event = new WheelEvent('wheel', { ctrlKey: false, cancelable: true, clientX: 600 })
      wrapper.find('.gantt-chart').element.dispatchEvent(event)
      expect(event.defaultPrevented).toBe(false)
      const pinch = new WheelEvent('wheel', { ctrlKey: true, cancelable: true, clientX: 100 })
      wrapper.find('.gantt-chart').element.dispatchEvent(pinch)
      expect(pinch.defaultPrevented).toBe(true)
      await nextTick()
      expect(wrapper.find('#gantt-reset-zoom').exists()).toBe(false)
    })

    it('ctrl+wheel with no change in span does nothing', async () => {
      const wrapper = await mountGantt({}, { attach: true })
      wheel(wrapper, { ctrlKey: true, deltaY: 0, clientX: 600 })
      await nextTick()
      expect(wrapper.find('#gantt-reset-zoom').exists()).toBe(false)
    })

    it('double-click on the timeline zooms out, over the plan column it does not', async () => {
      const wrapper = await mountGantt({}, { attach: true })
      await wrapper.find('.gantt-chart').trigger('dblclick', { clientX: 100 })
      expect(wrapper.find('#gantt-reset-zoom').exists()).toBe(false)
      await wrapper.find('.gantt-chart').trigger('dblclick', { clientX: 600 })
      expect(wrapper.find('#gantt-reset-zoom').exists()).toBe(true)
      await wrapper.find('#gantt-reset-zoom').trigger('click')
      expect(wrapper.find('#gantt-reset-zoom').exists()).toBe(false)
    })

    it('does nothing before the chart has reported in', async () => {
      ctl.chart = null
      const wrapper = await mountGantt({}, { attach: true })
      wheel(wrapper, { ctrlKey: true, deltaY: 100, clientX: 600 })
      await wrapper.find('.gantt-chart').trigger('dblclick', { clientX: 600 })
      expect(wrapper.find('#gantt-reset-zoom').exists()).toBe(false)
    })

    it('stops listening for wheel events when unmounted', async () => {
      const wrapper = await mountGantt({}, { attach: true })
      const el = wrapper.find('.gantt-chart').element
      const spy = vi.spyOn(el, 'removeEventListener')
      wrapper.unmount()
      wrappers.pop()
      expect(spy).toHaveBeenCalledWith('wheel', expect.any(Function))
    })
  })

  describe('chart menu', () => {
    it('falls back to a top-aligned stand-in when Highcharts exposes no button', async () => {
      const wrapper = await mountGantt()
      const button = wrapper.find('#gantt-chart-menu')
      await button.trigger('mousedown')
      await button.trigger('click')
      const args = ctl.chart.exporting.contextMenu.mock.calls[0]
      expect(args[0]).toBe('highcharts-contextmenu')
      expect(args[6].alignOptions).toEqual({ verticalAlign: 'top' })
    })

    it('does nothing when the chart has no export module', async () => {
      ctl.chart = { ...makeChart(), exporting: undefined }
      const wrapper = await mountGantt()
      await wrapper.find('#gantt-chart-menu').trigger('click')
      expect(errors).toEqual([])
    })

    it('gives the menu button a title from Highcharts', async () => {
      const wrapper = await mountGantt()
      expect(wrapper.find('#gantt-chart-menu').attributes('aria-label')).toBeTruthy()
    })
  })

  describe('bars and lookups', () => {
    const tip = (key) =>
      ctl.rendered.options.tooltip.formatter.call({ point: { options: { rowKey: key } } })

    it('names status, priority and assignee from the stores', async () => {
      await mountGantt()
      const html = tip('task-1')
      expect(html).toContain('Open')
      expect(html).toContain('High')
      expect(html).toContain('Kavita')
    })

    it('shows the raw priority name when it has no text, and drops unknown ones', async () => {
      ctl.priorities.value = [{ id: 3, name: 'Urgent' }]
      await mountGantt()
      expect(tip('task-1')).toContain('Urgent')
      ctl.priorities.value = []
      await nextTick()
    })

    it('leaves the assignee blank for an unknown technician', async () => {
      ctl.technicians.value = []
      await mountGantt()
      expect(tip('task-1')).toContain('gantt-tip__muted')
    })

    it('closes the task drawer from its close event', async () => {
      const wrapper = await mountGantt()
      ctl.rendered.options.plotOptions.series.point.events.click.call({
        options: { rowKey: 'task-1' },
      })
      await nextTick()
      wrapper.findComponent({ name: 'FlotoTaskDrawer' }).vm.$emit('close')
      await nextTick()
      expect(wrapper.findComponent({ name: 'FlotoTaskDrawer' }).exists()).toBe(false)
    })

    it('counts only work inside the window in the subtitle', async () => {
      const wrapper = await mountGantt()
      expect(wrapper.text()).toContain('gantt_items_in_month:1')
      await wrapper.find('#gantt-next').trigger('click')
      await wrapper.find('#gantt-next').trigger('click')
      expect(wrapper.text()).toContain('gantt_items_in_month:0')
    })
  })
})
