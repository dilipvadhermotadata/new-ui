import { describe, it, expect, vi, beforeEach } from 'vitest'
import { shallowMount } from '@vue/test-utils'
import { createPinia, setActivePinia } from 'pinia'

vi.mock('@/composables/useI18n', () => ({
  useI18n: vi.fn(() => ({ t: (k) => k, tc: (k) => k })),
}))
vi.mock('vue-router', () => ({
  useRouter: () => ({ push: vi.fn(), replace: vi.fn(), back: vi.fn() }),
  useRoute: () => ({ params: {}, query: {}, meta: {}, name: '' }),
}))

import HistoryDownloadButton from '../../../../components/discovery-component/discovery-service/history-download-button.vue'

const mountIt = (props = {}) =>
  shallowMount(HistoryDownloadButton, {
    props,
    global: { plugins: [createPinia()] },
  })

describe('HistoryDownloadButton', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    setActivePinia(createPinia())
  })

  it('renders without errors', () => {
    expect(mountIt().exists()).toBe(true)
  })

  it('downloadFormat defaults to "excel"', () => {
    expect(mountIt().vm.downloadFormat).toBe('excel')
  })

  it('downloadFormatOptions exposes excel and pdf', () => {
    const opts = mountIt().vm.downloadFormatOptions
    expect(opts.map((o) => o.value)).toEqual(['excel', 'pdf'])
  })

  it('opening the popover resets downloadFormat to excel', async () => {
    const wrapper = mountIt()
    wrapper.vm.downloadFormat = 'pdf'
    wrapper.vm.isOpen = true
    await wrapper.vm.$nextTick()
    expect(wrapper.vm.downloadFormat).toBe('excel')
  })

  it('downloadDetails returns matching attachment URL when realName extension matches selected format', () => {
    const wrapper = mountIt({
      attachments: [
        { realName: 'report.xlsx', refFileName: 'abc-123' },
        { realName: 'report.pdf', refFileName: 'def-456' },
      ],
    })
    expect(wrapper.vm.downloadDetails).toEqual({
      url: '/download/file/abc-123',
      fileName: 'report.xlsx',
    })
    wrapper.vm.downloadFormat = 'pdf'
    expect(wrapper.vm.downloadDetails).toEqual({
      url: '/download/file/def-456',
      fileName: 'report.pdf',
    })
  })

  it('downloadDetails falls back to discoveryProcessDataId report URL when no attachment', () => {
    const wrapper = mountIt({
      attachments: [],
      discoveryProcessDataId: 99,
    })
    expect(wrapper.vm.downloadDetails).toEqual({
      url: '/analytics/discoveryreport?discoveryprocessdataid=99&exporttype=excel',
      fileName: 'discovery_report.xlsx',
    })
  })

  it('downloadDetails returns undefined when neither attachment nor discoveryProcessDataId provided', () => {
    const wrapper = mountIt()
    expect(wrapper.vm.downloadDetails).toBeUndefined()
  })

  it('hide() calls popoverRef.hide()', () => {
    const wrapper = mountIt()
    const hideFn = vi.fn()
    wrapper.vm.popoverRef = { hide: hideFn }
    wrapper.vm.hide()
    expect(hideFn).toHaveBeenCalled()
  })

  it('declares attachments and discoveryProcessDataId props', () => {
    expect(HistoryDownloadButton.props.attachments.type).toBe(Array)
    expect(HistoryDownloadButton.props.discoveryProcessDataId.type).toBe(Number)
  })
})
