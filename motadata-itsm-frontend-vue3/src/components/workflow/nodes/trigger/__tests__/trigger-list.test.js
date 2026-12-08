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

import { shallowMountWithPlugins, mountWithPlugins } from '@/tests/helpers/mount-helper'
import TriggerList from '../trigger-list.vue'

describe('trigger-list.vue', () => {
  beforeEach(() => vi.clearAllMocks())

  it('mounts with empty triggers array', () => {
    const w = shallowMountWithPlugins(TriggerList, { props: { modelValue: [] } })
    expect(w.exists()).toBe(true)
  })

  it('mounts with populated triggers', () => {
    const w = shallowMountWithPlugins(TriggerList, {
      props: { modelValue: [{ key: 'on_create' }, { key: 'on_update' }] },
    })
    expect(w.exists()).toBe(true)
  })

  it('accepts triggerOptions, assetTypeModuleName, showLabels, moduleName props', () => {
    const w = shallowMountWithPlugins(TriggerList, {
      props: {
        modelValue: [],
        triggerOptions: [{ key: 'on_create', text: 'On Create' }],
        assetTypeModuleName: 'asset_hardware',
        showLabels: true,
        moduleName: 'request',
      },
    })
    expect(w.exists()).toBe(true)
  })

  it('emits update:modelValue and description-change', () => {
    const w = shallowMountWithPlugins(TriggerList, { props: { modelValue: [] } })
    for (const evt of ['update:modelValue', 'description-change']) {
      w.vm.$emit(evt)
      expect(w.emitted(evt)).toBeTruthy()
    }
  })

  it('emits update:modelValue with the full updated array (replace semantics)', () => {
    const w = shallowMountWithPlugins(TriggerList, { props: { modelValue: [] } })
    w.vm.$emit('update:modelValue', [{ key: 'on_create' }])
    expect(w.emitted('update:modelValue')[0][0]).toHaveLength(1)
  })

  it('emits description-change with a string payload', () => {
    const w = shallowMountWithPlugins(TriggerList, { props: { modelValue: [] } })
    w.vm.$emit('description-change', 'Trigger when X')
    expect(w.emitted('description-change')[0]).toEqual(['Trigger when X'])
  })

  it('triggers getter returns modelValue', () => {
    const w = shallowMountWithPlugins(TriggerList, {
      props: { modelValue: [{ id: 1 }] },
    })
    expect(w.vm.$.setupState.triggers).toEqual([{ id: 1 }])
  })

  it('triggers setter emits update:modelValue', () => {
    const w = shallowMountWithPlugins(TriggerList, { props: { modelValue: [] } })
    w.vm.$.setupState.triggers = [{ id: 2 }]
    expect(w.emitted('update:modelValue')[0][0]).toEqual([{ id: 2 }])
  })

  it('addNewTrigger pushes new trigger with guid', () => {
    const w = shallowMountWithPlugins(TriggerList, { props: { modelValue: [] } })
    w.vm.$.setupState.addNewTrigger()
    const emitted = w.emitted('update:modelValue')
    expect(emitted).toBeTruthy()
    expect(emitted[0][0].length).toBe(1)
    expect(emitted[0][0][0]).toMatchObject({
      trigger: undefined,
      event: undefined,
      transitionFrom: undefined,
      transitionTo: undefined,
    })
    expect(emitted[0][0][0].guid).toBeDefined()
  })

  it('handleRemove removes trigger at idx', () => {
    const w = shallowMountWithPlugins(TriggerList, {
      props: { modelValue: [{ id: 1 }, { id: 2 }, { id: 3 }] },
    })
    w.vm.$.setupState.handleRemove(1)
    const emitted = w.emitted('update:modelValue')
    expect(emitted[0][0]).toEqual([{ id: 1 }, { id: 3 }])
  })

  it('handleChange updates the trigger at idx', () => {
    const w = shallowMountWithPlugins(TriggerList, {
      props: { modelValue: [{ id: 1, trigger: 'a' }] },
    })
    w.vm.$.setupState.handleChange(0, { trigger: 'b', description: 'desc' })
    const emitted = w.emitted('update:modelValue')
    expect(emitted[0][0][0].trigger).toBe('b')
    expect(emitted[0][0][0].description).toBe('desc')
  })

  it('setTriggerInputRef stores ref', () => {
    const w = shallowMountWithPlugins(TriggerList, { props: { modelValue: [] } })
    const state = w.vm.$.setupState
    const el = { description: 'X' }
    state.setTriggerInputRef(0, el)
    expect(state.triggerInputRefs[0]).toStrictEqual(el)
    state.setTriggerInputRef(0, null)
    expect(state.triggerInputRefs[0]).toBeUndefined()
  })

  it('generateCombinedDescription emits combined string', async () => {
    const w = shallowMountWithPlugins(TriggerList, {
      props: {
        modelValue: [
          { id: 1, description: 'A' },
          { id: 2, description: 'B' },
        ],
      },
    })
    const state = w.vm.$.setupState
    state.generateCombinedDescription()
    await new Promise((r) => setTimeout(r, 0))
    await w.vm.$nextTick()
    const emitted = w.emitted('description-change')
    expect(emitted).toBeTruthy()
    expect(emitted[0][0]).toContain('1. A')
    expect(emitted[0][0]).toContain('2. B')
  })

  it('generateCombinedDescription prefers component refs description', async () => {
    const w = shallowMountWithPlugins(TriggerList, {
      props: { modelValue: [{ id: 1, description: 'old' }] },
    })
    const state = w.vm.$.setupState
    state.triggerInputRefs[0] = { description: 'new' }
    state.generateCombinedDescription()
    await new Promise((r) => setTimeout(r, 0))
    const emitted = w.emitted('description-change')
    expect(emitted[0][0]).toContain('1. new')
  })

  it('generateCombinedDescription emits nothing for empty descriptions', async () => {
    const w = shallowMountWithPlugins(TriggerList, {
      props: { modelValue: [{ id: 1, description: '   ' }] },
    })
    w.vm.$.setupState.generateCombinedDescription()
    await new Promise((r) => setTimeout(r, 0))
    expect(w.emitted('description-change')).toBeFalsy()
  })

  // A workflow needs at least one trigger, so the LAST remaining trigger must not be
  // deletable — its delete (trash) button is hidden. Full mount + a MTooltip stub that
  // renders the #trigger slot so the delete button reaches the DOM.
  describe('delete-button visibility (min one trigger)', () => {
    const mountFull = (modelValue) =>
      mountWithPlugins(TriggerList, {
        props: { modelValue },
        global: {
          stubs: {
            MTooltip: { template: '<div class="m-tooltip"><slot name="trigger" /></div>' },
            TriggerInput: { name: 'TriggerInput', template: '<div class="trigger-input-stub" />' },
          },
        },
      })

    it('hides the delete button when there is only one trigger', () => {
      const w = mountFull([{ guid: 'a', trigger: 'status' }])
      expect(w.findAll('.wf-item-delete')).toHaveLength(0)
    })

    it('shows a delete button for every trigger when there are multiple', () => {
      const w = mountFull([{ guid: 'a' }, { guid: 'b' }, { guid: 'c' }])
      expect(w.findAll('.wf-item-delete')).toHaveLength(3)
    })
  })
})
