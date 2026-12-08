import { describe, it, expect, vi } from 'vitest'
import { mount } from '@vue/test-utils'

vi.mock('@/modules/patch/helpers/options-map', () => ({
  patchDownloadStatusOptions: () => [
    { key: 'downloaded', text: 'Downloaded' },
    { key: 'pending', text: 'Pending' },
  ],
}))

import PatchDownloadStatusPicker from '@components/data-picker/patch-download-status-picker.vue'

describe('PatchDownloadStatusPicker', () => {
  const wrap = (props = {}) => mount(PatchDownloadStatusPicker, { props })

  it('renders without errors', () => {
    expect(wrap().exists()).toBe(true)
  })

  it('has unassignedValue of null', () => {
    expect(wrap().vm.$.setupState.unassignedValue).toBeNull()
  })

  it('generates options from patchDownloadStatusOptions', () => {
    const opts = wrap().vm.$.setupState.options
    expect(opts).toHaveLength(2)
    expect(opts[0]).toMatchObject({ key: 'downloaded', text: 'Downloaded' })
  })
})
