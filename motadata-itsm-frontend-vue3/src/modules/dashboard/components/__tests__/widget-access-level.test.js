import { describe, it, expect, vi } from 'vitest'
import { nextTick } from 'vue'
import { shallowMountWithPlugins } from '@tests/helpers/mount-helper'

vi.mock('@/composables/useI18n', () => ({
  useI18n: vi.fn(() => ({ t: (k) => k, tc: (k) => k })),
}))

import WidgetAccessLevel from '../widget-access-level.vue'

const mount = (value, resetForm = vi.fn()) =>
  shallowMountWithPlugins(WidgetAccessLevel, { props: { value, resetForm } })

describe('WidgetAccessLevel', () => {
  it('reads the stored level, deriving one only for records without it', () => {
    expect(mount({ id: 1, accessLevel: 'public', userIds: [9] }).vm.level).toBe('public')
    expect(mount({ userIds: [], groupIds: [] }).vm.level).toBe('public')
    expect(mount({ id: 1, userIds: [], groupIds: [] }).vm.level).toBe('private')
    expect(mount({ id: 1, userIds: [9], groupIds: [] }).vm.level).toBe('restricted')
    expect(mount({ id: 1, userIds: [], groupIds: [3] }).vm.level).toBe('restricted')
  })

  it('always sends accessLevel, clearing the lists unless restricted', async () => {
    const resetForm = vi.fn()
    const wrapper = mount(
      { id: 1, accessLevel: 'restricted', userIds: [9], groupIds: [3] },
      resetForm
    )
    expect(resetForm).not.toHaveBeenCalled()

    wrapper.vm.level = 'private'
    await nextTick()
    expect(resetForm).toHaveBeenLastCalledWith(
      expect.objectContaining({ accessLevel: 'private', userIds: [], groupIds: [] })
    )

    const legacy = vi.fn()
    mount({ id: 2, userIds: [9], groupIds: [] }, legacy)
    expect(legacy).toHaveBeenCalledWith(
      expect.objectContaining({ accessLevel: 'restricted', userIds: [9], groupIds: [] })
    )
  })
})
