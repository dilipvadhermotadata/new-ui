import { describe, it, expect, vi, beforeEach } from 'vitest'
import { shallowMount } from '@vue/test-utils'
import FlotoDownloadLink from '../_base-download-link.vue'

const mockDownloadApi = vi.fn().mockResolvedValue()

vi.mock('@data/attachment', () => ({
  attachmentDownloadApi: (...args) => mockDownloadApi(...args),
}))

describe('FlotoDownloadLink', () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  const factory = (props = {}, slots = {}) =>
    shallowMount(FlotoDownloadLink, {
      props: {
        url: 'https://example.com/file.pdf',
        fileName: 'file.pdf',
        ...props,
      },
      slots,
    })

  it('renders without errors', () => {
    const wrapper = factory()
    expect(wrapper.exists()).toBe(true)
  })

  it('accepts required props url and fileName', () => {
    const wrapper = factory({
      url: 'https://example.com/doc.pdf',
      fileName: 'doc.pdf',
    })
    expect(wrapper.props('url')).toBe('https://example.com/doc.pdf')
    expect(wrapper.props('fileName')).toBe('doc.pdf')
  })

  it('title prop defaults to undefined', () => {
    const wrapper = factory()
    expect(wrapper.props('title')).toBeUndefined()
  })

  it('handleDownload calls attachmentDownloadApi with url and fileName', async () => {
    const wrapper = factory({
      url: 'https://example.com/report.pdf',
      fileName: 'report.pdf',
    })
    await wrapper.vm.handleDownload()
    expect(mockDownloadApi).toHaveBeenCalledWith(
      'https://example.com/report.pdf',
      'report.pdf'
    )
  })

  it('handleDownload sets downloading to true then back to false', async () => {
    let resolveDownload
    mockDownloadApi.mockReturnValueOnce(
      new Promise((resolve) => { resolveDownload = resolve })
    )

    const wrapper = factory()
    const downloadPromise = wrapper.vm.handleDownload()

    // During download, downloading should be true
    expect(wrapper.vm.downloading).toBe(true)

    resolveDownload()
    await downloadPromise

    // After download completes, downloading should be false
    expect(wrapper.vm.downloading).toBe(false)
  })

  it('handleDownload handles errors gracefully', async () => {
    const consoleSpy = vi.spyOn(console, 'error').mockImplementation(() => {})
    mockDownloadApi.mockRejectedValueOnce(new Error('Network error'))

    const wrapper = factory()
    await wrapper.vm.handleDownload()

    expect(consoleSpy).toHaveBeenCalledWith('Download failed:', expect.any(Error))
    expect(wrapper.vm.downloading).toBe(false)
    consoleSpy.mockRestore()
  })

  it('prevents double download if already downloading', async () => {
    let resolveDownload
    mockDownloadApi.mockReturnValueOnce(
      new Promise((resolve) => { resolveDownload = resolve })
    )

    const wrapper = factory()
    // Start first download
    const firstPromise = wrapper.vm.handleDownload()
    expect(wrapper.vm.downloading).toBe(true)

    // Try second download while first is in progress
    await wrapper.vm.handleDownload()

    // Should only have been called once
    expect(mockDownloadApi).toHaveBeenCalledTimes(1)

    resolveDownload()
    await firstPromise
  })

  it('renders slot content', () => {
    const wrapper = factory(
      { url: 'https://example.com/file.pdf', fileName: 'file.pdf' },
      { default: 'Download File' }
    )
    expect(wrapper.text()).toContain('Download File')
  })

  it('renders title when provided', () => {
    const wrapper = factory({
      url: 'https://example.com/file.pdf',
      fileName: 'file.pdf',
      title: 'My Download',
    })
    expect(wrapper.props('title')).toBe('My Download')
  })
})
