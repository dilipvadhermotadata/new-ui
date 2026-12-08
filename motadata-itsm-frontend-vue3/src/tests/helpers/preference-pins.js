// Drives usePinnedFields in component tests. The test file must mock
// '@/state/preference/api' with `updatePreferenceApi: vi.fn().mockResolvedValue({})`.
import { createPinia, setActivePinia } from 'pinia'
import { updatePreferenceApi } from '@/state/preference/api'
import { usePreferenceStore } from '@/state/preference/preferenceStore'

export function seedPinnedFields(moduleName, pinnedFields) {
  const store = usePreferenceStore()
  store.$patch((state) => {
    state.preference = {
      ...state.preference,
      modulePreferences: {
        ...state.preference.modulePreferences,
        [moduleName]: { moduleName, pinnedFields },
      },
    }
  })
}

// The global setup keeps one Pinia per file, so pins seeded by one test would
// leak into the next without a fresh store here.
export function resetPinSaves() {
  setActivePinia(createPinia())
  updatePreferenceApi.mockClear()
}

// pinnedFields as the last PATCH sent them for this module
export function savedPinnedFields(moduleName) {
  const lastCall = updatePreferenceApi.mock.calls.at(-1)
  return lastCall?.[0].modulePreferences[moduleName]?.pinnedFields
}
