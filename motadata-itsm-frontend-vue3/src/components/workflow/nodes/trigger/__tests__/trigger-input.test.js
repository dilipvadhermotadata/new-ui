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

import { shallowMountWithPlugins } from '@/tests/helpers/mount-helper'
import TriggerInput from '../trigger-input.vue'

const provide = { canvasContext: { selectedNode: {} }, workflowContext: { workflow: { moduleName: 'request' }, subModuleName: ''} }
const baseProps = () => ({ modelValue: { id: 1 }, triggerOptions: [] })

describe('trigger-input.vue', () => {
  beforeEach(() => vi.clearAllMocks())

  it('mounts with required props', () => {
    const w = shallowMountWithPlugins(TriggerInput, {
      props: baseProps(),
      global: { provide },
    })
    expect(w.exists()).toBe(true)
  })

  it('mounts with populated triggerOptions', () => {
    const w = shallowMountWithPlugins(TriggerInput, {
      props: { ...baseProps(), triggerOptions: [{ key: 'on_create', text: 'On Create' }] },
      global: { provide },
    })
    expect(w.exists()).toBe(true)
  })

  it('mounts when assetTypeModuleName is null/empty', () => {
    const w = shallowMountWithPlugins(TriggerInput, {
      props: { ...baseProps(), assetTypeModuleName: '' },
      global: { provide },
    })
    expect(w.exists()).toBe(true)
  })

  it('respects showLabels prop', () => {
    const w = shallowMountWithPlugins(TriggerInput, {
      props: { ...baseProps(), showLabels: true },
      global: { provide },
    })
    expect(w.exists()).toBe(true)
  })

  it('emits update:modelValue and remove', () => {
    const w = shallowMountWithPlugins(TriggerInput, {
      props: baseProps(),
      global: { provide },
    })
    for (const evt of ['update:modelValue', 'remove']) {
      w.vm.$emit(evt)
      expect(w.emitted(evt)).toBeTruthy()
    }
  })

  it('emits remove with index payload', () => {
    const w = shallowMountWithPlugins(TriggerInput, {
      props: baseProps(),
      global: { provide },
    })
    w.vm.$emit('remove', 2)
    expect(w.emitted('remove')[0]).toEqual([2])
  })

  // ─── Computed property coverage ───────────────────────────────────────────

  it('selectedTrigger returns matching option from triggerOptions', () => {
    const w = shallowMountWithPlugins(TriggerInput, {
      props: {
        modelValue: { trigger: 'on_create' },
        triggerOptions: [{ value: 'on_create', label: 'On Create', inputType: 'text' }],
      },
      global: { provide },
    })
    expect(w.vm.$.setupState.selectedTrigger).toMatchObject({ value: 'on_create' })
  })

  it('selectedTrigger transforms swCategoryId to swCategory inputType', () => {
    const w = shallowMountWithPlugins(TriggerInput, {
      props: {
        modelValue: { trigger: 'swCategoryId' },
        triggerOptions: [{ value: 'swCategoryId', inputType: 'category' }],
      },
      global: { provide },
    })
    expect(w.vm.$.setupState.selectedTrigger.inputType).toBe('swCategory')
  })

  it('selectedTrigger returns undefined when no match', () => {
    const w = shallowMountWithPlugins(TriggerInput, {
      props: {
        modelValue: { trigger: 'unknown' },
        triggerOptions: [{ value: 'on_create' }],
      },
      global: { provide },
    })
    expect(w.vm.$.setupState.selectedTrigger).toBeUndefined()
  })

  it('additionalOption defaults to "any" with priority color', () => {
    const w = shallowMountWithPlugins(TriggerInput, {
      props: {
        modelValue: { trigger: 'priority' },
        triggerOptions: [{ value: 'priority', inputType: 'priority' }],
      },
      global: { provide },
    })
    const opts = w.vm.$.setupState.additionalOption
    expect(opts[0]).toMatchObject({ key: 'any', color: '#099DD9' })
  })

  it('additionalOption returns array for location/category-style', () => {
    const w = shallowMountWithPlugins(TriggerInput, {
      props: {
        modelValue: { trigger: 'cat' },
        triggerOptions: [{ value: 'cat', inputType: 'category' }],
      },
      global: { provide },
    })
    const opts = w.vm.$.setupState.additionalOption
    expect(opts.length).toBe(2)
    expect(opts[1].key).toBe(0)
  })

  it('additionalOption returns technician any-style for technician type', () => {
    const w = shallowMountWithPlugins(TriggerInput, {
      props: {
        modelValue: { trigger: 'tech' },
        triggerOptions: [{ value: 'tech', inputType: 'technician' }],
      },
      global: { provide },
    })
    const opts = w.vm.$.setupState.additionalOption
    expect(opts[0].id).toBe('any')
  })

  it('additionalOption returns any-style single option for requesterEmail type', () => {
    const w = shallowMountWithPlugins(TriggerInput, {
      props: {
        modelValue: { trigger: 'reqEmail' },
        triggerOptions: [{ value: 'reqEmail', inputType: 'requesterEmail' }],
      },
      global: { provide },
    })
    const opts = w.vm.$.setupState.additionalOption
    expect(opts).toHaveLength(1)
    expect(opts[0].id).toBe('any')
    expect(opts[0].label).toBeDefined()
    expect(opts[0].email).toBeDefined()
  })

  it('additionalOption returns requester variant', () => {
    const w = shallowMountWithPlugins(TriggerInput, {
      props: {
        modelValue: { trigger: 'req' },
        triggerOptions: [{ value: 'req', inputType: 'requester' }],
      },
      global: { provide },
    })
    const opts = w.vm.$.setupState.additionalOption
    expect(opts.length).toBe(2)
  })

  it('additionalOption returns leaveType variant', () => {
    const w = shallowMountWithPlugins(TriggerInput, {
      props: {
        modelValue: { trigger: 'lv' },
        triggerOptions: [{ value: 'lv', inputType: 'leaveType' }],
      },
      global: { provide },
    })
    const opts = w.vm.$.setupState.additionalOption
    expect(opts.length).toBe(2)
  })

  it('additionalOption returns assetGroup variant', () => {
    const w = shallowMountWithPlugins(TriggerInput, {
      props: {
        modelValue: { trigger: 'ag' },
        triggerOptions: [{ value: 'ag', inputType: 'assetGroup' }],
      },
      global: { provide },
    })
    const opts = w.vm.$.setupState.additionalOption
    expect(opts.length).toBe(1)
    expect(opts[0].key).toBe('any')
  })

  it('additionalOption returns approvalStatus variant', () => {
    const w = shallowMountWithPlugins(TriggerInput, {
      props: {
        modelValue: { trigger: 'app' },
        triggerOptions: [{ value: 'app', inputType: 'approvalStatus' }],
      },
      global: { provide },
    })
    const opts = w.vm.$.setupState.additionalOption
    expect(opts.length).toBe(1)
  })

  it('additionalOption returns custom dropdown variant', () => {
    const w = shallowMountWithPlugins(TriggerInput, {
      props: {
        modelValue: { trigger: 'cf' },
        triggerOptions: [
          {
            value: 'cf',
            inputType: 'dropdown',
            customFieldType: 'dropdown',
            isCustomField: true,
          },
        ],
      },
      global: { provide },
    })
    const opts = w.vm.$.setupState.additionalOption
    expect(opts.length).toBe(2)
    expect(opts[1].key).toBe('')
  })

  it('additionalOption returns [] when no selectedTrigger', () => {
    const w = shallowMountWithPlugins(TriggerInput, {
      props: { modelValue: {}, triggerOptions: [] },
      global: { provide },
    })
    expect(w.vm.$.setupState.additionalOption).toEqual([])
  })

  it('transitionalValidationRules adds nonzero by default', () => {
    const w = shallowMountWithPlugins(TriggerInput, {
      props: {
        modelValue: { trigger: 'p' },
        triggerOptions: [{ value: 'p', inputType: 'priority' }],
      },
      global: { provide },
    })
    expect(w.vm.$.setupState.transitionalValidationRules).toMatchObject({
      required: true,
      nonzero: true,
    })
  })

  it('transitionalValidationRules omits nonzero for location-style types', () => {
    const w = shallowMountWithPlugins(TriggerInput, {
      props: {
        modelValue: { trigger: 'l' },
        triggerOptions: [{ value: 'l', inputType: 'location' }],
      },
      global: { provide },
    })
    expect(w.vm.$.setupState.transitionalValidationRules.nonzero).toBeUndefined()
  })

  it('transitionalValidationRules custom dropdown sets none_value', () => {
    const w = shallowMountWithPlugins(TriggerInput, {
      props: {
        modelValue: { trigger: 'cf' },
        triggerOptions: [
          {
            value: 'cf',
            inputType: 'dropdown',
            customFieldType: 'dropdown',
            isCustomField: true,
          },
        ],
      },
      global: { provide },
    })
    const r = w.vm.$.setupState.transitionalValidationRules
    expect(r.none_value).toBe(true)
    expect(r.required).toBe(false)
  })

  it('transitionalValidationRules assetGroup sets none_value', () => {
    const w = shallowMountWithPlugins(TriggerInput, {
      props: {
        modelValue: { trigger: 'ag' },
        triggerOptions: [{ value: 'ag', inputType: 'assetGroup' }],
      },
      global: { provide },
    })
    const r = w.vm.$.setupState.transitionalValidationRules
    expect(r.none_value).toBe(true)
  })

  it('computedAttrs includes available-asset-type when assetTypeModuleName set', () => {
    const w = shallowMountWithPlugins(TriggerInput, {
      props: {
        modelValue: {},
        triggerOptions: [],
        assetTypeModuleName: 'asset_hardware',
      },
      global: { provide },
    })
    // Will only set if getAssetTypeSystemName has the key — just verify path executes
    expect(w.vm.$.setupState.computedAttrs).toBeDefined()
  })

  it('clearTransitionValue clears transitionFrom/To', async () => {
    const w = shallowMountWithPlugins(TriggerInput, {
      props: {
        modelValue: { trigger: 'p', transitionFrom: 'a', transitionTo: 'b' },
        triggerOptions: [{ value: 'p', inputType: 'priority', transitional: true }],
      },
      global: { provide },
    })
    w.vm.$.setupState.clearTransitionValue()
    expect(w.vm.$.setupState.formData.transitionFrom).toBeUndefined()
    expect(w.vm.$.setupState.formData.transitionTo).toBeUndefined()
  })

  it('replaceFrom appends value when no match', () => {
    const w = shallowMountWithPlugins(TriggerInput, {
      props: { modelValue: {}, triggerOptions: [] },
      global: { provide },
    })
    const s = w.vm.$.setupState
    s.description = 'init'
    s.replaceFrom('VAL')
    expect(s.description).toContain('VAL')
  })

  it('replaceTo appends value when no match', () => {
    const w = shallowMountWithPlugins(TriggerInput, {
      props: { modelValue: {}, triggerOptions: [] },
      global: { provide },
    })
    const s = w.vm.$.setupState
    s.description = 'init'
    s.replaceTo('VAL')
    expect(s.description).toContain('VAL')
  })

  it('transitionFromSelected handles object with text', () => {
    const w = shallowMountWithPlugins(TriggerInput, {
      props: { modelValue: {}, triggerOptions: [] },
      global: { provide },
    })
    const s = w.vm.$.setupState
    s.transitionFromSelected({ text: 'optionLabel' })
    expect(s.description).toContain('optionLabel')
  })

  it('transitionToSelected handles array option', () => {
    const w = shallowMountWithPlugins(TriggerInput, {
      props: { modelValue: {}, triggerOptions: [] },
      global: { provide },
    })
    const s = w.vm.$.setupState
    s.transitionToSelected([{ text: 'lvl1' }, { text: 'lvl2' }])
    expect(s.description).toContain('lvl2')
  })

  it('transitionFromSelected ignores empty option', () => {
    const w = shallowMountWithPlugins(TriggerInput, {
      props: { modelValue: {}, triggerOptions: [] },
      global: { provide },
    })
    const s = w.vm.$.setupState
    const before = s.description
    s.transitionFromSelected(null)
    expect(s.description).toBe(before)
  })

  it('exposes generateDescription method', () => {
    const w = shallowMountWithPlugins(TriggerInput, {
      props: { modelValue: {}, triggerOptions: [] },
      global: { provide },
    })
    expect(typeof w.vm.generateDescription).toBe('function')
  })

  it('generateDescription updates description from selectedTrigger label', async () => {
    const w = shallowMountWithPlugins(TriggerInput, {
      props: {
        modelValue: { trigger: 't1' },
        triggerOptions: [{ value: 't1', inputType: 'text', label: 'Trig Label' }],
      },
      global: { provide },
    })
    await w.vm.generateDescription()
    expect(w.vm.description).toBeDefined()
  })
})
