import { describe, it, expect, vi } from 'vitest'
import { mount } from '@vue/test-utils'

vi.mock('@/modules/patch/helpers/options-map', () => ({
  patchUploadStatusOptions: () => [
    { key: 'uploaded', text: 'Uploaded' },
    { key: 'pending', text: 'Pending Upload' },
  ],
}))

import PatchUploadStatusPicker from '@components/data-picker/patch-upload-status-picker.vue'

describe('PatchUploadStatusPicker', () => {
  const wrap = (props = {}) => mount(PatchUploadStatusPicker, { props })

  it('renders without errors', () => {
    expect(wrap().exists()).toBe(true)
  })

  it('has unassignedValue of null', () => {
    expect(wrap().vm.$.setupState.unassignedValue).toBeNull()
  })

  it('generates options from patchUploadStatusOptions', () => {
    const opts = wrap().vm.$.setupState.options
    expect(opts).toHaveLength(2)
    expect(opts[0]).toMatchObject({ key: 'uploaded', text: 'Uploaded' })
  })
})
