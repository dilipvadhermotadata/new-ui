/**
 * Test type: Component
 * Covers: components/attachments/attachments-card.vue
 */
import { describe, it, expect, vi } from 'vitest'
import { mount, flushPromises } from '@vue/test-utils'
import { nextTick } from 'vue'

vi.mock('@/composables/useI18n', () => ({
  useI18n: () => ({ t: (k) => k, tc: (k, c) => `${k}:${c}` }),
}))

import AttachmentsCard from '@/components/attachments/attachments-card.vue'

// DetailCard is a local module (not globally stubbed), so give it a stub that
// forwards the header-extra + default slots the card relies on.
const DetailCardStub = {
  name: 'DetailCard',
  props: ['collapsible', 'divided', 'icon', 'title', 'count'],
  template: '<div><slot name="header-extra" /><slot /></div>',
}

function mountCard(props = {}) {
  return mount(AttachmentsCard, {
    props: {
      resource: { id: 1, fileAttachments: [] },
      updateApi: vi.fn(),
      ...props,
    },
    global: { stubs: { DetailCard: DetailCardStub } },
  })
}

const file = (n) => ({ refFileName: `ref-${n}`, realName: `file-${n}.png` })

describe('AttachmentsCard', () => {
  it('shows the small empty state when there are no attachments', () => {
    const wrapper = mountCard()
    expect(wrapper.findComponent({ name: 'DetailEmptyState' }).props('size')).toBe('small')
    expect(wrapper.findComponent({ name: 'DetailCard' }).props('count')).toBe(0)
  })

  it('passes the attachment count to DetailCard', () => {
    const wrapper = mountCard({ resource: { id: 1, fileAttachments: [file(1), file(2)] } })
    expect(wrapper.findComponent({ name: 'DetailCard' }).props('count')).toBe(2)
    expect(wrapper.findAllComponents({ name: 'AttachmentChip' })).toHaveLength(2)
  })

  it('shows only the first 4 chips until "Show all" is toggled', async () => {
    const files = [file(1), file(2), file(3), file(4), file(5)]
    const wrapper = mountCard({ resource: { id: 1, fileAttachments: files } })
    expect(wrapper.findAllComponents({ name: 'AttachmentChip' })).toHaveLength(4)

    const toggle = wrapper.findComponent({ name: 'MButton' })
    expect(toggle.text()).toBe('show_all_count')
    await toggle.trigger('click')
    expect(wrapper.findAllComponents({ name: 'AttachmentChip' })).toHaveLength(5)
    expect(wrapper.findComponent({ name: 'MButton' }).text()).toBe('show_less')
  })

  it('does not render the show-all toggle for 4 or fewer attachments', () => {
    const wrapper = mountCard({ resource: { id: 1, fileAttachments: [file(1)] } })
    expect(wrapper.findComponent({ name: 'MButton' }).exists()).toBe(false)
  })

  it('marks chips deletable only when the card is not disabled', () => {
    const enabled = mountCard({ resource: { id: 1, fileAttachments: [file(1)] } })
    expect(enabled.findComponent({ name: 'AttachmentChip' }).props('deletable')).toBe(true)

    const disabled = mountCard({ resource: { id: 1, fileAttachments: [file(1)] }, disabled: true })
    expect(disabled.findComponent({ name: 'AttachmentChip' }).props('deletable')).toBe(false)
  })

  it('hides the add-attachment trigger when disabled', () => {
    const wrapper = mountCard({ disabled: true })
    expect(wrapper.findComponent({ name: 'FlotoAttachment' }).exists()).toBe(false)
  })

  it('writes the full fileAttachments list through updateApi on upload', () => {
    const updateApi = vi.fn()
    const wrapper = mountCard({ resource: { id: 9, fileAttachments: [file(1)] }, updateApi })
    const newList = [file(1), file(2)]
    wrapper.findComponent({ name: 'FlotoAttachment' }).vm.$emit('update:model-value', newList)
    expect(updateApi).toHaveBeenCalledWith({ id: 9, fileAttachments: newList })
  })

  it('shows the uploading row from upload-start until the upload finishes', async () => {
    const wrapper = mountCard()
    const picker = wrapper.findComponent({ name: 'FlotoAttachment' })
    expect(wrapper.find('.panel-att-uploading').exists()).toBe(false)

    picker.vm.$emit('upload-start')
    await nextTick()
    expect(wrapper.find('.panel-att-uploading').text()).toBe('uploading_attachment')
    expect(wrapper.findComponent({ name: 'DetailEmptyState' }).exists()).toBe(false)

    picker.vm.$emit('upload-done')
    await nextTick()
    expect(wrapper.find('.panel-att-uploading').exists()).toBe(false)
  })

  it('keeps the uploading row up while the record is being saved', async () => {
    let resolveSave
    const updateApi = vi.fn(() => new Promise((r) => (resolveSave = r)))
    const wrapper = mountCard({ updateApi })
    wrapper.findComponent({ name: 'FlotoAttachment' }).vm.$emit('update:model-value', [file(1)])
    await nextTick()
    expect(wrapper.find('.panel-att-uploading').exists()).toBe(true)

    resolveSave()
    await flushPromises()
    expect(wrapper.find('.panel-att-uploading').exists()).toBe(false)
  })

  it('clears the uploading row even when the save fails', async () => {
    const updateApi = vi.fn(() => Promise.reject(new Error('nope')))
    const wrapper = mountCard({ updateApi })
    wrapper.findComponent({ name: 'FlotoAttachment' }).vm.$emit('update:model-value', [file(1)])
    await nextTick()
    expect(wrapper.find('.panel-att-uploading').exists()).toBe(true)
    await flushPromises()
    expect(wrapper.find('.panel-att-uploading').exists()).toBe(false)
  })

  it('still renders the empty card when disabled with nothing attached', () => {
    const wrapper = mountCard({ disabled: true })
    expect(wrapper.findComponent({ name: 'DetailCard' }).exists()).toBe(true)
    expect(wrapper.findComponent({ name: 'DetailEmptyState' }).exists()).toBe(true)
  })

  // AttachmentChip emits its own `file` prop back, so the payload is always the
  // chip the card built — not the raw record.
  const removeChipAt = (wrapper, position) => {
    const chip = wrapper.findAllComponents({ name: 'AttachmentChip' })[position]
    chip.vm.$emit('remove', chip.props('file'))
  }

  it('removes the file the chip was built from', () => {
    const updateApi = vi.fn()
    const wrapper = mountCard({
      resource: { id: 9, fileAttachments: [file(1), file(2)] },
      updateApi,
    })
    removeChipAt(wrapper, 0)
    expect(updateApi).toHaveBeenCalledWith({ id: 9, fileAttachments: [file(2)] })
  })

  it('removes a legacy record that carries no refFileName', () => {
    const updateApi = vi.fn()
    const legacy = { realName: 'legacy.png' }
    const wrapper = mountCard({
      resource: { id: 9, fileAttachments: [legacy, file(2)] },
      updateApi,
    })
    removeChipAt(wrapper, 0)
    expect(updateApi).toHaveBeenCalledWith({ id: 9, fileAttachments: [file(2)] })
  })

  it('removes only the chosen file when two share a name and carry no refFileName', () => {
    const updateApi = vi.fn()
    const first = { realName: 'report.pdf' }
    const second = { realName: 'report.pdf' }
    const wrapper = mountCard({
      resource: { id: 9, fileAttachments: [first, second] },
      updateApi,
    })
    removeChipAt(wrapper, 1)
    expect(updateApi).toHaveBeenCalledWith({ id: 9, fileAttachments: [first] })
  })

  it("passes the payload's uploader name and never falls back to the record creator", () => {
    const wrapper = mountCard({
      resource: {
        id: 1,
        createdBy: 42,
        fileAttachments: [{ ...file(1), uploadedBy: 'john' }, file(2)],
      },
    })
    const chips = wrapper.findAllComponents({ name: 'AttachmentChip' })
    expect(chips[0].props('uploadedBy')).toBe('john')
    expect(chips[1].props('uploadedBy')).toBeUndefined()
  })
})
