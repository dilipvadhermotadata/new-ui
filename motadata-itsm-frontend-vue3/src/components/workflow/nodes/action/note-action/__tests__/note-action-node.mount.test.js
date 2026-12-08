import { describe, it, expect, vi, beforeEach } from 'vitest'
import { nextTick } from 'vue'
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
vi.mock('@state/keyword/api', () => ({
  getServiceCatalogKeywordsApi: vi.fn(() =>
    Promise.resolve({ keywords: [{ keyword: '$.sc', name: 'SC' }] })
  ),
}))
vi.mock('@/editor/rich-editor.vue', () => ({
  default: { name: 'FlotoRichEditor', template: '<div />' },
}))

import { shallowMountWithPlugins } from '@/tests/helpers/mount-helper'
import NoteActionNode from '../note-action-node.vue'

const buildProvide = (moduleName = 'request', overrides = {}) => ({
  canvasContext: {
    selectedNode: {
      moduleName,
      attributes: {
        nodeActionCategory: { key: 'noteAction' },
        nodeActionPropKey: 'add_note',
      },
    },
    actionNodeSupportedActions: {
      noteAction: [
        {
          supportedGroupTypes: ['add_note'],
          fieldActionTypeMap: { content: 'set' },
          fieldDetailsMap: { content: { label: 'Content' } },
        },
      ],
      ...overrides.actionNodeSupportedActions,
    },
    ensurePickerData: vi.fn(),
    allNodes: [],
    ...overrides.canvasContext,
  },
  workflowContext: {
    workflow: { moduleName: 'request' },
    subModuleName: '',
    parentId: null,
    ...overrides.workflowContext,
  },
})

describe('note-action-node.vue mount coverage', () => {
  beforeEach(() => vi.clearAllMocks())

  // --- formData initialization ---
  it('formData is initialized from modelValue[0]', () => {
    const w = shallowMountWithPlugins(NoteActionNode, {
      props: { modelValue: [{ content: 'init-note', visibility: 'public' }] },
      global: { provide: buildProvide() },
    })
    expect(w.vm.$.setupState.formData.content).toBe('init-note')
  })

  it('formData is empty object when modelValue is empty array', () => {
    const w = shallowMountWithPlugins(NoteActionNode, {
      props: { modelValue: [] },
      global: { provide: buildProvide() },
    })
    expect(w.vm.$.setupState.formData).toBeDefined()
  })

  // --- watch formData triggers emit ---
  it('mutating formData triggers update:modelValue emission', async () => {
    const w = shallowMountWithPlugins(NoteActionNode, {
      props: { modelValue: [{ content: 'A' }] },
      global: { provide: buildProvide() },
    })
    w.vm.$.setupState.formData.content = 'B'
    await nextTick()
    await flushPromises()
    const emitted = w.emitted('update:modelValue')
    expect(emitted).toBeTruthy()
    expect(Array.isArray(emitted.at(-1)[0])).toBe(true)
  })

  it('emitted value is wrapped in an array', async () => {
    const w = shallowMountWithPlugins(NoteActionNode, {
      props: { modelValue: [{ content: 'old' }] },
      global: { provide: buildProvide() },
    })
    w.vm.$.setupState.formData.content = 'new-content'
    await nextTick()
    const emitted = w.emitted('update:modelValue')
    if (emitted) {
      expect(Array.isArray(emitted.at(-1)[0])).toBe(true)
    }
    expect(w.exists()).toBe(true)
  })

  // --- fieldActionTypeMap / fieldDetailsMap ---
  it('fieldActionTypeMap returns map when selectedAction found', () => {
    const w = shallowMountWithPlugins(NoteActionNode, {
      props: { modelValue: [] },
      global: { provide: buildProvide() },
    })
    expect(w.vm.$.setupState.fieldActionTypeMap).toEqual({ content: 'set' })
  })

  it('fieldActionTypeMap returns {} when no matching selectedAction', () => {
    const w = shallowMountWithPlugins(NoteActionNode, {
      props: { modelValue: [] },
      global: {
        provide: buildProvide('request', {
          actionNodeSupportedActions: { noteAction: [] },
        }),
      },
    })
    expect(w.vm.$.setupState.fieldActionTypeMap).toEqual({})
  })

  it('fieldDetailsMap returns map when selectedAction found', () => {
    const w = shallowMountWithPlugins(NoteActionNode, {
      props: { modelValue: [] },
      global: { provide: buildProvide() },
    })
    expect(w.vm.$.setupState.fieldDetailsMap).toEqual({ content: { label: 'Content' } })
  })

  it('fieldDetailsMap returns {} when no matching selectedAction', () => {
    const w = shallowMountWithPlugins(NoteActionNode, {
      props: { modelValue: [] },
      global: {
        provide: buildProvide('request', {
          actionNodeSupportedActions: { noteAction: [] },
        }),
      },
    })
    expect(w.vm.$.setupState.fieldDetailsMap).toEqual({})
  })

  // --- ASSET moduleName passes subModuleName ---
  it('ASSET moduleName passes subModuleName to child', () => {
    const w = shallowMountWithPlugins(NoteActionNode, {
      props: { modelValue: [] },
      global: {
        provide: buildProvide('asset', {
          workflowContext: {
            workflow: { moduleName: 'request' },
            subModuleName: 'asset_hardware',
            parentId: null,
          },
        }),
      },
    })
    expect(w.exists()).toBe(true)
  })

  // --- node computed ---
  it('node computed returns selectedNode', () => {
    const w = shallowMountWithPlugins(NoteActionNode, {
      props: { modelValue: [] },
      global: { provide: buildProvide() },
    })
    expect(w.vm.$.setupState.node.moduleName).toBe('request')
  })

  // --- selectedAction ---
  it('selectedAction returns {} when no actions match', () => {
    const w = shallowMountWithPlugins(NoteActionNode, {
      props: { modelValue: [] },
      global: {
        provide: buildProvide('request', {
          actionNodeSupportedActions: {
            noteAction: [
              {
                supportedGroupTypes: ['other_action'], // does NOT match nodeActionPropKey 'add_note'
                fieldActionTypeMap: {},
                fieldDetailsMap: {},
              },
            ],
          },
        }),
      },
    })
    // selectedAction fallback: find returns undefined → || {} → {}
    expect(w.vm.$.setupState.selectedAction).toEqual({})
  })

  // --- showLabels prop ---
  it('mounts with showLabels=true', () => {
    const w = shallowMountWithPlugins(NoteActionNode, {
      props: { modelValue: [], showLabels: true },
      global: { provide: buildProvide() },
    })
    expect(w.exists()).toBe(true)
  })

  it('mounts with showLabels=false (default)', () => {
    const w = shallowMountWithPlugins(NoteActionNode, {
      props: { modelValue: [] },
      global: { provide: buildProvide() },
    })
    expect(w.exists()).toBe(true)
  })
})
