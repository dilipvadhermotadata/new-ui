import { describe, it, expect, vi, beforeEach } from 'vitest'
import { ref } from 'vue'

const favouriteItems = ref(() => [])
const updateModulePreference = vi.hoisted(() => vi.fn())
const fetchPreferences = vi.hoisted(() => vi.fn())

vi.mock('@/state/preference/helpers', () => ({
  usePreferenceComputed: () => ({ favouriteItems }),
  usePreferenceMethods: () => ({ updateModulePreference, fetchPreferences }),
}))

import { useDashboardFavourites } from '../useDashboardFavourites'

describe('useDashboardFavourites', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    favouriteItems.value = () => [1, 2]
    updateModulePreference.mockResolvedValue()
  })

  it('exposes favourite ids as a set', () => {
    const { favouriteIdSet } = useDashboardFavourites()
    expect(favouriteIdSet.value.has(1)).toBe(true)
    expect(favouriteIdSet.value.has(3)).toBe(false)
  })

  it('adds a board that is not yet a favourite and refreshes preferences', async () => {
    const { toggleFavourite } = useDashboardFavourites()
    await toggleFavourite({ id: 3 })
    expect(updateModulePreference).toHaveBeenCalledWith(
      expect.objectContaining({ favouriteItems: [1, 2, 3] })
    )
    expect(fetchPreferences).toHaveBeenCalledTimes(1)
  })

  it('removes a board that is already a favourite', async () => {
    const { toggleFavourite } = useDashboardFavourites()
    await toggleFavourite({ id: 1 })
    expect(updateModulePreference).toHaveBeenCalledWith(
      expect.objectContaining({ favouriteItems: [2] })
    )
  })
})
