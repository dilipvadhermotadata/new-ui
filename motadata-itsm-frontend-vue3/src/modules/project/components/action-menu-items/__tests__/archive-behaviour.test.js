import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest'
import { mount, flushPromises } from '@vue/test-utils'
import { slotStub } from '@tests/helpers/slot-stub'

vi.mock('@/composables/useI18n', () => ({
  useI18n: () => ({ t: (k, p) => (p ? `${k}:${JSON.stringify(p)}` : k), tc: (k) => k }),
}))

import Archive from '../archive.vue'

const wrappers = []

function mountArchive(handleArchiveItems) {
  const wrapper = mount(Archive, {
    props: { moduleName: 'project', handleArchiveItems },
    global: { stubs: { FlotoConfirmModal: slotStub('FlotoConfirmModal') } },
  })
  wrappers.push(wrapper)
  return wrapper
}
const modal = (w) => w.findComponent({ name: 'FlotoConfirmModal' })
const openModal = async (w) => {
  await w.find('.cursor-pointer').trigger('click')
  vi.advanceTimersByTime(400)
  await w.vm.$nextTick()
}

describe('Archive action behaviour', () => {
  beforeEach(() => vi.useFakeTimers())
  afterEach(() => {
    wrappers.splice(0).forEach((w) => w.unmount())
    vi.useRealTimers()
  })

  it('asks for confirmation naming the module and offering to remove its tasks', async () => {
    const wrapper = mountArchive(vi.fn())
    await openModal(wrapper)
    expect(modal(wrapper).vm.$attrs.open).toBe(true)
    expect(wrapper.text()).toContain('confirm_archive:{"resource":"project"}')
    expect(wrapper.find('.stub-MCheckbox').text()).toBe('remove_project_task')
    expect(wrapper.find('.stub-MIcon[name="file-archive"]').exists()).toBe(true)
  })

  it.each([
    [undefined, true],
    [false, false],
  ])('confirm after toggling the checkbox to %s archives tasks=%s', async (toggled, expected) => {
    const handle = vi.fn().mockResolvedValue({})
    const wrapper = mountArchive(handle)
    await openModal(wrapper)
    if (toggled !== undefined) {
      wrapper.findComponent({ name: 'MCheckbox' }).vm.$emit('change', toggled)
      await wrapper.vm.$nextTick()
    }
    modal(wrapper).vm.$emit('confirm')
    await flushPromises()
    expect(handle).toHaveBeenCalledWith(expected)
    expect(modal(wrapper).vm.$attrs.open).toBe(false)
  })

  it('shows progress while archiving, then clears it', async () => {
    let resolve
    const handle = vi.fn(() => new Promise((r) => (resolve = r)))
    const wrapper = mountArchive(handle)
    await openModal(wrapper)
    modal(wrapper).vm.$emit('confirm')
    await wrapper.vm.$nextTick()
    expect(modal(wrapper).vm.$attrs.processing).toBe(true)
    resolve({})
    await flushPromises()
    expect(modal(wrapper).vm.$attrs.processing).toBe(false)
    expect(modal(wrapper).vm.$attrs.open).toBe(false)
  })

  it('cancel closes the modal without archiving', async () => {
    const handle = vi.fn()
    const wrapper = mountArchive(handle)
    await openModal(wrapper)
    modal(wrapper).vm.$emit('cancel')
    await wrapper.vm.$nextTick()
    expect(modal(wrapper).vm.$attrs.open).toBe(false)
    expect(handle).not.toHaveBeenCalled()
  })
})
