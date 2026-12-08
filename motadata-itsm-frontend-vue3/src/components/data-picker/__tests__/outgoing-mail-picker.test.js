import { describe, it, expect, vi, beforeEach } from 'vitest'
import { mount, flushPromises } from '@vue/test-utils'
import OutgoingMailPicker from '../outgoing-mail-picker.vue'

vi.mock('@/modules/it-infrastructure/it-infrastructure-api', () => ({
  getOutgoingEmailConfigsApi: vi.fn(() =>
    Promise.resolve({
      items: [
        { id: 1, text: 'SMTP-1', enabled: true },
        { id: 2, text: 'SMTP-2', enabled: false },
        { id: 3, text: 'SMTP-3', enabled: true },
      ],
    })
  ),
}))

import { getOutgoingEmailConfigsApi } from '@/modules/it-infrastructure/it-infrastructure-api'

describe('OutgoingMailPicker', () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  const wrap = (props = {}) => mount(OutgoingMailPicker, { props })

  it('renders without errors', () => {
    expect(wrap().exists()).toBe(true)
  })

  it('loads all options on mount', async () => {
    const wrapper = wrap()
    await flushPromises()
    const opts = wrapper.vm.$.setupState.options
    expect(opts).toHaveLength(3)
    expect(opts[0]).toMatchObject({ key: 1 })
  })

  it('filters to only enabled options when onlyEnabledOptions is true', async () => {
    const wrapper = wrap({ onlyEnabledOptions: true })
    await flushPromises()
    const opts = wrapper.vm.$.setupState.options
    expect(opts).toHaveLength(2)
    expect(opts.every((o) => o.enabled)).toBe(true)
  })

  it('emits update:modelValue with 0 when modelValue not found in items', async () => {
    const wrapper = wrap({ modelValue: 999 })
    await flushPromises()
    expect(wrapper.emitted('update:modelValue')?.[0]).toEqual([0])
  })

  it('handleUpdate emits both events, change carries the selected server', async () => {
    const wrapper = wrap({ modelValue: 1 })
    await flushPromises()
    wrapper.vm.$.setupState.handleUpdate(2)
    expect(wrapper.emitted('update:modelValue')[0]).toEqual([2])
    expect(wrapper.emitted('change')[0]).toEqual([2, expect.objectContaining({ id: 2 })])
  })
})
