import { describe, it, expect, vi, beforeEach } from 'vitest'
import { mount, flushPromises } from '@vue/test-utils'
import AttachmentList from '../attachment-list.vue'

// vi.hoisted: the vi.mock factories below are lifted above these declarations,
// so plain consts would be in the temporal dead zone when a factory runs.
const { attachmentDownloadApi, errorNotification, zipFile, saveAs } = vi.hoisted(() => ({
  attachmentDownloadApi: vi.fn(),
  errorNotification: vi.fn(),
  zipFile: vi.fn(),
  saveAs: vi.fn(),
}))

vi.mock('@/data/attachment', async () => {
  const actual = await vi.importActual('@/data/attachment')
  return { ...actual, attachmentDownloadApi }
})

vi.mock('../useAttachmentActions', () => ({
  useAttachmentActions: () => ({
    download: vi.fn(() => Promise.resolve()),
    isDownloading: () => false,
    previewUrlFor: (f) => f?.previewUrl,
    urlFor: (f) => f?.url,
  }),
}))

vi.mock('@/composables/useNotifications', () => ({
  useNotifications: () => ({
    errorNotification,
    successNotification: vi.fn(),
    infoNotification: vi.fn(),
  }),
}))

vi.mock('jszip', () => ({
  default: class {
    file(...args) {
      zipFile(...args)
    }
    generateAsync() {
      return Promise.resolve(new Blob(['zip']))
    }
  },
}))

vi.mock('file-saver', () => ({ saveAs }))

vi.mock('@/composables/useI18n', () => ({
  useI18n: () => ({ t: (key) => key, tc: (key) => key }),
}))

const MTooltip = { template: '<span><slot name="trigger" /></span>' }
const MButton = { template: '<button><slot /></button>' }

const file = (name, size) => ({
  realName: name,
  refFileName: `ref-${name}`,
  size,
  downloadApi: `/download/${name}`,
})

const FILES = [
  file('a.pdf', 1024 * 1024),
  file('b.doc', 1024 * 1024),
  file('c.xlsx', 1024 * 1024),
  file('d.png', 1024 * 1024),
]

const mountList = (props = {}) =>
  mount(AttachmentList, {
    props: { files: FILES, ...props },
    global: { stubs: { MTooltip, MButton } },
  })

describe('AttachmentList', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    attachmentDownloadApi.mockResolvedValue(new Blob(['x']))
  })

  it('renders one card per file', () => {
    expect(mountList().findAll('.att-chip')).toHaveLength(4)
  })

  it('summarises count and total size in the header', () => {
    const wrapper = mountList()
    expect(wrapper.find('.att-list__count').text()).toBe('4')
    expect(wrapper.find('.att-list__total').text()).toBe('4 MB')
  })

  it('hides the header for a handful of files', () => {
    expect(
      mountList({ files: FILES.slice(0, 3) })
        .find('.att-list__header')
        .exists()
    ).toBe(false)
  })

  it('renders nothing without files', () => {
    expect(mountList({ files: [] }).find('.att-list').exists()).toBe(false)
  })

  it('packs every attachment into one archive', async () => {
    const wrapper = mountList({ zipName: 'INC-4-attachments.zip' })
    await wrapper.find('.att-list__download-all').trigger('click')
    await flushPromises()

    expect(attachmentDownloadApi).toHaveBeenCalledTimes(4)
    // blobOnly — the blob is zipped, not saved on its own.
    expect(attachmentDownloadApi.mock.calls[0][2]).toBe(true)
    expect(zipFile.mock.calls.map((c) => c[0])).toEqual(['a.pdf', 'b.doc', 'c.xlsx', 'd.png'])
    expect(saveAs).toHaveBeenCalledTimes(1)
    expect(saveAs.mock.calls[0][1]).toBe('INC-4-attachments.zip')
  })

  it('de-duplicates repeated filenames inside the archive', async () => {
    const wrapper = mountList({
      files: [file('a.pdf', 1), file('a.pdf', 1), file('b.pdf', 1), file('c.pdf', 1)],
    })
    await wrapper.find('.att-list__download-all').trigger('click')
    await flushPromises()

    expect(zipFile.mock.calls.map((c) => c[0])).toEqual(['a.pdf', 'a (2).pdf', 'b.pdf', 'c.pdf'])
  })

  it('reports an error instead of saving an empty archive', async () => {
    attachmentDownloadApi.mockResolvedValueOnce(undefined)
    attachmentDownloadApi.mockResolvedValueOnce(undefined)
    attachmentDownloadApi.mockResolvedValueOnce(undefined)
    attachmentDownloadApi.mockResolvedValueOnce(undefined)

    const wrapper = mountList()
    await wrapper.find('.att-list__download-all').trigger('click')
    await flushPromises()

    expect(saveAs).not.toHaveBeenCalled()
    expect(errorNotification).toHaveBeenCalled()
  })
})
