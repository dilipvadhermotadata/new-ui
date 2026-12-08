// Oracle test for TFS 42437 — "Charts not included in PDF when printing User Survey response".
//
// Root cause: a stray leading backslash on the <Chart> element in
// survey-response-chart-render.vue compiled to a junk fallthrough attribute named "\".
// At mount Vue calls setAttribute('\\', '') on <Chart>'s root element, which throws
// InvalidCharacterError (invalid attribute name) in both real browsers and jsdom. That
// aborts the chart subtree mount, so the chart-server screenshots a blank page and the
// survey-response PDF (built server-side by iText) prints text but no chart.
//
// This test mounts the render route the way the chart-server does (valid route.query +
// resolved widget-preview API), forces the inner <Chart v-if="options.series.length"> to
// render via a slot-passing ChartOptions stub, and asserts the mount produces NO error.
//   BEFORE the fix: the reactive update that renders <Chart> throws InvalidCharacterError,
//                   captured by the app errorHandler -> `errors` non-empty -> RED.
//   AFTER the fix : <Chart> mounts cleanly -> `errors` empty + Chart present -> GREEN.

import { describe, it, expect, vi, beforeEach } from 'vitest'
import { mount, flushPromises } from '@vue/test-utils'

vi.mock('vue-router', () => ({
  useRoute: () => ({
    query: { token: 'tok', widgetId: '1', userId: '2', chartType: 'pie' },
  }),
}))

vi.mock('@/composables/useI18n', () => ({
  useI18n: () => ({ t: (k) => k, tc: (k) => k }),
}))

vi.mock('@components/chart/helper.js', () => ({
  WidgetTypeConstants: { VERTICAL_BAR: 'vertical_bar' },
}))

// Deterministic, truthy chart data so the component's `v-else-if="data"` branch (ChartOptions) renders.
vi.mock('@components/chart/chart-series-builder.js', () => ({
  default: () => ({ series: [{ name: 'q', data: [1] }], categories: ['a'] }),
}))

vi.mock('@modules/user-survey/user-survey-api', () => ({
  getSurveyRespondePreviewOnlyApi: vi.fn(() =>
    Promise.resolve({
      widget: { id: 1 },
      data: { noData: false, series: [{ name: 'q', data: [1] }], categories: ['a'] },
    })
  ),
}))

// ChartOptions stub forwards a non-empty options object into the default slot so the
// inner `<Chart v-if="options.series.length">` actually renders (the slot pass-through is
// what exercises the buggy attribute — without it the regression can't be caught).
vi.mock('@components/chart/options/chart-options.vue', () => ({
  default: {
    name: 'ChartOptions',
    props: ['data', 'widgetType', 'widget', 'vertical', 'enableExport', 'categories'],
    template:
      '<div class="chart-options-stub"><slot :options="{ series: [{ data: [1] }] }" /></div>',
  },
}))

// Chart stub keeps default inheritAttrs (single root element) so the stray "\" fallthrough
// attribute is still applied to the DOM exactly as in production — i.e. the bug reproduces.
vi.mock('@components/chart/chart.vue', () => ({
  default: { name: 'Chart', props: ['options'], template: '<div class="chart-stub" />' },
}))

import Chart from '@components/chart/chart.vue'
import SurveyResponseChartRender from '../survey-response-chart-render.vue'

describe('survey-response-chart-render.vue (TFS 42437)', () => {
  let errors

  beforeEach(() => {
    errors = []
  })

  function mountRender() {
    return mount(SurveyResponseChartRender, {
      global: {
        config: {
          // Capture errors thrown during async reactive updates (where the buggy <Chart>
          // mounts), which Vue routes here instead of rethrowing out of flushPromises.
          errorHandler: (err) => errors.push(err),
        },
        stubs: { FlotoNoData: true, MPlaceholder: true },
      },
    })
  }

  it('renders <Chart> without throwing when chart data is available', async () => {
    const wrapper = mountRender()
    await flushPromises()

    // Oracle: before the fix this array contains an InvalidCharacterError.
    expect(errors).toHaveLength(0)
    expect(wrapper.findComponent(Chart).exists()).toBe(true)
  })
})
