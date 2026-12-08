import { describe, it, expect, vi } from 'vitest'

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
import ReferenceFieldSelector from '../reference-field-selector.vue'

// "Manager" is a user field whose referenceTo is also user, so it can be drilled
// into forever: requester > manager > manager > ...
const managerField = {
  columnName: 'Manager',
  dbKey: 'managerId',
  inputType: 'user',
  referenceTo: 'user',
  collectionType: '',
}

// The source node must resolve, or handleSelectAttribute bails at its first guard
// and every assertion below would pass for the wrong reason.
const sourceNode = {
  id: 'src',
  nodeIdentifier: 'src',
  title: 'Trigger',
  type: 'trigger',
  output: { model: 'request' },
}
const currentNode = { id: 'cur', nodeIdentifier: 'cur', title: 'Update', type: 'action' }

const mountSelector = () => {
  const w = shallowMountWithPlugins(ReferenceFieldSelector, {
    props: { modelValue: '' },
    global: {
      provide: {
        canvasContext: {
          selectedNode: currentNode,
          allNodes: [sourceNode, currentNode],
          allConnections: [{ from: 'src', to: 'cur' }],
          dynamicModels: {},
        },
        workflowContext: { workflow: { moduleName: 'request' }, subModuleName: '' },
      },
    },
  })
  w.vm.$.setupState.selectedNodeId = 'src'
  return w
}

const atDepth = (s, depth) => {
  s.referencePath = Array.from({ length: depth }, (_, i) => ({
    model: 'user',
    field: 'managerId',
    dbKey: 'managerId',
    fieldLabel: `Manager ${i + 1}`,
  }))
}

describe('reference-field-selector: relationship drill-down depth', () => {
  it('keeps drilling below the depth limit', () => {
    const s = mountSelector().vm.$.setupState
    atDepth(s, 4)

    s.handleSelectAttribute({ ...managerField })

    // Entered the next level rather than emitting a value.
    expect(s.referencePath.length).toBe(5)
  })

  // At the limit the old code fell through and emitted a reference to the RECORD,
  // which resolves to nothing at execution time.
  it('does not emit a reference when a drill-in field is picked at the limit', () => {
    const w = mountSelector()
    const s = w.vm.$.setupState
    atDepth(s, 5)

    s.handleSelectAttribute({ ...managerField })

    expect(w.emitted('update:modelValue')).toBeUndefined()
    expect(w.emitted('change')).toBeUndefined()
    expect(s.referencePath.length).toBe(5)
  })

  it('still allows selecting a plain value field at the limit', () => {
    const w = mountSelector()
    const s = w.vm.$.setupState
    atDepth(s, 5)

    // A leaf (no referenceTo) is a real value and must stay selectable at any depth.
    s.handleSelectAttribute({ columnName: 'Name', dbKey: 'name', inputType: 'text' })

    expect(w.emitted('update:modelValue')).toBeTruthy()
  })
})
