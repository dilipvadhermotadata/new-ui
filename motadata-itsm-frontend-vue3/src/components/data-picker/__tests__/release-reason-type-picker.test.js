import { describe, it, expect, vi, beforeEach } from 'vitest'
import { shallowMount, flushPromises } from '@vue/test-utils'
import { nextTick } from 'vue'

// Only smoke-tested by the bundled picker suites; the archived handling, the
// mandatory default and the missing-item recovery are all unreached.

const state = vi.hoisted(() => ({ opts: null, loaded: null }))
const fetchReleaseReasonTypes = vi.hoisted(() => vi.fn().mockResolvedValue())
const getReasonTypesApi = vi.hoisted(() => vi.fn().mockResolvedValue({ items: [] }))
const buildQual = vi.hoisted(() => vi.fn((...a) => ({ qual: a })))

vi.mock('@/state/release-reason-type/helpers', async () => {
  const { ref } = await import('vue')
  state.opts = ref([])
  state.loaded = ref(true)
  return {
    useReleaseReasonTypeComputed: () => ({
      releaseReasonTypeOptions: state.opts,
      isReleaseReasonTypeLoadedOption: state.loaded,
    }),
    useReleaseReasonTypeMethods: () => ({ fetchReleaseReasonTypes }),
  }
})
vi.mock('@/data/qualification', () => ({ buildRelationalQualificationStructure: buildQual }))
vi.mock('@/modules/release-management/api/reason-type-api', () => ({ getReasonTypesApi }))

import ReleaseReasonTypePicker from '../release-reason-type-picker.vue'

const PLANNED = { id: 1, key: 1, name: 'Planned', archived: false }
const URGENT = { id: 2, key: 2, name: 'Urgent', archived: false }
const OLD = { id: 3, key: 3, name: 'Retired', archived: true }

const FlotoDropdownPicker = {
  name: 'FlotoDropdownPicker',
  props: ['modelValue', 'options', 'searchable', 'multiple', 'validateArchivedValue', 'mandatory'],
  emits: ['update:model-value'],
  template: '<div class="dropdown" />',
}

const st = (w) => w.vm.$.setupState
const picker = (w) => w.findComponent({ name: 'FlotoDropdownPicker' })

const factory = async (props = {}, attrs = {}) => {
  const w = shallowMount(ReleaseReasonTypePicker, {
    props,
    attrs,
    global: { stubs: { FlotoDropdownPicker } },
  })
  await flushPromises()
  return w
}

beforeEach(() => {
  vi.clearAllMocks()
  fetchReleaseReasonTypes.mockResolvedValue()
  getReasonTypesApi.mockResolvedValue({ items: [] })
  state.opts.value = [PLANNED, URGENT, OLD]
  state.loaded.value = true
})

describe('ReleaseReasonTypePicker — options', () => {
  it('offers the active reason types', async () => {
    expect(st(await factory()).options.map((o) => o.id)).toEqual([1, 2])
  })

  it('hides archived types', async () => {
    expect(st(await factory()).options.map((o) => o.id)).not.toContain(3)
  })

  it('keeps a selected archived type visible but locked', async () => {
    const w = await factory({ modelValue: 3 })
    const old = st(w).options.find((o) => o.id === 3)
    expect(old).toBeDefined()
    expect(old.disabled).toBe(true)
  })

  it('does not duplicate a selected type that is still active', async () => {
    const w = await factory({ modelValue: 1 })
    expect(st(w).options.filter((o) => o.id === 1)).toHaveLength(1)
  })

  it('tolerates an unresolved options list', async () => {
    state.opts.value = null
    expect(st(await factory()).options).toEqual([])
  })

  it('passes the options to the dropdown', async () => {
    expect(
      picker(await factory())
        .props('options')
        .map((o) => o.id)
    ).toEqual([1, 2])
  })
})

describe('ReleaseReasonTypePicker — selection', () => {
  it('relays the chosen value upward', async () => {
    const w = await factory()
    await picker(w).vm.$emit('update:model-value', 2)
    expect(w.emitted('update:modelValue')[0]).toEqual([2])
  })

  it('relays a cleared value as-is', async () => {
    const w = await factory()
    st(w).handleUpdate(undefined)
    expect(w.emitted('update:modelValue')[0]).toEqual([undefined])
  })
})

