import { describe, it, expect, vi, beforeEach } from 'vitest'
import { shallowMount, flushPromises } from '@vue/test-utils'
import { nextTick } from 'vue'

// The last uncovered branches in two thin pickers: the release type's archived
// recovery and mandatory default, and the time picker's per-user format
// override of the organisation default.

const getReleaseTypesApi = vi.hoisted(() => vi.fn())
const fetchReleaseTypes = vi.hoisted(() => vi.fn())
const buildRel = vi.hoisted(() => vi.fn((...a) => ({ rel: a })))
const rt = vi.hoisted(() => ({ options: null, loaded: null }))
const acct = vi.hoisted(() => ({ org: null, auth: null }))

vi.mock('@/composables/useI18n', () => ({ useI18n: () => ({ t: (k) => k, tc: (k) => k }) }))
vi.mock('@/data/qualification', () => ({ buildRelationalQualificationStructure: buildRel }))
vi.mock('@/modules/release-management/api/release-type-api', () => ({ getReleaseTypesApi }))
vi.mock('@/state/release-type', async () => {
  const { ref } = await import('vue')
  rt.options = ref([])
  rt.loaded = ref(true)
  return {
    useReleaseTypeComputed: () => ({
      releaseTypeOptions: rt.options,
      isReleaseTypeLoadedOption: rt.loaded,
    }),
    useReleaseTypeMethods: () => ({ fetchReleaseTypes }),
  }
})
vi.mock('@/state/auth/authStore', async () => {
  const { reactive } = await import('vue')
  acct.auth = reactive({ user: {} })
  return { useAuthStore: () => acct.auth }
})
vi.mock('@/state/organization/helpers', async () => {
  const { ref } = await import('vue')
  acct.org = ref({})
  return { useOrganizationComputed: () => ({ organization: acct.org }) }
})

import ReleaseTypePicker from '../release-type-picker.vue'
import TimePicker from '../_base-time-picker.vue'

const STANDARD = { id: 1, key: 1, text: 'Standard' }
const EMERGENCY = { id: 2, key: 2, text: 'Emergency' }
const RETIRED = { id: 3, key: 3, text: 'Retired', archived: true }

const st = (w) => w.vm.$.setupState

const releasePicker = async (props = {}, attrs = {}) => {
  const w = shallowMount(ReleaseTypePicker, { props, attrs })
  await flushPromises()
  return w
}

beforeEach(() => {
  vi.clearAllMocks()
  rt.options.value = [STANDARD, EMERGENCY, RETIRED]
  rt.loaded.value = true
  getReleaseTypesApi.mockResolvedValue({ items: [] })
  acct.org.value = {}
  acct.auth.user = {}
})

describe('ReleaseTypePicker — the types on offer', () => {
  it('offers the active types', async () => {
    expect(st(await releasePicker()).options.map((o) => o.id)).toEqual([1, 2])
  })

  it('hides archived types', async () => {
    expect(st(await releasePicker()).options.map((o) => o.id)).not.toContain(3)
  })

  // An archived type that is still selected has to stay visible, or an
  // existing release would render a blank type field.
  it('keeps a selected archived type visible but locked', async () => {
    const w = await releasePicker({ modelValue: 3 })
    const stale = st(w).options.find((o) => o.id === 3)
    expect(stale).toBeDefined()
    expect(stale.disabled).toBe(true)
  })

  it('does not duplicate a selected type that is still active', async () => {
    const w = await releasePicker({ modelValue: 1 })
    expect(st(w).options.filter((o) => o.id === 1)).toHaveLength(1)
  })

  it('keeps every selected type in a multi-selection', async () => {
    const w = await releasePicker({ modelValue: [1, 3] })
    expect(st(w).options.map((o) => o.id)).toEqual(expect.arrayContaining([1, 2, 3]))
  })

  it('offers nothing when there are no types at all', async () => {
    rt.options.value = []
    expect(st(await releasePicker()).options).toEqual([])
  })

  it('relays the chosen type', async () => {
    const w = await releasePicker()
    st(w).handleUpdate(2)
    expect(w.emitted('update:modelValue').at(-1)).toEqual([2])
  })
})

describe('ReleaseTypePicker — loading and the mandatory default', () => {
  it('fetches the types when the store is cold', async () => {
    rt.loaded.value = false
    await releasePicker()
    expect(fetchReleaseTypes).toHaveBeenCalled()
  })

  it('does not refetch when the store is warm', async () => {
    await releasePicker()
    expect(fetchReleaseTypes).not.toHaveBeenCalled()
  })

  it('selects the first type when one is required', async () => {
    const w = await releasePicker({ mandatory: true })
    await nextTick()
    expect(w.emitted('update:modelValue')[0]).toEqual([1])
  })

  it('leaves an existing value alone', async () => {
    const w = await releasePicker({ mandatory: true, modelValue: 2 })
    await nextTick()
    expect(w.emitted('update:modelValue')).toBeUndefined()
  })

  it('selects nothing when a default is not required', async () => {
    const w = await releasePicker()
    await nextTick()
    expect(w.emitted('update:modelValue')).toBeUndefined()
  })

  it('selects nothing when there are no types to choose from', async () => {
    rt.options.value = []
    const w = await releasePicker({ mandatory: true })
    await nextTick()
    expect(w.emitted('update:modelValue')).toBeUndefined()
  })

  it('applies the default once the store finishes loading', async () => {
    rt.loaded.value = false
    const w = await releasePicker({ mandatory: true })
    rt.loaded.value = true
    await flushPromises()
    await nextTick()
    expect(w.emitted('update:modelValue')?.[0]).toEqual([1])
  })
})

