import { describe, it, expect, vi, beforeEach } from 'vitest'
import { shallowMount, flushPromises } from '@vue/test-utils'
import { nextTick } from 'vue'

// base-project-type-picker.test.js covers the happy path; the archived
// filtering, the mandatory default and the missing-item recovery — which is
// where all the branching lives — are unreached.

const state = vi.hoisted(() => ({ opts: null, loaded: null }))
const fetchProjectTypes = vi.hoisted(() => vi.fn())
const getProjectTypesApi = vi.hoisted(() => vi.fn().mockResolvedValue({ items: [] }))
const buildRel = vi.hoisted(() => vi.fn((...a) => ({ rel: a })))

vi.mock('@/state/project-type', async () => {
  const { ref } = await import('vue')
  state.opts = ref([])
  state.loaded = ref(true)
  return {
    useProjectTypeComputed: () => ({
      projectTypeOptions: state.opts,
      isProjectTypeLoadedOption: state.loaded,
    }),
    useProjectTypeMethods: () => ({ fetchProjectTypes }),
  }
})
vi.mock('@/data/qualification', () => ({ buildRelationalQualificationStructure: buildRel }))
vi.mock('@/modules/project-management/project-management-api', () => ({ getProjectTypesApi }))
vi.mock('@/utils/value', () => ({ getDropdownItemValue: (o) => o.key ?? o.id }))

import ProjectTypePicker from '../_base-project-type-picker.vue'

const INTERNAL = { id: 1, key: 1, name: 'Internal', archived: false }
const CLIENT = { id: 2, key: 2, name: 'Client', archived: false }
const OLD = { id: 3, key: 3, name: 'Retired', archived: true }

const st = (w) => w.vm.$.setupState

const factory = async (props = {}, attrs = {}) => {
  const w = shallowMount(ProjectTypePicker, { props, attrs })
  await flushPromises()
  return w
}

beforeEach(() => {
  vi.clearAllMocks()
  getProjectTypesApi.mockResolvedValue({ items: [] })
  state.opts.value = [INTERNAL, CLIENT, OLD]
  state.loaded.value = true
})

describe('FlotoProjectTypePicker — options', () => {
  it('offers the active project types', async () => {
    expect(st(await factory()).options.map((o) => o.id)).toEqual([1, 2])
  })

  it('hides archived types', async () => {
    expect(st(await factory()).options.map((o) => o.id)).not.toContain(3)
  })

  // An already-selected archived type must stay visible or an existing project
  // would render a blank type field.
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

  it('keeps every selected type in a multi-selection', async () => {
    const w = await factory({ modelValue: [1, 3], multiple: true })
    expect(st(w).options.map((o) => o.id)).toEqual(expect.arrayContaining([1, 2, 3]))
  })

  it('appends recovered archived types to the list', async () => {
    const w = await factory()
    st(w).state.archivedOptions = [{ id: 9, key: 9 }]
    await nextTick()
    expect(st(w).options.map((o) => o.id)).toContain(9)
  })
})

describe('FlotoProjectTypePicker — loading and defaults', () => {
  it('fetches the types when the store is cold', async () => {
    state.loaded.value = false
    await factory()
    expect(fetchProjectTypes).toHaveBeenCalled()
  })

  it('does not refetch when the store is warm', async () => {
    await factory()
    expect(fetchProjectTypes).not.toHaveBeenCalled()
  })

  it('selects the first type when one is required', async () => {
    const w = await factory({ mandatory: true })
    await flushPromises()
    expect(w.emitted('change')[0]).toEqual([1])
  })

  it('leaves an existing value alone', async () => {
    const w = await factory({ mandatory: true, modelValue: 2 })
    await flushPromises()
    expect(w.emitted('change')).toBeUndefined()
  })

  it('selects nothing when a default is not required', async () => {
    const w = await factory()
    await flushPromises()
    expect(w.emitted('change')).toBeUndefined()
  })

  it('selects nothing when there are no types to choose from', async () => {
    state.opts.value = []
    const w = await factory({ mandatory: true })
    await flushPromises()
    expect(w.emitted('change')).toBeUndefined()
  })

  it('applies the default once the store finishes loading', async () => {
    state.loaded.value = false
    const w = await factory({ mandatory: true })
    state.loaded.value = true
    await flushPromises()
    expect(w.emitted('change')?.[0]).toEqual([1])
  })
})