describe('ReleaseReasonTypePicker — loading and defaults', () => {
  it('fetches the list when the store is empty', async () => {
    state.loaded.value = false
    await factory()
    expect(fetchReleaseReasonTypes).toHaveBeenCalled()
  })

  it('does not refetch when the store is loaded', async () => {
    await factory()
    expect(fetchReleaseReasonTypes).not.toHaveBeenCalled()
  })

  it('selects the first type when mandatory and unset', async () => {
    const w = await factory({ mandatory: true })
    await nextTick()
    expect(w.emitted('update:modelValue')[0]).toEqual([1])
  })

  it('announces the default it picked', async () => {
    const w = await factory({ mandatory: true })
    await nextTick()
    expect(w.emitted('set-default-value')[0]).toEqual([1])
  })

  it('leaves an existing value alone', async () => {
    const w = await factory({ mandatory: true, modelValue: 2 })
    await nextTick()
    expect(w.emitted('update:modelValue')).toBeUndefined()
  })

  it('picks nothing when not mandatory', async () => {
    const w = await factory()
    await nextTick()
    expect(w.emitted('update:modelValue')).toBeUndefined()
  })

  it('picks nothing when there is nothing to pick', async () => {
    state.opts.value = []
    const w = await factory({ mandatory: true })
    await nextTick()
    expect(w.emitted('update:modelValue')).toBeUndefined()
  })

  it('applies the default once loading completes', async () => {
    state.loaded.value = false
    const w = await factory({ mandatory: true })
    state.loaded.value = true
    await flushPromises()
    expect(w.emitted('update:modelValue')?.[0]).toEqual([1])
  })
})

describe('ReleaseReasonTypePicker — recovering a value the store lacks', () => {
  it('fetches the missing type so the field is not blank', async () => {
    getReasonTypesApi.mockResolvedValue({ items: [{ id: 99, archived: true }] })
    const w = await factory({ modelValue: 99 })
    expect(getReasonTypesApi).toHaveBeenCalled()
    expect(st(w).archivedOptions.map((o) => o.id)).toEqual([99])
  })

  it('locks the recovered type', async () => {
    getReasonTypesApi.mockResolvedValue({ items: [{ id: 99, archived: true }] })
    const w = await factory({ modelValue: 99 })
    expect(st(w).archivedOptions[0].disabled).toBe(true)
  })

  it('queries only the missing ids, including archived records', async () => {
    await factory({ modelValue: 99 })
    expect(buildQual).toHaveBeenCalledWith('id', 'in', [99], 'long', 'db')
    expect(getReasonTypesApi.mock.calls[0][3]).toEqual({ archived: true })
  })

  it('does not query for a value the store already has', async () => {
    await factory({ modelValue: 1 })
    expect(getReasonTypesApi).not.toHaveBeenCalled()
  })

  it('does not query when nothing is selected', async () => {
    await factory()
    expect(getReasonTypesApi).not.toHaveBeenCalled()
  })

  it('counts caller-supplied options as available', async () => {
    await factory({ modelValue: 99 }, { 'additional-options': [{ id: 99 }] })
    expect(getReasonTypesApi).not.toHaveBeenCalled()
  })

  it('clears a single stale value when archived values are rejected', async () => {
    const w = await factory({ modelValue: 99, validateArchivedValue: true })
    expect(w.emitted('update:modelValue')[0]).toEqual([0])
    expect(getReasonTypesApi).not.toHaveBeenCalled()
  })

  it('recovers instead of clearing in multi-select', async () => {
    getReasonTypesApi.mockResolvedValue({ items: [{ id: 99 }] })
    await factory({ modelValue: [1, 99], validateArchivedValue: true, multiple: true })
    expect(getReasonTypesApi).toHaveBeenCalled()
  })

  it('re-checks when the bound value changes', async () => {
    const w = await factory({ modelValue: 1 })
    getReasonTypesApi.mockClear()
    await w.setProps({ modelValue: 99 })
    await flushPromises()
    expect(getReasonTypesApi).toHaveBeenCalled()
  })

  it('survives a failed lookup', async () => {
    vi.spyOn(console, 'error').mockImplementation(() => {})
    getReasonTypesApi.mockRejectedValue(new Error('boom'))
    const w = await factory({ modelValue: 99 })
    expect(st(w).archivedOptions).toEqual([])
    expect(picker(w).exists()).toBe(true)
  })
})

describe('ReleaseReasonTypePicker — pass-through', () => {
  it.each([
    ['searchable', false],
    ['multiple', true],
    ['mandatory', true],
    ['validateArchivedValue', true],
  ])('forwards %s to the dropdown', async (prop, value) => {
    expect(picker(await factory({ [prop]: value })).props(prop)).toBe(value)
  })

  it('forwards the bound value', async () => {
    expect(picker(await factory({ modelValue: 2 })).props('modelValue')).toBe(2)
  })
})
