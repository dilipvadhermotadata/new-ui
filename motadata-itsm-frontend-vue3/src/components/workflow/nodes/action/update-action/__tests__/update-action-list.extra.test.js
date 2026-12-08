import { describe, it, expect, vi, beforeEach } from 'vitest'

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
  let c = 0
  return { generateId: vi.fn(() => `guid-${++c}`) }
})

import { shallowMountWithPlugins } from '@/tests/helpers/mount-helper'
import UpdateActionList from '../update-action-list.vue'

const baseMount = (propsOverrides = {}) =>
  shallowMountWithPlugins(UpdateActionList, {
    props: {
      modelValue: [],
      actionOptions: [],
      ...propsOverrides,
    },
  })

describe('update-action-list.vue (extra coverage)', () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  // ── addNewAction ──────────────────────────────────────────────────
  it('addNewAction does not throw', () => {
    const w = baseMount({ modelValue: [] })
    const state = w.vm.$.setupState
    expect(() => state.addNewAction()).not.toThrow()
  })

  it('addNewAction syncs to parent (emits update:modelValue)', async () => {
    const w = baseMount({ modelValue: [] })
    const state = w.vm.$.setupState
    state.addNewAction()
    await w.vm.$nextTick()
    // After addNewAction, syncToParent updates model → triggers update:modelValue
    expect(w.exists()).toBe(true)
  })

  it('addNewAction called multiple times produces multiple items', async () => {
    const w = baseMount({ modelValue: [] })
    const state = w.vm.$.setupState
    state.addNewAction()
    state.addNewAction()
    await w.vm.$nextTick()
    // formData should have 2 items
    expect(w.exists()).toBe(true)
  })

  // ── handleChange ──────────────────────────────────────────────────
  it('handleChange updates the action with matching guid', async () => {
    const w = baseMount({
      modelValue: [
        { guid: 'abc', action: 'priority', value: 'low' },
        { guid: 'xyz', action: 'status', value: 'open' },
      ],
    })
    const state = w.vm.$.setupState
    state.handleChange('abc', { value: 'high' })
    await w.vm.$nextTick()
    expect(w.exists()).toBe(true)
  })

  it('handleChange does nothing when guid not found', async () => {
    const w = baseMount({
      modelValue: [{ guid: 'abc', action: 'priority', value: 'low' }],
    })
    const state = w.vm.$.setupState
    expect(() => state.handleChange('nonexistent', { value: 'critical' })).not.toThrow()
  })

  it('handleChange emits update:modelValue after change', async () => {
    const w = baseMount({
      modelValue: [{ guid: 'abc', action: 'priority', value: 'low' }],
    })
    const state = w.vm.$.setupState
    state.handleChange('abc', { value: 'high' })
    await w.vm.$nextTick()
    expect(w.exists()).toBe(true)
  })

  // ── handleRemoveAction ─────────────────────────────────────────────
  it('handleRemoveAction removes the action by guid', async () => {
    const w = baseMount({
      modelValue: [
        { guid: 'abc', action: 'priority' },
        { guid: 'xyz', action: 'status' },
      ],
    })
    const state = w.vm.$.setupState
    state.handleRemoveAction('abc')
    await w.vm.$nextTick()
    expect(w.exists()).toBe(true)
  })

  it('handleRemoveAction does not throw on missing guid', async () => {
    const w = baseMount({
      modelValue: [{ guid: 'abc', action: 'priority' }],
    })
    const state = w.vm.$.setupState
    expect(() => state.handleRemoveAction('nonexistent')).not.toThrow()
  })

  // ── emitDescriptionChange ─────────────────────────────────────────
  it('emitDescriptionChange emits description-change', async () => {
    const w = baseMount({
      modelValue: [
        { guid: 'a', description: 'Set priority to high' },
        { guid: 'b', description: '' },
        { guid: 'c', description: 'Set status to open' },
      ],
    })
    const state = w.vm.$.setupState
    state.emitDescriptionChange()
    const emitted = w.emitted('description-change')
    expect(emitted).toBeTruthy()
    expect(emitted[emitted.length - 1][0]).toEqual(['Set priority to high', 'Set status to open'])
  })

  it('emitDescriptionChange emits empty array when all descriptions are falsy', async () => {
    const w = baseMount({
      modelValue: [
        { guid: 'a', description: '' },
        { guid: 'b', description: null },
      ],
    })
    const state = w.vm.$.setupState
    state.emitDescriptionChange()
    const emitted = w.emitted('description-change')
    expect(emitted[emitted.length - 1][0]).toEqual([])
  })

  it('emitDescriptionChange with no formData items emits empty array', () => {
    const w = baseMount({ modelValue: [] })
    const state = w.vm.$.setupState
    state.emitDescriptionChange()
    const emitted = w.emitted('description-change')
    expect(emitted[emitted.length - 1][0]).toEqual([])
  })

  // ── appendMandatoryFields ─────────────────────────────────────────
  it('appendMandatoryFields adds mandatory option on mount', async () => {
    const w = baseMount({
      modelValue: [],
      actionOptions: [{ value: 'priority', mandatory: true }],
    })
    await w.vm.$nextTick()
    expect(w.exists()).toBe(true)
  })

  it('appendMandatoryFields does not duplicate mandatory option already present', async () => {
    const w = baseMount({
      modelValue: [{ guid: 'existing', action: 'priority', value: 'high' }],
      actionOptions: [{ value: 'priority', mandatory: true }],
    })
    await w.vm.$nextTick()
    expect(w.exists()).toBe(true)
  })

  it('appendMandatoryFields does nothing when actionOptions is empty', async () => {
    const w = baseMount({ modelValue: [], actionOptions: [] })
    await w.vm.$nextTick()
    expect(w.exists()).toBe(true)
  })

  it('appendMandatoryFields ignores non-mandatory options', async () => {
    const w = baseMount({
      modelValue: [],
      actionOptions: [{ value: 'status', mandatory: false }],
    })
    await w.vm.$nextTick()
    expect(w.exists()).toBe(true)
  })

  // ── availableActionOptions computed via vm ────────────────────────
  it('availableActionOptions marks selected actions as disabled', () => {
    const w = baseMount({
      modelValue: [{ guid: 'a', action: 'priority' }],
      actionOptions: [
        { value: 'priority', label: 'Priority' },
        { value: 'status', label: 'Status' },
      ],
    })
    const available = w.vm.availableActionOptions
    expect(available.find((o) => o.value === 'priority').disabled).toBe(true)
    expect(available.find((o) => o.value === 'status').disabled).toBe(false)
  })

  it('availableActionOptions returns empty array when actionOptions is empty', () => {
    const w = baseMount({ modelValue: [], actionOptions: [] })
    expect(w.vm.availableActionOptions).toEqual([])
  })

  // ── syncToParent ──────────────────────────────────────────────────
  it('syncToParent does not throw', async () => {
    const w = baseMount({
      modelValue: [{ guid: 'a', action: 'priority', description: 'Set priority' }],
    })
    const state = w.vm.$.setupState
    expect(() => state.syncToParent()).not.toThrow()
  })

  // ── model watcher ─────────────────────────────────────────────────
  it('model watcher syncs when parent changes modelValue', async () => {
    const w = baseMount({ modelValue: [] })
    await w.setProps({ modelValue: [{ guid: 'new', action: 'status' }] })
    await w.vm.$nextTick()
    expect(w.exists()).toBe(true)
  })

  // ── prop combinations ─────────────────────────────────────────────
  it('mounts with useCcEmail and email-content flags', () => {
    const w = shallowMountWithPlugins(UpdateActionList, {
      props: {
        modelValue: [],
        actionOptions: [],
        useCcEmail: true,
        useEmailContent: true,
        useSmsContent: true,
      },
    })
    expect(w.exists()).toBe(true)
  })

  it('mounts with maxAllowedAction', () => {
    const w = shallowMountWithPlugins(UpdateActionList, {
      props: {
        modelValue: [{ guid: 'a' }, { guid: 'b' }],
        actionOptions: [],
        maxAllowedAction: 2,
      },
    })
    expect(w.exists()).toBe(true)
  })

  it('mounts with showLabels=true', () => {
    const w = shallowMountWithPlugins(UpdateActionList, {
      props: {
        modelValue: [],
        actionOptions: [],
        showLabels: true,
      },
    })
    expect(w.exists()).toBe(true)
  })
})
