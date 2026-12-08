import { describe, it, expect, vi } from 'vitest'
import { mount } from '@vue/test-utils'
import AttachmentChip from '../attachment-chip.vue'

const download = vi.fn(() => Promise.resolve())

vi.mock('../useAttachmentActions', () => ({
  useAttachmentActions: () => ({
    download,
    isDownloading: () => false,
    previewUrlFor: (f) => f?.previewUrl,
    urlFor: (f) => f?.url,
  }),
}))

vi.mock('@/composables/useI18n', () => ({
  // Echoes interpolation values, so a merged key still shows what it was given.
  useI18n: () => ({
    t: (key, params) => (params ? `${key} ${Object.values(params).join(' ')}` : key),
    tc: (key) => key,
  }),
}))

const MTooltip = { template: '<span><slot name="trigger" /></span>' }

const FILE = { realName: 'task-changes.doc', refFileName: 'ref-1', size: 690176 }

const mountChip = (props = {}) =>
  mount(AttachmentChip, {
    props: { file: FILE, ...props },
    global: { stubs: { MTooltip } },
  })

describe('AttachmentChip', () => {
  it('stacks the filename over its size', () => {
    const wrapper = mountChip()
    expect(wrapper.find('.att-chip__name').text()).toBe('task-changes.doc')
    expect(wrapper.find('.att-chip__size').text()).toBe('674 KB')
  })

  it('drops the size line when the payload has no size', () => {
    const wrapper = mountChip({ file: { realName: 'a.txt', refFileName: 'r' } })
    expect(wrapper.find('.att-chip__size').exists()).toBe(false)
  })

  it('shows the uploader name after the size', () => {
    const wrapper = mountChip({ uploadedBy: 'john' })
    expect(wrapper.find('.att-chip__size').text()).toBe('674 KB•uploaded_by_name john')
  })

  it('shows the uploader alone when the size is 0', () => {
    const wrapper = mountChip({ file: { ...FILE, size: 0 }, uploadedBy: 'john' })
    expect(wrapper.find('.att-chip__size').text()).toBe('uploaded_by_name john')
  })

  it('downloads through the shared action', async () => {
    const wrapper = mountChip()
    await wrapper.find('.att-chip__btn').trigger('click')
    expect(download).toHaveBeenCalledWith(FILE)
  })

  it('offers delete only when deletable', () => {
    expect(mountChip().find('.att-chip__btn--danger').exists()).toBe(false)
    expect(mountChip({ deletable: true }).find('.att-chip__btn--danger').exists()).toBe(true)
  })

  it('opens the preview in a new tab only when previewable', async () => {
    const open = vi.spyOn(window, 'open').mockImplementation(() => null)
    expect(mountChip().findAll('.att-chip__btn')).toHaveLength(1)

    const wrapper = mountChip({ file: { ...FILE, previewUrl: '/preview/1' }, previewable: true })
    await wrapper.findAll('.att-chip__btn')[0].trigger('click')
    expect(open).toHaveBeenCalledWith('/preview/1', '_blank', 'noopener')
    open.mockRestore()
  })

  // Callers that confirm the deletion themselves would otherwise ask twice.
  it('skips its own confirmation when confirm-remove is off', async () => {
    const wrapper = mountChip({ deletable: true, confirmRemove: false })
    await wrapper.find('.att-chip__btn--danger').trigger('click')
    expect(wrapper.emitted('remove')?.[0]).toEqual([FILE])
  })

  // `trash` is NOT a registered icon (only `trash-alt` is, per
  // assets/icons/custom.js) — naming it renders a button with no glyph at all,
  // which no structural assertion catches.
  it('draws the unconfirmed delete with the same glyph FlotoDeleteBtn uses', () => {
    const wrapper = mountChip({ deletable: true, confirmRemove: false })
    const icon = wrapper.find('.att-chip__btn--danger .stub-MIcon')
    expect(icon.exists()).toBe(true)
    expect(icon.attributes('name')).toBe('trash-alt')
  })
})
