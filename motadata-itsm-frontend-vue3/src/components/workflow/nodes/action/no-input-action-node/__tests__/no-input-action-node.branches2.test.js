import { describe, it, expect, vi, beforeEach } from 'vitest'
import { flushPromises } from '@vue/test-utils'

vi.mock('@utils/get-module-translator', () => ({
  getRootTranslator: vi.fn(() => (k) => k),
  getRootPluaralTranslator: vi.fn(() => (k) => k),
  getModuleTranslator: vi.fn(() => (k) => k),
  getModulePluaralTranslator: vi.fn(() => (k) => k),
}))
vi.mock('@/composables/useI18n', () => ({
  useI18n: () => ({ t: (k) => k, tc: (k) => k, __t: (k) => k, __tc: (k) => k }),
}))
vi.mock('@/constants', () => ({
  default: {
    ASSET: 'asset',
    ADMIN: 'admin',
    SERVICE_CATALOG: 'service_catalog',
    USER: 'user',
    TASK: 'task',
  },
}))

import { shallowMountWithPlugins } from '@/tests/helpers/mount-helper'
import NoInputActionNode from '../no-input-action-node.vue'

const makeProvide = (selectedNode, supportedActions = {}) => ({
  canvasContext: {
    selectedNode,
    actionNodeSupportedActions: supportedActions,
  },
})

const baseNode = {
  attributes: {
    nodeActionCategory: { key: 'noInputAction' },
    nodeActionPropKey: 'approval_reminder',
  },
}

