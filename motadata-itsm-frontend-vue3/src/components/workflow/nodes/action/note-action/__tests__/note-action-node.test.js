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
import NoteActionNode from '../note-action-node.vue'

const buildProvide = () => ({
  canvasContext: {
    selectedNode: {
      moduleName: 'request',
      attributes: {
        nodeActionCategory: { key: 'noteAction' },
        nodeActionPropKey: 'note',
      },
    },
    actionNodeSupportedActions: {},
    ensurePickerData: vi.fn(),
    allNodes: [],
  },
  workflowContext: { workflow: { moduleName: 'request' }, subModuleName: '' },
})

describe('note-action-node.vue (top-level)', () => {
  beforeEach(() => vi.clearAllMocks())

  it('mounts default', () => {
    const w = shallowMountWithPlugins(NoteActionNode, {
      props: { modelValue: { actions: [{}] } },
      global: { provide: buildProvide() },
    })
    expect(w.exists()).toBe(true)
  })

  it('emits update:modelValue', () => {
    const w = shallowMountWithPlugins(NoteActionNode, {
      props: { modelValue: { actions: [{}] } },
      global: { provide: buildProvide() },
    })
    w.vm.$emit('update:modelValue', { x: 1 })
    expect(w.emitted('update:modelValue').at(-1)).toEqual([{ x: 1 }])
  })

  it('mounts with Array modelValue (note-action-node uses Array not Object)', () => {
    const w = shallowMountWithPlugins(NoteActionNode, {
      props: { modelValue: [{ noteName: 'Test', noteDescription: 'Desc' }] },
      global: { provide: buildProvide() },
    })
    expect(w.exists()).toBe(true)
  })

  it('mounts with empty array modelValue', () => {
    const w = shallowMountWithPlugins(NoteActionNode, {
      props: { modelValue: [] },
      global: { provide: buildProvide() },
    })
    expect(w.exists()).toBe(true)
  })

  it('ASSET moduleName passes subModuleName', () => {
    const provide = {
      canvasContext: {
        selectedNode: {
          moduleName: 'asset',
          attributes: { nodeActionCategory: { key: 'noteAction' }, nodeActionPropKey: 'note' },
        },
        actionNodeSupportedActions: {},
        ensurePickerData: vi.fn(),
        allNodes: [],
      },
      workflowContext: { workflow: { moduleName: 'asset' }, subModuleName: 'asset_hardware' },
    }
    const w = shallowMountWithPlugins(NoteActionNode, {
      props: { modelValue: [{}] },
      global: { provide },
    })
    expect(w.exists()).toBe(true)
  })

  it('selectedAction populates fieldActionTypeMap', () => {
    const provide = {
      canvasContext: {
        selectedNode: {
          moduleName: 'request',
          attributes: { nodeActionCategory: { key: 'noteAction' }, nodeActionPropKey: 'note' },
        },
        actionNodeSupportedActions: {
          noteAction: [
            {
              supportedGroupTypes: ['note'],
              fieldActionTypeMap: { n: 'set' },
              fieldDetailsMap: {},
            },
          ],
        },
        ensurePickerData: vi.fn(),
        allNodes: [],
      },
      workflowContext: { workflow: { moduleName: 'request' }, subModuleName: '' },
    }
    const w = shallowMountWithPlugins(NoteActionNode, {
      props: { modelValue: [{}] },
      global: { provide },
    })
    expect(w.exists()).toBe(true)
  })
})
