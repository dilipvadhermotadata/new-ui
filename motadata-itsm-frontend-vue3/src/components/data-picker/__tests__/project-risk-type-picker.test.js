import { describe, it, expect, vi, beforeEach } from 'vitest'
import { shallowMount, flushPromises } from '@vue/test-utils'
import { nextTick } from 'vue'

// The bundled remaining-pickers/batch3 suites only smoke-test this picker, so
// the archived handling, the mandatory default and the missing-item fetch are
// all unexercised.

const store = vi.hoisted(() => ({ fetch: vi.fn().mockResolvedValue() }))
const state = vi.hoisted(() => ({ types: null, loaded: null }))
const getRiskTypesApi = vi.hoisted(() => vi.fn().mockResolvedValue({ items: [] }))
const buildQual = vi.hoisted(() => vi.fn((...a) => ({ qual: a })))

vi.mock('@/state/project-risk-type/projectRiskTypeStore', () => ({
  useProjectRiskTypeStore: () => store,
}))
vi.mock('@/state/project-risk-type/helpers', async () => {
  const { ref } = await import('vue')
  state.types = ref([])
  state.loaded = ref(true)
  return {
    useProjectRiskTypeComputed: () => ({
      projectRiskTypes: state.types,
      isProjectRiskTypeLoadedOption: state.loaded,
    }),
  }
})
vi.mock('@/data/qualification', () => ({
  buildRelationalQualificationStructure: buildQual,
}))
vi.mock('@/modules/project-management/project-management-api', () => ({
  getRiskTypesApi,
}))

import ProjectRiskTypePicker from '../project-risk-type-picker.vue'

const LOW = { id: 1, key: 1, name: 'Low', archived: false }
const HIGH = { id: 2, key: 2, name: 'High', archived: false }
const OLD = { id: 3, key: 3, name: 'Retired', archived: true }

const st = (w) => w.vm.$.setupState
const picker = (w) => w.findComponent({ name: 'FlotoDropdownPicker' })

// The global stub declares no props, so every binding would land in attrs and
// props() would read undefined.
const FlotoDropdownPicker = {
  name: 'FlotoDropdownPicker',
  props: [
    'modelValue',
    'options',
    'disabled',
    'multiple',
    'mandatory',
    'validateArchivedValue',
    'searchable',
    'placeholder',
    'asInput',
    'textOnly',
  ],
  emits: ['change', 'update:model-value', 'selected'],
  template: '<div class="dropdown"><slot name="trigger" /></div>',
}

const factory = async (props = {}, attrs = {}) => {
  const w = shallowMount(ProjectRiskTypePicker, {
    props,
    attrs,
    global: { stubs: { FlotoDropdownPicker } },
  })
  await flushPromises()
  return w
}

beforeEach(() => {
  vi.clearAllMocks()
  store.fetch.mockResolvedValue()
  getRiskTypesApi.mockResolvedValue({ items: [] })
  state.types.value = [LOW, HIGH, OLD]
  state.loaded.value = true
})

describe('ProjectRiskTypePicker — options', () => {
  it('offers the active risk types', async () => {
    const w = await factory()
    expect(st(w).options.map((o) => o.id)).toEqual([1, 2])
  })

  it('hides archived types from the list', async () => {
    const w = await factory()
    expect(st(w).options.map((o) => o.id)).not.toContain(3)
  })

  // An already-selected archived type must still appear, or the field would
  // render blank on an existing record.
  it('keeps a selected type visible even when archived, but locked', async () => {
    const w = await factory({ modelValue: 3 })
    const retired = st(w).options.find((o) => o.id === 3)
    expect(retired).toBeDefined()
    expect(retired.disabled).toBe(true)
  })

  it('does not duplicate a selected type that is still active', async () => {
    const w = await factory({ modelValue: 1 })
    expect(st(w).options.filter((o) => o.id === 1)).toHaveLength(1)
  })

  it('keeps every selected type when several are chosen', async () => {
    const w = await factory({ modelValue: [1, 3], multiple: true })
    expect(st(w).options.map((o) => o.id)).toEqual(expect.arrayContaining([1, 2, 3]))
  })

  it('offers only the active types when nothing is selected', async () => {
    const w = await factory({ modelValue: undefined })
    expect(st(w).options.map((o) => o.id)).toEqual([1, 2])
  })

  it('passes the options down to the dropdown', async () => {
    const w = await factory()
    expect(
      picker(w)
        .props('options')
        .map((o) => o.id)
    ).toEqual([1, 2])
  })
})

describe('ProjectRiskTypePicker — selection', () => {
  it('emits both events when a type is chosen', async () => {
    const w = await factory()
    await picker(w).vm.$emit('update:model-value', 2)
    expect(w.emitted('update:modelValue')[0]).toEqual([2])
    expect(w.emitted('change')[0]).toEqual([2])
  })

  // Clearing must send the unassigned sentinel, not undefined, or the server
  // keeps the previous value.
  it.each([
    [undefined, 'cleared'],
    [null, 'nulled'],
    ['', 'emptied'],
  ])('sends the unassigned sentinel when %s (%s)', async (value) => {
    const w = await factory()
    st(w).handleChange(value)
    expect(w.emitted('update:modelValue')[0]).toEqual([0])
  })

  it('emits on the change event as well as the model update', async () => {
    const w = await factory()
    await picker(w).vm.$emit('change', 1)
    expect(w.emitted('change')[0]).toEqual([1])
  })

  it('passes a selected option straight through', async () => {
    const w = await factory()
    await picker(w).vm.$emit('selected', { id: 1 })
    expect(w.emitted('selected')[0]).toEqual([{ id: 1 }])
  })
})

