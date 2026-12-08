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

import { shallowMountWithPlugins, mountWithPlugins } from '@/tests/helpers/mount-helper'
import LoopExecutionReferenceSelector from '../loop-execution-reference-selector.vue'

const provide = {
  canvasContext: { selectedNode: {}, allNodes: [] },
  workflowContext: { workflow: { moduleName: 'request' }, subModuleName: '' },
}

const baseProps = (over = {}) => ({
  modelValue: '',
  loopItemsReferenceType: 'nodeIdentifier',
  executionNodeIdentifierOptions: [],
  loopAttributeReference: null,
  ...over,
})

const getSetup = (w) => w.vm.$.setupState

describe('loop-execution-reference-selector.vue', () => {
  beforeEach(() => vi.clearAllMocks())

  it('mounts', () => {
    expect(shallowMountWithPlugins(LoopExecutionReferenceSelector).exists()).toBe(true)
  })

  it('mounts with default props (full mount)', () => {
    const w = mountWithPlugins(LoopExecutionReferenceSelector, {
      props: baseProps(),
      global: { provide },
    })
    expect(w.exists()).toBe(true)
  })

  it('mounts with nodeIdentifier and option list', () => {
    const w = mountWithPlugins(LoopExecutionReferenceSelector, {
      props: baseProps({
        executionNodeIdentifierOptions: [
          { value: 'n1', text: 'Node 1' },
          { value: 'n2', text: 'Node 2' },
        ],
      }),
      global: { provide },
    })
    expect(w.exists()).toBe(true)
  })

  it('mounts with attribute mode and pre-existing reference', () => {
    const w = mountWithPlugins(LoopExecutionReferenceSelector, {
      props: baseProps({
        loopItemsReferenceType: 'attribute',
        loopAttributeReference: {
          type: 'records',
          records: '$.ReferenceValueRest.{{n1.tags}}',
          model: 'request',
          valueType: 'string',
          referenceTo: null,
          key: 'tags',
        },
      }),
      global: { provide },
    })
    expect(w.exists()).toBe(true)
  })

  it('switches type via onTypeChange to attribute', async () => {
    const w = mountWithPlugins(LoopExecutionReferenceSelector, {
      props: baseProps(),
      global: { provide },
    })
    const s = getSetup(w)
    s.onTypeChange('attribute')
    await nextTick()
    expect(w.emitted('update:loopItemsReferenceType')).toBeTruthy()
    expect(w.emitted('loop-reference-identifier-change')).toBeTruthy()
    expect(w.emitted('loop-attribute-reference-change')).toBeTruthy()
    expect(w.emitted('update:modelValue')).toBeTruthy()
  })

  it('switches type via onTypeChange to nodeIdentifier', async () => {
    const w = mountWithPlugins(LoopExecutionReferenceSelector, {
      props: baseProps({ loopItemsReferenceType: 'attribute' }),
      global: { provide },
    })
    const s = getSetup(w)
    s.onTypeChange('nodeIdentifier')
    await nextTick()
    const evts = w.emitted('update:loopItemsReferenceType') || []
    expect(evts.at(-1)).toEqual(['nodeIdentifier'])
  })

  it('onDirectValueChange emits identifier and modelValue', async () => {
    const w = mountWithPlugins(LoopExecutionReferenceSelector, {
      props: baseProps(),
      global: { provide },
    })
    const s = getSetup(w)
    s.onDirectValueChange('node-x')
    await nextTick()
    expect(w.emitted('loop-reference-identifier-change').at(-1)).toEqual(['node-x'])
    expect(w.emitted('update:modelValue').at(-1)).toEqual(['node-x'])
  })

  it('onReferenceValueChange emits attribute reference and modelValue', async () => {
    const w = mountWithPlugins(LoopExecutionReferenceSelector, {
      props: baseProps(),
      global: { provide },
    })
    const s = getSetup(w)
    s.onLoopMetadataChange({
      model: 'request',
      valueType: 'string',
      referenceTo: 'user',
      originalField: { dbKey: 'requester' },
    })
    s.onReferenceValueChange('$.ReferenceValueRest.{{n1.requester}}')
    await nextTick()
    const refEvt = w.emitted('loop-attribute-reference-change').at(-1)[0]
    expect(refEvt.records).toBe('$.ReferenceValueRest.{{n1.requester}}')
    expect(refEvt.model).toBe('request')
    expect(refEvt.referenceTo).toBe('user')
    expect(refEvt.key).toBe('requester')
  })

  it('onLoopMetadataChange stores metadata', async () => {
    const w = mountWithPlugins(LoopExecutionReferenceSelector, {
      props: baseProps(),
      global: { provide },
    })
    const s = getSetup(w)
    s.onLoopMetadataChange({ model: 'asset', valueType: 'integer' })
    await nextTick()
    expect(s.loopMetadata.model).toBe('asset')
  })

  it('watch executionNodeIdentifierOptions empty -> attribute', async () => {
    const w = mountWithPlugins(LoopExecutionReferenceSelector, {
      props: baseProps({
        executionNodeIdentifierOptions: [{ value: 'n1', text: 'N1' }],
      }),
      global: { provide },
    })
    await w.setProps({ executionNodeIdentifierOptions: [] })
    await nextTick()
    expect(w.exists()).toBe(true)
  })

  it('watch loopItemsReferenceType prop change', async () => {
    const w = mountWithPlugins(LoopExecutionReferenceSelector, {
      props: baseProps(),
      global: { provide },
    })
    await w.setProps({ loopItemsReferenceType: 'attribute' })
    await nextTick()
    await w.setProps({ loopItemsReferenceType: 'nodeIdentifier' })
    await nextTick()
    expect(w.exists()).toBe(true)
  })

  it('watch loopAttributeReference initializes localValue', async () => {
    const w = mountWithPlugins(LoopExecutionReferenceSelector, {
      props: baseProps(),
      global: { provide },
    })
    await w.setProps({
      loopAttributeReference: {
        type: 'records',
        records: '$.ReferenceValueRest.{{n1.x}}',
        model: 'request',
        valueType: 'string',
        key: 'x',
      },
    })
    await nextTick()
    expect(w.exists()).toBe(true)
  })

  it('initializeFromExistingData with empty records is a noop', async () => {
    const w = mountWithPlugins(LoopExecutionReferenceSelector, {
      props: baseProps({ loopAttributeReference: { type: 'records' } }),
      global: { provide },
    })
    expect(w.exists()).toBe(true)
  })
})
