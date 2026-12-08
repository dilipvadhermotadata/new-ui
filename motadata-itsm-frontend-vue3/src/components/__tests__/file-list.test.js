import { describe, it, expect, vi } from 'vitest'
import { mount } from '@vue/test-utils'

vi.mock('@data/attachment', () => ({
  attachmentDownloadApi: vi.fn().mockResolvedValue(undefined),
  formatAttachmentSize: (size) => (size ? `${size} B` : ''),
}))

vi.mock('@/state/auth/helpers', () => ({
  useAuthComputed: () => ({ accessToken: { value: 'tok' } }),
}))

vi.mock('@/composables/useI18n', () => ({
  useI18n: () => ({ t: (key) => key, tc: (key) => key }),
}))

import FileList from '@components/file-list.vue'

const MTooltip = { template: '<span><slot name="trigger" /></span>' }
const FlotoDeleteBtn = { template: '<button class="floto-delete-btn" />' }

describe('FileList', () => {
  const files = [
    {
      refFileName: 'ref1',
      realName: 'document.pdf',
      previewUrl: '/preview/1',
      downloadApi: '/dl/1',
    },
    { refFileName: 'ref2', realName: 'image.png', previewUrl: '/preview/2', downloadApi: '/dl/2' },
  ]

  const wrap = (props = {}) =>
    mount(FileList, {
      props: { fileList: [], uploadingFileList: [], ...props },
      global: { stubs: { MTooltip, FlotoDeleteBtn } },
    })

  it('renders without errors', () => {
    expect(wrap().exists()).toBe(true)
  })

  it('renders file names', () => {
    const w = wrap({ fileList: files })
    expect(w.text()).toContain('document.pdf')
    expect(w.text()).toContain('image.png')
  })

  it('renders one shared attachment chip per file', () => {
    expect(wrap({ fileList: files }).findAll('.att-chip')).toHaveLength(2)
  })

  it('lays the chips out on the shared grid', () => {
    expect(wrap({ fileList: files }).find('.attachment-chip-grid').exists()).toBe(true)
  })

  // The picker hides its own list via `:deep(.ant-upload-list)`, so the hook
  // has to survive the move off the Ant markup.
  it('keeps the ant-upload-list hook on the root', () => {
    expect(wrap({ fileList: files }).find('.ant-upload-list').exists()).toBe(true)
  })

  it('shows delete button when not disabled', () => {
    expect(
      wrap({ fileList: [files[0]] })
        .find('.att-chip__btn--danger')
        .exists()
    ).toBe(true)
  })

  it('hides delete button when disabled', () => {
    const w = wrap({ fileList: [files[0]], disabled: true })
    expect(w.find('.att-chip__btn--danger').exists()).toBe(false)
  })

  // FlotoAttachment confirms the deletion itself, so the chip must emit
  // straight through rather than render its own confirming delete button.
  it('emits remove without a second confirmation', async () => {
    const w = wrap({ fileList: [files[0]] })
    expect(w.find('.floto-delete-btn').exists()).toBe(false)
    await w.find('.att-chip__btn--danger').trigger('click')
    expect(w.emitted('remove')?.[0]).toEqual([files[0]])
  })

  it('shows uploading files', () => {
    const w = wrap({ uploadingFileList: [{ name: 'uploading.txt', error: false }] })
    expect(w.text()).toContain('uploading.txt')
  })

  it('shows error style for failed upload', () => {
    const uploading = [{ name: 'fail.txt', error: true, errorMessage: 'Too large' }]
    const w = wrap({ uploadingFileList: uploading })
    expect(w.find('.text-secondary-red').exists()).toBe(true)
    expect(w.text()).toContain('Too large')
  })

  it('emits remove-uploading for uploading files', async () => {
    const uploading = [{ name: 'up.txt', error: false }]
    const w = wrap({ uploadingFileList: uploading })
    await w.find('.att-chip__btn--danger').trigger('click')
    expect(w.emitted('remove-uploading')?.[0]).toEqual([uploading[0]])
  })

  it('renders nothing when there is nothing to list', () => {
    expect(wrap().find('.ant-upload-list').exists()).toBe(false)
  })

  it('lists local files as removable chips with no preview or download', async () => {
    const { attachmentDownloadApi } = await import('@data/attachment')
    attachmentDownloadApi.mockClear()
    const local = { refFileName: 'a.csv', realName: 'a.csv' }
    const w = wrap({ fileList: [local], local: true })

    expect(w.text()).toContain('a.csv')
    expect(w.find('.att-chip__btn').exists()).toBe(true)
    await w.find('.att-chip__btn--danger').trigger('click')
    expect(w.emitted('remove')?.[0]).toEqual([local])
    expect(attachmentDownloadApi).not.toHaveBeenCalled()
  })
})