describe('ProjectRiskTypePicker — loading', () => {
  it('fetches the types when the store has none', async () => {
    state.loaded.value = false
    await factory()
    expect(store.fetch).toHaveBeenCalled()
  })

  it('does not refetch when the store is already loaded', async () => {
    await factory()
    expect(store.fetch).not.toHaveBeenCalled()
  })

  it('selects the first type when mandatory and nothing is set', async () => {
    const w = await factory({ mandatory: true })
    await nextTick()
    expect(w.emitted('update:modelValue')[0]).toEqual([1])
  })

  it('leaves an existing value alone when mandatory', async () => {
    const w = await factory({ mandatory: true, modelValue: 2 })
    await nextTick()
    expect(w.emitted('update:modelValue')).toBeUndefined()
  })

  it('selects nothing when not mandatory', async () => {
    const w = await factory()
    await nextTick()
    expect(w.emitted('update:modelValue')).toBeUndefined()
  })

  it('applies the mandatory default once the store finishes loading', async () => {
    state.loaded.value = false
    const w = await factory({ mandatory: true })
    state.loaded.value = true
    await nextTick()
    await nextTick()
    expect(w.emitted('update:modelValue')?.[0]).toEqual([1])
  })

  it('selects nothing when there are no types to choose from', async () => {
    state.types.value = []
    const w = await factory({ mandatory: true })
    await nextTick()
    expect(w.emitted('update:modelValue')).toBeUndefined()
  })
})

describe('ProjectRiskTypePicker — resolving a value the store does not have', () => {
  it('fetches the missing type so the field is not blank', async () => {
    getRiskTypesApi.mockResolvedValue({ items: [{ id: 99, name: 'Gone', archived: true }] })
    const w = await factory({ modelValue: 99 })
    expect(getRiskTypesApi).toHaveBeenCalled()
    expect(st(w).archivedOptions.map((o) => o.id)).toEqual([99])
  })

  it('locks the recovered type so it cannot be re-selected', async () => {
    getRiskTypesApi.mockResolvedValue({ items: [{ id: 99, archived: true }] })
    const w = await factory({ modelValue: 99 })
    expect(st(w).archivedOptions[0].disabled).toBe(true)
  })

  it('queries by the missing ids only', async () => {
    await factory({ modelValue: 99 })
    expect(buildQual).toHaveBeenCalledWith('id', 'in', [99], 'long', 'db')
  })

  it('asks for archived records explicitly', async () => {
    await factory({ modelValue: 99 })
    expect(getRiskTypesApi.mock.calls[0][3]).toEqual({ archived: true })
  })

  it('does not query when the value is already in the store', async () => {
    await factory({ modelValue: 1 })
    expect(getRiskTypesApi).not.toHaveBeenCalled()
  })

  it('does not query when nothing is selected', async () => {
    await factory()
    expect(getRiskTypesApi).not.toHaveBeenCalled()
  })

  it('counts caller-supplied options as available too', async () => {
    await factory({ modelValue: 99 }, { 'additional-options': [{ id: 99, name: 'Extra' }] })
    expect(getRiskTypesApi).not.toHaveBeenCalled()
  })

  // With validation on, a single stale value is cleared rather than recovered.
  it('clears a single stale value when archived values are rejected', async () => {
    const w = await factory({ modelValue: 99, validateArchivedValue: true })
    expect(w.emitted('update:modelValue')[0]).toEqual([0])
    expect(getRiskTypesApi).not.toHaveBeenCalled()
  })

  it('still recovers stale values in multi-select, where clearing would lose the rest', async () => {
    getRiskTypesApi.mockResolvedValue({ items: [{ id: 99 }] })
    await factory({ modelValue: [1, 99], validateArchivedValue: true, multiple: true })
    expect(getRiskTypesApi).toHaveBeenCalled()
  })

  it('survives a failed lookup without breaking the field', async () => {
    vi.spyOn(console, 'error').mockImplementation(() => {})
    getRiskTypesApi.mockRejectedValue(new Error('boom'))
    const w = await factory({ modelValue: 99 })
    expect(st(w).archivedOptions).toEqual([])
    expect(picker(w).exists()).toBe(true)
  })
})

describe('ProjectRiskTypePicker — pass-through', () => {
  it.each([
    ['disabled', true],
    ['multiple', true],
    ['mandatory', true],
    ['searchable', false],
    ['textOnly', true],
    ['asInput', true],
  ])('forwards %s to the dropdown', async (prop, value) => {
    const w = await factory({ [prop]: value })
    expect(picker(w).props(prop)).toBe(value)
  })

  it('forwards the placeholder', async () => {
    const w = await factory({ placeholder: 'Pick one' })
    expect(picker(w).props('placeholder')).toBe('Pick one')
  })

  it('renders the caller trigger slot when given one', async () => {
    const w = shallowMount(ProjectRiskTypePicker, {
      slots: { trigger: '<button class="my-trigger" />' },
      global: { stubs: { FlotoDropdownPicker } },
    })
    await flushPromises()
    expect(w.find('.my-trigger').exists()).toBe(true)
  })
})
