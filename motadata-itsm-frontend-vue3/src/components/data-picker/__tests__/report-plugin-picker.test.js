import { describe, it, expect, vi, beforeEach } from 'vitest'
import { mount, flushPromises } from '@vue/test-utils'

vi.mock('@modules/integration/report-plugin-api', () => ({
  getReportPluginListApi: vi.fn().mockResolvedValue({
    items: [
      { name: 'Plugin A' },
      { name: 'Plugin B' },
    ],
  }),
}))

import ReportPluginPicker from '@components/data-picker/report-plugin-picker.vue'
import { getReportPluginListApi } from '@modules/integration/report-plugin-api'

describe('ReportPluginPicker', () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  const wrap = (props = {}) =>
    mount(ReportPluginPicker, { props })

  it('renders without errors', () => {
    expect(wrap().exists()).toBe(true)
  })

  it('fetches plugins on mount', async () => {
    wrap()
    await flushPromises()
    expect(getReportPluginListApi).toHaveBeenCalled()
  })

  it('maps API items to options with text and key', async () => {
    const w = wrap()
    await flushPromises()
    const options = w.vm.$.setupState.options
    expect(options).toEqual([
      { text: 'Plugin A', key: 'Plugin A' },
      { text: 'Plugin B', key: 'Plugin B' },
    ])
  })

  it('uses custom fetchFn when provided', async () => {
    const customFn = vi.fn().mockResolvedValue({
      items: [{ name: 'Custom Plugin' }],
    })
    const w = wrap({ fetchFn: customFn })
    await flushPromises()
    expect(customFn).toHaveBeenCalled()
    expect(getReportPluginListApi).not.toHaveBeenCalled()
    expect(w.vm.$.setupState.options).toEqual([
      { text: 'Custom Plugin', key: 'Custom Plugin' },
    ])
  })

  it('handles API error gracefully', async () => {
    getReportPluginListApi.mockRejectedValueOnce(new Error('fail'))
    const consoleSpy = vi.spyOn(console, 'error').mockImplementation(() => {})
    const w = wrap()
    await flushPromises()
    expect(w.vm.$.setupState.options).toEqual([])
    consoleSpy.mockRestore()
  })
})
