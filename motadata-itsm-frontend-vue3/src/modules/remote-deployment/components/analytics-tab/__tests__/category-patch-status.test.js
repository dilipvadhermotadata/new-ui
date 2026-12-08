import { describe, it, expect, vi, beforeEach } from 'vitest'
import { flushPromises } from '@vue/test-utils'
import { shallowMountWithPlugins } from '@/tests/helpers/mount-helper'
import CategoryPatchStatus from '../category-patch-status.vue'
import StackedStatusChart from '../stacked-status-chart.vue'

// The card shows every category at once as a stacked column, as the reference
// does — there is no per-category picker any more.
describe('analytics-tab/category-patch-status.vue', () => {
  beforeEach(() => vi.clearAllMocks())

  it('mounts with empty defaults', async () => {
    const w = shallowMountWithPlugins(CategoryPatchStatus)
    await flushPromises()
    expect(w.exists()).toBe(true)
  })

  it('renders the empty placeholder and no chart when there are no categories', async () => {
    const w = shallowMountWithPlugins(CategoryPatchStatus)
    await flushPromises()
    expect(w.findComponent(StackedStatusChart).exists()).toBe(false)
    expect(w.text()).toContain('---')
  })

  it('builds one column per category, labelled from patchCategoryOptions', async () => {
    const w = shallowMountWithPlugins(CategoryPatchStatus, {
      props: { categories: ['tools', 'service_packs'] },
    })
    await flushPromises()
    const categories = w.vm.$.setupState.categories
    expect(categories.map((c) => c.key)).toEqual(['tools', 'service_packs'])
    expect(categories[0].label).toBeTruthy()
    expect(categories[0].label).not.toBe('tools')
  })

  it('falls back to the raw key when a category has no option label', async () => {
    const w = shallowMountWithPlugins(CategoryPatchStatus, {
      props: { categories: ['not_a_real_category'] },
    })
    await flushPromises()
    expect(w.vm.$.setupState.categories[0].label).toBe('not_a_real_category')
  })

  it('maps each status onto a series aligned with the category order', async () => {
    const w = shallowMountWithPlugins(CategoryPatchStatus, {
      props: {
        categories: ['tools', 'service_packs'],
        categorySummary: {
          tools: { statusdata: { successful: 3, failed: 1, installing: 0, other: 2 } },
          service_packs: { statusdata: { successful: 5, failed: 0, installing: 4, other: 0 } },
        },
      },
    })
    await flushPromises()
    const series = w.vm.$.setupState.series
    expect(series.map((s) => s.key)).toEqual(['successful', 'failed', 'installing', 'other'])
    expect(series.find((s) => s.key === 'successful').data).toEqual([3, 5])
    expect(series.find((s) => s.key === 'installing').data).toEqual([0, 4])
  })

  it('treats a category with no statusdata as zero across every series', async () => {
    const w = shallowMountWithPlugins(CategoryPatchStatus, {
      props: { categories: ['tools'], categorySummary: {} },
    })
    await flushPromises()
    expect(w.vm.$.setupState.series.every((s) => s.data[0] === 0)).toBe(true)
  })

  it('gives every series a colour so the chart and legend agree', async () => {
    const w = shallowMountWithPlugins(CategoryPatchStatus, {
      props: { categories: ['tools'] },
    })
    await flushPromises()
    expect(w.vm.$.setupState.series.every((s) => typeof s.color === 'string' && s.color)).toBe(true)
  })

  it('passes the categories and series straight to the chart', async () => {
    const w = shallowMountWithPlugins(CategoryPatchStatus, {
      props: { categories: ['tools'] },
    })
    await flushPromises()
    const chart = w.findComponent(StackedStatusChart)
    expect(chart.exists()).toBe(true)
    expect(chart.props('categories')).toHaveLength(1)
    expect(chart.props('series')).toHaveLength(4)
  })
})