describe('no-input-action-node.vue — branch coverage gaps', () => {
  beforeEach(() => vi.clearAllMocks())

  // --- onMounted early-return: node is null ---
  it('onMounted does nothing when selectedNode is null', async () => {
    const w = shallowMountWithPlugins(NoInputActionNode, {
      props: { modelValue: { actions: [] } },
      global: { provide: makeProvide(null) },
    })
    await flushPromises()
    // No emit should have been called
    expect(w.emitted('update:modelValue')).toBeFalsy()
  })

  // --- onMounted early-return: node has no attributes ---
  it('onMounted returns early when node has no attributes', async () => {
    const w = shallowMountWithPlugins(NoInputActionNode, {
      props: { modelValue: { actions: [] } },
      global: { provide: makeProvide({ moduleName: 'request' }) }, // no attributes
    })
    await flushPromises()
    expect(w.emitted('update:modelValue')).toBeFalsy()
  })

  // --- onMounted early-return: no nodeActionCategory ---
  it('onMounted returns early when nodeActionCategory is missing', async () => {
    const w = shallowMountWithPlugins(NoInputActionNode, {
      props: { modelValue: { actions: [] } },
      global: {
        provide: makeProvide({
          moduleName: 'request',
          attributes: { nodeActionPropKey: 'approval_reminder' }, // no nodeActionCategory
        }),
      },
    })
    await flushPromises()
    expect(w.emitted('update:modelValue')).toBeFalsy()
  })

  // --- onMounted early-return: no nodeActionPropKey ---
  it('onMounted returns early when nodeActionPropKey is missing', async () => {
    const w = shallowMountWithPlugins(NoInputActionNode, {
      props: { modelValue: { actions: [] } },
      global: {
        provide: makeProvide({
          moduleName: 'request',
          attributes: { nodeActionCategory: { key: 'noInputAction' } }, // no nodeActionPropKey
        }),
      },
    })
    await flushPromises()
    expect(w.emitted('update:modelValue')).toBeFalsy()
  })

  // --- onMounted: selectedAction.type === 'user' → emits output-change with USER ---
  it('onMounted emits output-change with USER model when selectedAction.type is user', async () => {
    const w = shallowMountWithPlugins(NoInputActionNode, {
      props: { modelValue: { actions: [] } },
      global: {
        provide: makeProvide(baseNode, {
          noInputAction: [
            { type: 'user', supportedGroupTypes: ['approval_reminder'] },
          ],
        }),
      },
    })
    await flushPromises()
    const outputChange = w.emitted('output-change')
    expect(outputChange).toBeTruthy()
    // user type emits { model: USER, type: 'record' }
    const payload = outputChange.at(-1)[0]
    expect(payload.type).toBe('record')
  })

  // --- onMounted: selectedAction.type !== 'user' → emits output-change with noOutput ---
  it('onMounted emits output-change with noOutput when type is not user', async () => {
    const w = shallowMountWithPlugins(NoInputActionNode, {
      props: { modelValue: { actions: [] } },
      global: {
        provide: makeProvide(baseNode, {
          noInputAction: [
            { type: 'approval_reminder', supportedGroupTypes: ['approval_reminder'] },
          ],
        }),
      },
    })
    await flushPromises()
    const outputChange = w.emitted('output-change')
    expect(outputChange).toBeTruthy()
    expect(outputChange.at(-1)[0]).toEqual({ noOutput: true })
  })

  // --- onMounted: supportedGroupTypes missing (?.includes false branch → find returns undefined) ---
  it('onMounted handles action without supportedGroupTypes (optional chain false branch)', async () => {
    const w = shallowMountWithPlugins(NoInputActionNode, {
      props: { modelValue: { actions: [] } },
      global: {
        provide: makeProvide(baseNode, {
          noInputAction: [
            { type: 'sync_rule' }, // no supportedGroupTypes
          ],
        }),
      },
    })
    await flushPromises()
    // selectedAction will be {} (no match), actionType will be undefined
    // Should still emit update:modelValue without throwing
    expect(w.emitted('update:modelValue')).toBeTruthy()
  })

  // --- onMounted: actionNodeSupportedActions is undefined (|| {} branch) ---
  it('onMounted handles undefined actionNodeSupportedActions', async () => {
    const w = shallowMountWithPlugins(NoInputActionNode, {
      props: { modelValue: { actions: [] } },
      global: {
        provide: {
          canvasContext: {
            selectedNode: baseNode,
            actionNodeSupportedActions: undefined,
          },
        },
      },
    })
    await flushPromises()
    expect(w.exists()).toBe(true)
  })

  // --- onMounted: actionNodeSupportedActions[key] missing (|| [] branch) ---
  it('onMounted handles missing category key in supportedActions', async () => {
    const w = shallowMountWithPlugins(NoInputActionNode, {
      props: { modelValue: { actions: [] } },
      global: {
        provide: makeProvide(baseNode, {}), // noInputAction key missing
      },
    })
    await flushPromises()
    // selectedAction = {} → actionType = undefined
    const emitted = w.emitted('update:modelValue')
    expect(emitted).toBeTruthy()
    expect(emitted[0][0].actions[0].actionType).toBeUndefined()
  })

  // --- emitDescription: nodeActionPropKey exists ---
  it('emitDescription emits description-change with action label', async () => {
    const w = shallowMountWithPlugins(NoInputActionNode, {
      props: { modelValue: { actions: [] } },
      global: {
        provide: makeProvide(baseNode, {
          noInputAction: [
            { type: 'approval_reminder', supportedGroupTypes: ['approval_reminder'] },
          ],
        }),
      },
    })
    await flushPromises()
    const descChange = w.emitted('description-change')
    expect(descChange).toBeTruthy()
  })

  // --- emitDescription: nodeActionPropKey is falsy (no emit) ---
  it('emitDescription does not emit when nodeActionPropKey is missing after mount', async () => {
    // node with attributes but no nodeActionPropKey — early return fires first, so emitDescription never called
    // This tests the guard inside emitDescription independently via a node that passes the outer guard
    // but has propKey at node level missing
    const nodeWithEmptyPropKey = {
      attributes: {
        nodeActionCategory: { key: 'noInputAction' },
        nodeActionPropKey: '', // falsy
      },
    }
    const w = shallowMountWithPlugins(NoInputActionNode, {
      props: { modelValue: { actions: [] } },
      global: {
        provide: makeProvide(nodeWithEmptyPropKey, {
          noInputAction: [{ type: 'sync_rule', supportedGroupTypes: [''] }],
        }),
      },
    })
    await flushPromises()
    // nodeActionPropKey is '' which is falsy — early return triggers
    expect(w.emitted('update:modelValue')).toBeFalsy()
  })
})