describe('ReleaseTypePicker — recovering a type the store lacks', () => {
  it('looks it up so the field is not blank', async () => {
    getReleaseTypesApi.mockResolvedValue({ items: [{ id: 99, archived: true }] })
    const w = await releasePicker({ modelValue: 99 })
    expect(buildRel).toHaveBeenCalledWith('id', 'in', [99], 'long', 'db')
    expect(getReleaseTypesApi.mock.calls[0][3]).toEqual({ archived: true })
    expect(st(w).state.archivedOptions[0]).toMatchObject({ id: 99, disabled: true })
  })

  it('adds what it recovered to the option list', async () => {
    getReleaseTypesApi.mockResolvedValue({ items: [{ id: 99, archived: true }] })
    const w = await releasePicker({ modelValue: 99 })
    expect(st(w).options.map((o) => o.id)).toContain(99)
  })

  it('marks an already-disabled record disabled too', async () => {
    getReleaseTypesApi.mockResolvedValue({ items: [{ id: 99, disabled: true }] })
    const w = await releasePicker({ modelValue: 99 })
    expect(st(w).state.archivedOptions[0].disabled).toBe(true)
  })

  it('does not look up a type the store already has', async () => {
    await releasePicker({ modelValue: 1 })
    expect(getReleaseTypesApi).not.toHaveBeenCalled()
  })

  it('does not look anything up without a value', async () => {
    await releasePicker()
    expect(getReleaseTypesApi).not.toHaveBeenCalled()
  })

  it('does not look anything up while the store is still cold', async () => {
    rt.loaded.value = false
    await releasePicker({ modelValue: 99 })
    expect(getReleaseTypesApi).not.toHaveBeenCalled()
  })

  it('recovers nothing when the lookup comes back empty', async () => {
    getReleaseTypesApi.mockResolvedValue({})
    const w = await releasePicker({ modelValue: 99 })
    expect(st(w).state.archivedOptions).toEqual([])
  })

  // The escape hatch lets a caller name a value the store lacks without
  // triggering a pointless archived lookup.
  it('accepts a value the caller supplied without looking it up', async () => {
    await releasePicker({ modelValue: 99 }, { 'additional-options': [{ id: 99, key: 99 }] })
    expect(getReleaseTypesApi).not.toHaveBeenCalled()
  })

  it('clears a single stale value when archived values are rejected', async () => {
    const w = await releasePicker({ modelValue: 99, validateArchivedValue: true })
    expect(w.emitted('update:modelValue').at(-1)).toEqual([0])
    expect(getReleaseTypesApi).not.toHaveBeenCalled()
  })

  it('recovers instead of clearing in multi-select', async () => {
    const w = shallowMount(ReleaseTypePicker, {
      props: { modelValue: [99], validateArchivedValue: true },
      attrs: { multiple: true },
    })
    await flushPromises()
    expect(getReleaseTypesApi).toHaveBeenCalled()
    expect(w.emitted('update:modelValue')).toBeUndefined()
  })
})

describe('FlotoTimePicker — which clock format is used', () => {
  const timePicker = (props = {}) => shallowMount(TimePicker, { props })

  it('falls back to a 12-hour clock when nothing is configured', () => {
    const w = timePicker()
    expect(st(w).timeFormat).toBeUndefined()
    expect(st(w).use12Hours).toBe(true)
  })

  it('follows the organisation setting', () => {
    acct.org.value = { timeFormat: 'HH:mm' }
    const w = timePicker()
    expect(st(w).timeFormat).toBe('HH:mm')
    expect(st(w).use12Hours).toBe(false)
  })

  // A user's own preference outranks the organisation default.
  it('lets the user override the organisation', () => {
    acct.org.value = { timeFormat: 'HH:mm' }
    acct.auth.user = { timeFormat: 'hh:mm A' }
    const w = timePicker()
    expect(st(w).timeFormat).toBe('hh:mm A')
    expect(st(w).use12Hours).toBe(true)
  })

  it('keeps the organisation setting when the user has no preference', () => {
    acct.org.value = { timeFormat: 'HH:mm' }
    acct.auth.user = { name: 'Alex' }
    expect(st(timePicker()).timeFormat).toBe('HH:mm')
  })

  it('takes the user preference when the organisation has none', () => {
    acct.auth.user = { timeFormat: 'HH:mm' }
    expect(st(timePicker()).timeFormat).toBe('HH:mm')
  })

  it('copes with no user record at all', () => {
    acct.auth.user = undefined
    acct.org.value = undefined
    expect(st(timePicker()).use12Hours).toBe(true)
  })

  it('relays the picked time with its moment', () => {
    const w = timePicker()
    const moment = { iso: true }
    st(w).handleChange('09:30 AM', moment)
    expect(w.emitted('update:modelValue')[0]).toEqual(['09:30 AM'])
    expect(w.emitted('change')[0]).toEqual(['09:30 AM', moment])
  })
})
