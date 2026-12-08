import { describe, it, expect, vi, beforeEach } from 'vitest'
import { shallowMount, flushPromises } from '@vue/test-utils'

// Two store-backed pickers whose bundled suites reach the happy path only:
// the archived recovery, the exclusion filter and the mandatory default are
// unreached.

const src = vi.hoisted(() => ({ opts: null }))
const task = vi.hoisted(() => ({ opts: null }))
const searchSourceApi = vi.hoisted(() => vi.fn().mockResolvedValue({ items: [] }))
const initTaskType = vi.hoisted(() => vi.fn())
const buildRel = vi.hoisted(() => vi.fn((...a) => ({ rel: a })))

vi.mock('@/state/source/helpers', async () => {
  const { ref } = await import('vue')
  src.opts = ref([])
  return {
    useSourceComputed: () => ({ sourceOptions: src.opts }),
    useSourceMethods: () => ({}),
  }
})
vi.mock('@/state/task', async () => {
  const { ref } = await import('vue')
  task.opts = ref([])
  return {
    useTaskComputed: () => ({ taskTypeOptions: task.opts }),
    useTaskMethods: () => ({ initTaskType }),
  }
})
vi.mock('@/modules/request-management/source-api', () => ({ searchSourceApi }))
vi.mock('@/data/qualification', () => ({ buildRelationalQualificationStructure: buildRel }))

import SourcePicker from '../_base-source-picker.vue'
import TaskTypePicker from '../_base-task-type-picker.vue'

const EMAIL = { id: 1, key: 1, text: 'Email', archived: false }
const PHONE = { id: 2, key: 2, text: 'Phone', archived: false }
const OLD = { id: 3, key: 3, text: 'Fax', archived: true }

const st = (w) => w.vm.$.setupState

const mountAsync = async (Comp, props = {}, attrs = {}) => {
  const w = shallowMount(Comp, { props, attrs })
  await flushPromises()
  return w
}

beforeEach(() => {
  vi.clearAllMocks()
  searchSourceApi.mockResolvedValue({ items: [] })
  src.opts.value = [EMAIL, PHONE, OLD]
  task.opts.value = [
    { id: 1, key: 1, systemName: 'Implementation', text: 'Implementation' },
    { id: 2, key: 2, systemName: 'Review', text: 'Review' },
  ]
})

describe('FlotoSourcePicker — options', () => {
  it('offers the active sources', async () => {
    expect(st(await mountAsync(SourcePicker)).options.map((o) => o.id)).toEqual([1, 2])
  })

  it('hides archived sources', async () => {
    expect(st(await mountAsync(SourcePicker)).options.map((o) => o.id)).not.toContain(3)
  })

  it('keeps a selected archived source visible but locked', async () => {
    const w = await mountAsync(SourcePicker, { modelValue: 3 })
    const fax = st(w).options.find((o) => o.id === 3)
    expect(fax).toBeDefined()
    expect(fax.disabled).toBe(true)
  })

  it('does not duplicate a selected source that is still active', async () => {
    const w = await mountAsync(SourcePicker, { modelValue: 1 })
    expect(st(w).options.filter((o) => o.id === 1)).toHaveLength(1)
  })

  it('keeps every selected source in a multi-selection', async () => {
    const w = await mountAsync(SourcePicker, { modelValue: [1, 3] })
    expect(st(w).options.map((o) => o.id)).toEqual(expect.arrayContaining([1, 2, 3]))
  })
})

describe('FlotoSourcePicker — recovering a source the store lacks', () => {
  it('fetches the missing source so the field is not blank', async () => {
    searchSourceApi.mockResolvedValue({ items: [{ id: 99, archived: true }] })
    const w = await mountAsync(SourcePicker, { modelValue: 99 })
    expect(searchSourceApi).toHaveBeenCalled()
    expect(st(w).state.archivedOptions[0]).toMatchObject({ id: 99, disabled: true })
  })

  it('queries only the missing ids, asking for archived records', async () => {
    await mountAsync(SourcePicker, { modelValue: 99 })
    expect(buildRel).toHaveBeenCalledWith('id', 'in', [99], 'long', 'db')
    expect(searchSourceApi.mock.calls[0][3]).toEqual({ archived: true })
  })

  it('does not query for a source the store already has', async () => {
    await mountAsync(SourcePicker, { modelValue: 1 })
    expect(searchSourceApi).not.toHaveBeenCalled()
  })

  it('does not query when nothing is selected', async () => {
    await mountAsync(SourcePicker)
    expect(searchSourceApi).not.toHaveBeenCalled()
  })

  it('counts caller-supplied options as available', async () => {
    await mountAsync(SourcePicker, { modelValue: 99 }, { 'additional-options': [{ id: 99 }] })
    expect(searchSourceApi).not.toHaveBeenCalled()
  })

  it('clears a single stale value when archived values are rejected', async () => {
    const w = await mountAsync(SourcePicker, { modelValue: 99, validateArchivedValue: true })
    expect(w.emitted('update:modelValue')[0]).toEqual([0])
    expect(searchSourceApi).not.toHaveBeenCalled()
  })

  it('recovers instead of clearing in multi-select', async () => {
    searchSourceApi.mockResolvedValue({ items: [{ id: 99 }] })
    await mountAsync(
      SourcePicker,
      { modelValue: [99], validateArchivedValue: true },
      { multiple: true }
    )
    expect(searchSourceApi).toHaveBeenCalled()
  })

  it('recovers nothing when the lookup comes back empty', async () => {
    searchSourceApi.mockResolvedValue({})
    const w = await mountAsync(SourcePicker, { modelValue: 99 })
    expect(st(w).state.archivedOptions).toEqual([])
  })
})

