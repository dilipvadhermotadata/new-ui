import { describe, it, expect, vi } from 'vitest'
import { shallowMount, flushPromises } from '@vue/test-utils'

vi.mock('@/composables/useI18n', () => ({
  useI18n: () => ({ t: (key) => key }),
}))

import PreviewStep from '../preview-step.vue'

describe('PreviewStep', () => {
  const mountComponent = (props = {}) =>
    shallowMount(PreviewStep, {
      props: {
        previewData: [],
        previewColumns: [],
        ...props,
      },
    })

  it('renders without errors', () => {
    expect(mountComponent().exists()).toBe(true)
  })

  it('has component name PreviewStep', () => {
    expect(mountComponent().vm.$options.name).toBe('PreviewStep')
  })

  it('fetchItems returns formatted items from previewData', async () => {
    const wrapper = mountComponent({
      previewData: [
        { Name: 'Alice', Email: 'alice@test.com' },
        { Name: 'Bob', Email: 'bob@test.com' },
      ],
    })
    const result = await wrapper.vm.$.setupState.fetchItems()
    expect(result.items).toHaveLength(2)
    expect(result.total).toBe(2)
    expect(result.items[0].id).toBe(0)
    expect(result.items[0].Name).toBe('Alice')
    expect(result.items[1].id).toBe(1)
  })

  it('fetchItems handles empty previewData', async () => {
    const wrapper = mountComponent()
    const result = await wrapper.vm.$.setupState.fetchItems()
    expect(result.items).toHaveLength(0)
    expect(result.total).toBe(0)
  })

  it('fetchItems converts null/undefined values to empty string', async () => {
    const wrapper = mountComponent({
      previewData: [{ Name: null, Email: undefined }],
    })
    const result = await wrapper.vm.$.setupState.fetchItems()
    expect(result.items[0].Name).toBe('')
    expect(result.items[0].Email).toBe('')
  })
})
