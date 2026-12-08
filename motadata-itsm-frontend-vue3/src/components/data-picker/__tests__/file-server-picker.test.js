import { describe, it, expect, vi, beforeEach } from 'vitest'
import { mount, flushPromises } from '@vue/test-utils'

vi.mock('@/modules/patch-management/patch-management-api', () => ({
  getFileServerListApi: vi.fn().mockResolvedValue({
    items: [
      { id: 1, name: 'Server A' },
      { id: 2, name: 'Server B', text: 'Server B Custom' },
    ],
  }),
}))

import FileServerPicker from '@components/data-picker/file-server-picker.vue'

describe('FileServerPicker', () => {
  beforeEach(() => vi.clearAllMocks())

  const wrap = (props = {}) => mount(FileServerPicker, { props })

  it('renders without errors', () => {
    expect(wrap().exists()).toBe(true)
  })

  it('has searchable default false', () => {
    expect(wrap().props('searchable')).toBe(false)
  })

  it('has unassignedValue of null', () => {
    expect(wrap().vm.$.setupState.unassignedValue).toBeNull()
  })

  it('fetches file servers on mount', async () => {
    const { getFileServerListApi } = await import('@/modules/patch-management/patch-management-api')
    wrap()
    await flushPromises()
    expect(getFileServerListApi).toHaveBeenCalled()
  })

  it('forwards modelValue to the inner dropdown so selection shows before submit', () => {
    const w = mount(FileServerPicker, {
      props: { modelValue: [2] },
      global: {
        stubs: {
          FlotoDropdownPicker: {
            name: 'FlotoDropdownPicker',
            props: ['modelValue'],
            template: '<div />',
          },
        },
      },
    })
    expect(w.findComponent({ name: 'FlotoDropdownPicker' }).props('modelValue')).toEqual([2])
  })

  it('maps items with key=id and text fallback', async () => {
    const w = wrap()
    await flushPromises()
    const opts = w.vm.$.setupState.options
    expect(opts).toHaveLength(2)
    expect(opts[0]).toMatchObject({ key: 1, text: 'Server A' })
    expect(opts[1]).toMatchObject({ key: 2, text: 'Server B Custom' })
  })
})
