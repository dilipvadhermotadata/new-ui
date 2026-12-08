import { describe, it, expect, vi, beforeEach } from 'vitest'
import { nextTick } from 'vue'

vi.mock('@utils/get-module-translator', () => ({
  getRootTranslator: vi.fn(() => (k) => k),
  getRootPluaralTranslator: vi.fn(() => (k) => k),
  getModuleTranslator: vi.fn(() => (k) => k),
  getModulePluaralTranslator: vi.fn(() => (k) => k),
}))
vi.mock('@/composables/useI18n', () => ({
  useI18n: () => ({ t: (k) => k, tc: (k) => k, __t: (k) => k, __tc: (k) => k }),
}))
vi.mock('@utils/id', () => {
  let counter = 0
  return { generateId: vi.fn(() => `guid-${++counter}`) }
})

import { shallowMountWithPlugins } from '@/tests/helpers/mount-helper'
import UpdateActionList from '../update-action-list.vue'

const baseMount = (propsOverride = {}) =>
  shallowMountWithPlugins(UpdateActionList, {
    props: {
      modelValue: [],
      actionOptions: [],
      ...propsOverride,
    },
  })

describe('update-action-list.vue final coverage', () => {
  beforeEach(() => vi.clearAllMocks())

  // --- addNewAction: three actions ---
  it('addNewAction called three times builds 3 items', async () => {
    const w = baseMount({ modelValue: [] })
    const state = w.vm.$.setupState
    state.addNewAction()
    await nextTick()
    state.addNewAction()
    await nextTick()
    state.addNewAction()
    await nextTick()
    const last = w.emitted('update:modelValue').at(-1)[0]
    expect(last).toHaveLength(3)
  })

  // --- handleRemoveAction: removes the only item ---
  it('handleRemoveAction removes last remaining item', async () => {
    const w = baseMount({ modelValue: [{ guid: 'only', action: 'status' }] })
    w.vm.$.setupState.handleRemoveAction('only')
    await nextTick()
    const last = w.emitted('update:modelValue').at(-1)[0]
    expect(last).toHaveLength(0)
  })

  // --- handleChange: merges change into matching item ---
  it('handleChange merges all fields from change object', async () => {
    const w = baseMount({
      modelValue: [{ guid: 'g1', action: 'priority', value: 'low', extra: 'keep' }],
    })
    w.vm.$.setupState.handleChange('g1', { value: 'high', description: 'Changed priority' })
    await nextTick()
    const item = w.emitted('update:modelValue').at(-1)[0][0]
    expect(item.value).toBe('high')
    expect(item.description).toBe('Changed priority')
    expect(item.extra).toBe('keep')
    expect(item.action).toBe('priority')
  })

  // --- syncToParent: emits description-change with mapped descriptions ---
  it('syncToParent with multiple items emits numbered descriptions', async () => {
    const w = baseMount({
      modelValue: [
        { guid: 'g1', description: 'Set priority' },
        { guid: 'g2', description: 'Set status' },
        { guid: 'g3' }, // no description - filtered out
      ],
    })
    w.vm.$.setupState.syncToParent()
    await nextTick()
    const desc = w.emitted('description-change').at(-1)[0]
    expect(desc).toHaveLength(2)
    expect(desc[0]).toBe('Set priority')
    expect(desc[1]).toBe('Set status')
  })

  // --- appendMandatoryFields: multiple mandatory fields ---
  it('appendMandatoryFields adds multiple mandatory fields', async () => {
    const w = baseMount({
      modelValue: [],
      actionOptions: [
        { value: 'priority', label: 'Priority', mandatory: true },
        { value: 'status', label: 'Status', mandatory: true },
        { value: 'assignee', label: 'Assignee', mandatory: false },
      ],
    })
    await nextTick()
    const last = w.emitted('update:modelValue')?.at(-1)?.[0] ?? []
    const mandatoryActions = last.filter((i) => ['priority', 'status'].includes(i.action))
    expect(mandatoryActions).toHaveLength(2)
  })

  // --- model watcher with non-empty → empty ---
  it('model watcher resets formData to empty array', async () => {
    const w = baseMount({
      modelValue: [
        { guid: 'g1', action: 'priority' },
        { guid: 'g2', action: 'status' },
      ],
    })
    await w.setProps({ modelValue: [] })
    await nextTick()
    expect(w.vm.$.setupState.formData).toEqual([])
  })

  // --- availableActionOptions: multiple selected ---
  it('availableActionOptions disables multiple selected actions', () => {
    const w = baseMount({
      modelValue: [
        { guid: 'g1', action: 'priority' },
        { guid: 'g2', action: 'status' },
      ],
      actionOptions: [
        { value: 'priority', label: 'Priority' },
        { value: 'status', label: 'Status' },
        { value: 'assignee', label: 'Assignee' },
      ],
    })
    const opts = w.vm.$.setupState.availableActionOptions
    expect(opts.find((o) => o.value === 'priority').disabled).toBe(true)
    expect(opts.find((o) => o.value === 'status').disabled).toBe(true)
    expect(opts.find((o) => o.value === 'assignee').disabled).toBe(false)
  })

  // --- maxAllowedAction: adds allowed when under limit ---
  it('addNewAction works when under maxAllowedAction', async () => {
    const w = shallowMountWithPlugins(UpdateActionList, {
      props: {
        modelValue: [{ guid: 'g1' }],
        actionOptions: [],
        maxAllowedAction: 3,
      },
    })
    w.vm.$.setupState.addNewAction()
    await nextTick()
    const last = w.emitted('update:modelValue').at(-1)[0]
    expect(last).toHaveLength(2)
  })

  // --- boolean prop combinations ---
  it('mounts with useEmailContent=true and useDescription=true', () => {
    const w = shallowMountWithPlugins(UpdateActionList, {
      props: {
        modelValue: [],
        actionOptions: [],
        useEmailContent: true,
        useDescription: true,
      },
    })
    expect(w.exists()).toBe(true)
  })
})
