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
vi.mock('@utils/id', () => ({ generateId: vi.fn(() => 'g-1') }))
vi.mock('@state/keyword/api', () => ({
  getServiceCatalogKeywordsApi: vi.fn(() => Promise.resolve({ keywords: [] })),
}))
vi.mock('@components/task/utils.js', () => ({
  getValidationRulesForEstimatedTime: vi.fn(() => ({ min_value: 0, max_value: 100 })),
}))
vi.mock('@utils/value', () => ({
  convertValueForDescription: vi.fn((t, v) => String(v ?? '')),
}))

import { shallowMountWithPlugins } from '@/tests/helpers/mount-helper'
import UpdateActionInput from '../update-action-input.vue'

// Build a provide whose ensurePickerData spy we can assert against. nodeActionPropKey
// drives whether the second arg becomes constants.TASK ('task') or props.moduleName.
const buildProvide = (nodeActionPropKey = 'update_entry') => {
  const ensurePickerData = vi.fn()
  return {
    ensurePickerData,
    provide: {
      canvasContext: {
        selectedNode: {
          isConfigured: false,
          attributes: {
            nodeActionCategory: { key: 'updateAction' },
            nodeActionPropKey,
          },
        },
        allNodes: [],
        ensurePickerData,
      },
      workflowContext: { workflow: { moduleName: 'request' }, subModuleName: '' },
    },
  }
}

const baseProps = (overrides = {}) => ({
  modelValue: { action: '', value: '', ...overrides.modelValue },
  actionOptions: overrides.actionOptions || [],
  useDescription: true,
  showLabels: true,
  useEmailContent: true,
  useSmsContent: true,
  ...overrides,
})

const actionWithInputType = (inputType) => ({
  modelValue: { action: 'a' },
  actionOptions: [{ value: 'a', label: 'A', type: 'set', inputType }],
})

describe('update-action-input.vue — ensurePickerData picker-data loading', () => {
  beforeEach(() => vi.clearAllMocks())

  it('immediate watch loads picker data with props.moduleName for a non add_task node', () => {
    const { ensurePickerData, provide } = buildProvide('update_entry')
    shallowMountWithPlugins(UpdateActionInput, {
      props: baseProps({ ...actionWithInputType('requester'), moduleName: 'request' }),
      global: { provide },
    })
    expect(ensurePickerData).toHaveBeenCalledWith(['requester'], 'request')
  })

  it('substitutes constants.TASK ("task") for the module when nodeActionPropKey is add_task', () => {
    const { ensurePickerData, provide } = buildProvide('add_task')
    shallowMountWithPlugins(UpdateActionInput, {
      props: baseProps({ ...actionWithInputType('requester'), moduleName: 'request' }),
      global: { provide },
    })
    expect(ensurePickerData).toHaveBeenCalledWith(['requester'], 'task')
  })

  it('passes props.moduleName verbatim for every non-add_task propKey', () => {
    const { ensurePickerData, provide } = buildProvide('update_entry')
    shallowMountWithPlugins(UpdateActionInput, {
      props: baseProps({ ...actionWithInputType('location'), moduleName: 'asset_hardware' }),
      global: { provide },
    })
    expect(ensurePickerData).toHaveBeenCalledWith(['location'], 'asset_hardware')
  })

  it('does not call ensurePickerData when the selected action has no inputType', () => {
    const { ensurePickerData, provide } = buildProvide('update_entry')
    shallowMountWithPlugins(UpdateActionInput, {
      props: baseProps({
        modelValue: { action: 'a' },
        actionOptions: [{ value: 'a', label: 'A', type: 'set' }],
        moduleName: 'request',
      }),
      global: { provide },
    })
    expect(ensurePickerData).not.toHaveBeenCalled()
  })

  it('passes undefined moduleName through unchanged for non-add_task nodes', () => {
    const { ensurePickerData, provide } = buildProvide('update_entry')
    shallowMountWithPlugins(UpdateActionInput, {
      props: baseProps(actionWithInputType('category')),
      global: { provide },
    })
    expect(ensurePickerData).toHaveBeenCalledWith(['category'], undefined)
  })

  it('still substitutes TASK for add_task even when props.moduleName is undefined', () => {
    const { ensurePickerData, provide } = buildProvide('add_task')
    shallowMountWithPlugins(UpdateActionInput, {
      props: baseProps(actionWithInputType('dropdown')),
      global: { provide },
    })
    expect(ensurePickerData).toHaveBeenCalledWith(['dropdown'], 'task')
  })

  it('reloads picker data with the resolved module when inputType changes', async () => {
    const { ensurePickerData, provide } = buildProvide('add_task')
    const w = shallowMountWithPlugins(UpdateActionInput, {
      props: baseProps({
        ...actionWithInputType('requester'),
        actionOptions: [
          { value: 'a', label: 'A', type: 'set', inputType: 'requester' },
          { value: 'b', label: 'B', type: 'set', inputType: 'location' },
        ],
        moduleName: 'request',
      }),
      global: { provide },
    })
    expect(ensurePickerData).toHaveBeenLastCalledWith(['requester'], 'task')

    await w.setProps({ modelValue: { action: 'b', value: '' } })
    expect(ensurePickerData).toHaveBeenLastCalledWith(['location'], 'task')
  })
})