describe('FlotoTaskTypePicker — options', () => {
  it('offers every task type by default', async () => {
    expect(st(await mountAsync(TaskTypePicker)).options).toHaveLength(2)
  })

  it('drops the excluded types, matching case-insensitively', async () => {
    const w = await mountAsync(TaskTypePicker, { excludedTypes: ['review'] })
    expect(st(w).options.map((o) => o.systemName)).toEqual(['Implementation'])
  })

  it('drops several excluded types', async () => {
    const w = await mountAsync(TaskTypePicker, { excludedTypes: ['review', 'implementation'] })
    expect(st(w).options).toEqual([])
  })

  it('tolerates a type with no system name', async () => {
    task.opts.value = [{ id: 3, key: 3 }]
    const w = await mountAsync(TaskTypePicker, { excludedTypes: ['review'] })
    expect(st(w).options).toHaveLength(1)
  })

  it('tolerates an unresolved option list', async () => {
    task.opts.value = null
    expect(st(await mountAsync(TaskTypePicker)).options).toEqual([])
  })
})

describe('FlotoTaskTypePicker — warming the store', () => {
  // Task types are warmed only by the task/project/ticket bootstraps, so a
  // persisted id shown elsewhere would render blank without this self-heal.
  it('warms the store when it is cold', async () => {
    task.opts.value = []
    await mountAsync(TaskTypePicker)
    expect(initTaskType).toHaveBeenCalled()
  })

  it('does not warm a store that already has types', async () => {
    await mountAsync(TaskTypePicker)
    expect(initTaskType).not.toHaveBeenCalled()
  })
})

describe('FlotoTaskTypePicker — mandatory default', () => {
  it('selects Implementation by default when one is required', async () => {
    const w = await mountAsync(TaskTypePicker, { mandatory: true })
    expect(w.emitted('update:model-value')[0]).toEqual([1])
    expect(w.emitted('set-default-value')[0]).toEqual([1])
  })

  it('honours a caller-named default type', async () => {
    const w = await mountAsync(
      TaskTypePicker,
      { mandatory: true },
      { 'defalut-task-type-system-name': 'Review' }
    )
    expect(w.emitted('update:model-value')[0]).toEqual([2])
  })

  it('leaves an existing value alone', async () => {
    const w = await mountAsync(TaskTypePicker, { mandatory: true, modelValue: 2 })
    expect(w.emitted('update:model-value')).toBeUndefined()
  })

  it('selects nothing when not mandatory', async () => {
    const w = await mountAsync(TaskTypePicker)
    expect(w.emitted('update:model-value')).toBeUndefined()
  })

  it('selects nothing in multi-select mode', async () => {
    const w = await mountAsync(TaskTypePicker, { mandatory: true, multiple: true })
    expect(w.emitted('update:model-value')).toBeUndefined()
  })

  it('selects nothing when the named default is not on offer', async () => {
    const w = await mountAsync(
      TaskTypePicker,
      { mandatory: true },
      { 'defalut-task-type-system-name': 'Nonexistent' }
    )
    expect(w.emitted('update:model-value')).toBeUndefined()
  })

  it('selects nothing when the default has been excluded', async () => {
    const w = await mountAsync(TaskTypePicker, {
      mandatory: true,
      excludedTypes: ['implementation'],
    })
    expect(w.emitted('update:model-value')).toBeUndefined()
  })
})

describe('FlotoTaskTypePicker — selection', () => {
  it('relays a chosen type', async () => {
    const w = await mountAsync(TaskTypePicker)
    st(w).handleUpdate(2)
    expect(w.emitted('update:model-value')[0]).toEqual([2])
  })

  it('relays a change event the same way', async () => {
    const w = await mountAsync(TaskTypePicker)
    st(w).handleChange(2)
    expect(w.emitted('update:model-value')[0]).toEqual([2])
  })
})
