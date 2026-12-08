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

const mountWith = (moduleName, action) =>
  shallowMountWithPlugins(UpdateActionInput, {
    props: {
      modelValue: { action, value: '' },
      actionOptions: [{ value: action, label: 'A', type: 'set', inputType: 'dropdown' }],
      moduleName,
    },
    global: {
      provide: {
        canvasContext: {
          selectedNode: { isConfigured: false, attributes: { nodeActionPropKey: 'update_entry' } },
          allNodes: [],
          ensurePickerData: vi.fn(),
        },
        workflowContext: { workflow: { moduleName }, subModuleName: '' },
      },
    },
  })

describe('update-action-input.vue — multiple for user "groups"', () => {
  beforeEach(() => vi.clearAllMocks())

  it.each(['user', 'technician', 'requester'])('groups is multi-select for %s', (moduleName) => {
    expect(mountWith(moduleName, 'groups').vm.$.setupState.multiple).toBe(true)
  })

  it('groups is not forced multi-select for other modules', () => {
    expect(mountWith('request', 'groups').vm.$.setupState.multiple).toBeFalsy()
  })
})
