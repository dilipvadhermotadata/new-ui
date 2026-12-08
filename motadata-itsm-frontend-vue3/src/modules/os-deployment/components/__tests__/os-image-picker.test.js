import { describe, it, expect, vi, beforeEach } from 'vitest'
import { flushPromises } from '@vue/test-utils'
import { shallowMountWithPlugins } from '@/tests/helpers/mount-helper'

const { searchImagesApi } = vi.hoisted(() => ({ searchImagesApi: vi.fn() }))
vi.mock('../../os-deployment-api', () => ({
  searchImagesApi: (...a) => searchImagesApi(...a),
}))

import OsImagePicker from '../os-image-picker.vue'

describe('components/os-image-picker.vue', () => {
  beforeEach(() => vi.clearAllMocks())

  it('mounts with no props', async () => {
    searchImagesApi.mockResolvedValueOnce({ items: [] })
    const w = shallowMountWithPlugins(OsImagePicker)
    await flushPromises()
    expect(w.exists()).toBe(true)
  })

  it('calls searchImagesApi on mount when options=null and maps items', async () => {
    searchImagesApi.mockResolvedValueOnce({
      items: [
        { id: 1, displayName: 'A', name: 'a' },
        { id: 2, name: 'b' },
      ],
    })
    const w = shallowMountWithPlugins(OsImagePicker)
    await flushPromises()
    expect(searchImagesApi).toHaveBeenCalled()
    expect(w.vm.$.setupState.fetchedOptions).toEqual([
      { text: 'A', key: 1 },
      { text: 'b', key: 2 },
    ])
  })

  it('does NOT call searchImagesApi when options prop provided', async () => {
    const w = shallowMountWithPlugins(OsImagePicker, {
      props: { options: [{ text: 'X', key: 1 }] },
    })
    await flushPromises()
    expect(searchImagesApi).not.toHaveBeenCalled()
    expect(w.vm.$.setupState.computedOptions).toEqual([{ text: 'X', key: 1 }])
  })

  it('falls back to empty array on API error', async () => {
    searchImagesApi.mockRejectedValueOnce(new Error('fail'))
    const w = shallowMountWithPlugins(OsImagePicker)
    await flushPromises()
    expect(w.vm.$.setupState.fetchedOptions).toEqual([])
  })

  it('emits "update:model-value" via writable computed', async () => {
    searchImagesApi.mockResolvedValueOnce({ items: [] })
    const w = shallowMountWithPlugins(OsImagePicker)
    await flushPromises()
    w.vm.$.setupState.modelValue = 42
    await flushPromises()
    const emitted = w.emitted('update:model-value')
    expect(emitted).toBeTruthy()
    expect(emitted[0]).toEqual([42])
  })

  it('reflects modelValue prop via getter', async () => {
    searchImagesApi.mockResolvedValueOnce({ items: [] })
    const w = shallowMountWithPlugins(OsImagePicker, { props: { modelValue: 99 } })
    await flushPromises()
    expect(w.vm.$.setupState.modelValue).toBe(99)
  })
})

describe('components/os-image-picker.vue dropdown binding', () => {
  it('re-emits the selection made in the dropdown', async () => {
    searchImagesApi.mockResolvedValueOnce({ items: [] })
    const w = shallowMountWithPlugins(OsImagePicker, {
      props: { modelValue: 1 },
      global: {
        stubs: {
          FlotoDropdownPicker: {
            name: 'FlotoDropdownPicker',
            props: {
              modelValue: { type: null, default: undefined },
              options: { type: Array, default: () => [] },
              searchable: { type: Boolean, default: false },
            },
            emits: ['update:modelValue'],
            template: '<div class="dd" />',
          },
        },
      },
    })
    await flushPromises()

    await w.findComponent({ name: 'FlotoDropdownPicker' }).vm.$emit('update:modelValue', 7)

    expect(w.emitted('update:model-value')[0]).toEqual([7])
  })

  it('passes the resolved options down and keeps the dropdown searchable', async () => {
    searchImagesApi.mockResolvedValueOnce({ items: [] })
    const options = [{ text: 'Win11', key: 1 }]
    const w = shallowMountWithPlugins(OsImagePicker, {
      props: { modelValue: 1, options },
      global: {
        stubs: {
          FlotoDropdownPicker: {
            name: 'FlotoDropdownPicker',
            props: {
              modelValue: { type: null, default: undefined },
              options: { type: Array, default: () => [] },
              searchable: { type: Boolean, default: false },
            },
            template: '<div class="dd" />',
          },
        },
      },
    })
    await flushPromises()

    const dd = w.findComponent({ name: 'FlotoDropdownPicker' })
    expect(dd.props('options')).toEqual(options)
    expect(dd.props('searchable')).toBe(true)
    expect(dd.props('modelValue')).toBe(1)
  })
})