describe('FlotoProjectTypePicker — recovering a type the store lacks', () => {
  it('fetches the missing type so the field is not blank', async () => {
    getProjectTypesApi.mockResolvedValue({ items: [{ id: 99, archived: true }] })
    const w = await factory()
    await w.setProps({ modelValue: 99 })
    await flushPromises()
    expect(getProjectTypesApi).toHaveBeenCalled()
    expect(st(w).state.archivedOptions[0]).toMatchObject({ id: 99, disabled: true })
  })

  it('queries only the missing ids, asking for archived records', async () => {
    const w = await factory()
    await w.setProps({ modelValue: 99 })
    await flushPromises()
    expect(buildRel).toHaveBeenCalledWith('id', 'in', [99], 'long', 'db')
    expect(getProjectTypesApi.mock.calls[0][3]).toEqual({ archived: true })
  })

  it('does not query for a type the store already has', async () => {
    const w = await factory()
    await w.setProps({ modelValue: 1 })
    await flushPromises()
    expect(getProjectTypesApi).not.toHaveBeenCalled()
  })

  it('does not query when the value is cleared', async () => {
    const w = await factory({ modelValue: 1 })
    await w.setProps({ modelValue: undefined })
    await flushPromises()
    expect(getProjectTypesApi).not.toHaveBeenCalled()
  })

  // The watcher reads the caller's options through useAttrs: getCurrentInstance() there was null
  // once the watcher re-fired, so they were skipped and a needless archived lookup ran.
  it('consults caller-supplied options before querying', async () => {
    const w = await factory({}, { 'additional-options': [{ id: 99, key: 99 }] })
    await w.setProps({ modelValue: 99 })
    await flushPromises()
    expect(getProjectTypesApi).not.toHaveBeenCalled()
  })

  it('clears a single stale value when archived values are rejected', async () => {
    const w = await factory({ validateArchivedValue: true })
    await w.setProps({ modelValue: 99 })
    await flushPromises()
    expect(w.emitted('change').at(-1)).toEqual([0])
    expect(getProjectTypesApi).not.toHaveBeenCalled()
  })

  it('recovers instead of clearing in multi-select', async () => {
    getProjectTypesApi.mockResolvedValue({ items: [{ id: 99 }] })
    const w = await factory({ validateArchivedValue: true, multiple: true })
    await w.setProps({ modelValue: [1, 99] })
    await flushPromises()
    expect(getProjectTypesApi).toHaveBeenCalled()
  })

  it('does not query while the store is still cold', async () => {
    state.loaded.value = false
    const w = await factory()
    await w.setProps({ modelValue: 99 })
    await flushPromises()
    expect(getProjectTypesApi).not.toHaveBeenCalled()
  })

  it('recovers nothing when the lookup comes back empty', async () => {
    getProjectTypesApi.mockResolvedValue({})
    const w = await factory()
    await w.setProps({ modelValue: 99 })
    await flushPromises()
    expect(st(w).state.archivedOptions).toEqual([])
  })
})

// TFS-50965: the condition builder adds None (0) through additional-options. Picking it after mount
// re-fires the value watcher, where getCurrentInstance() is null, so None read as a missing type.
describe('FlotoProjectTypePicker — an extra option picked after mount', () => {
  const NONE = { id: 0, key: 0, name: 'None' }

  // The server answers `id in [0]` with every type, so fetching None listed them all twice.
  beforeEach(() => getProjectTypesApi.mockResolvedValue({ items: [INTERNAL, CLIENT] }))

  it('does not fetch None, so each type is listed once while None comes and goes', async () => {
    const w = await factory({ modelValue: [1], multiple: true }, { 'additional-options': [NONE] })

    for (const modelValue of [[1, 0], [0], [0, 2], []]) {
      await w.setProps({ modelValue })
      await flushPromises()
      expect(st(w).options.map((o) => o.id)).toEqual([1, 2])
    }
    expect(getProjectTypesApi).not.toHaveBeenCalled()
  })

  it('still fetches a type that really is missing', async () => {
    const w = await factory({ modelValue: [1], multiple: true }, { 'additional-options': [NONE] })

    await w.setProps({ modelValue: [1, 0, 9] })
    await flushPromises()

    expect(buildRel).toHaveBeenCalledWith('id', 'in', [9], 'long', 'db')
  })
})
