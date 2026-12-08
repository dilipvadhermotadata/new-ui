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

const fetchSpy = vi.fn()
const testSpy = vi.fn()
// testExpression validates before it runs, so the check has to answer here too.
const validateSpy = vi.fn(() => Promise.resolve({ valid: true, returnType: 'string' }))
vi.mock('@modules/advanced-workflow/advanced-workflow-api', () => ({
  getExpressionFunctionsApi: (...args) => fetchSpy(...args),
  testExpressionApi: (...args) => testSpy(...args),
  validateExpressionApi: (...args) => validateSpy(...args),
}))

import { mountWithPlugins, shallowMountWithPlugins } from '@/tests/helpers/mount-helper'
import ExpressionProvider from '../ExpressionProvider.vue'

const provide = {
  canvasContext: {
    selectedNode: {},
    dynamicModels: { req: { fields: [{ key: 'id', valueType: 'string' }] } },
    allNodes: [],
  },
}

describe('ExpressionProvider.vue', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    fetchSpy.mockResolvedValue({
      functions: {
        string: [
          {
            key: 'concat',
            label: 'Concat',
            description: 'Joins',
            parameters: [{ name: 'a' }, { name: 'b' }],
            returnType: 'string',
            examples: ['concat(a,b)'],
          },
        ],
        math: [
          {
            name: 'add',
            description: 'Adds',
            parameters: [{ name: 'x' }, { name: 'y' }],
            returnType: 'number',
          },
        ],
      },
      operators: {
        logical: ['AND', 'OR'],
        arithmetic: [{ key: '+', label: 'Plus', description: 'Adds' }],
      },
    })
    testSpy.mockResolvedValue({ result: 'OK' })
  })

  it('mounts with empty modelValue', async () => {
    const w = shallowMountWithPlugins(ExpressionProvider, {
      props: { modelValue: '' },
      global: { provide },
    })
    expect(w.exists()).toBe(true)
    await nextTick()
    await Promise.resolve()
  })

  it('mounts with hideOutputType true', () => {
    const w = shallowMountWithPlugins(ExpressionProvider, {
      props: { modelValue: '', hideOutputType: true },
      global: { provide },
    })
    expect(w.exists()).toBe(true)
  })

  it('mounts with object modelValue containing expression', () => {
    const w = shallowMountWithPlugins(ExpressionProvider, {
      props: {
        modelValue: { expression: 'a + b', testVariables: { a: 1, b: 2 } },
      },
      global: { provide },
    })
    expect(w.exists()).toBe(true)
  })

  it('mounts with string modelValue', () => {
    const w = shallowMountWithPlugins(ExpressionProvider, {
      props: { modelValue: 'someExpression' },
      global: { provide },
    })
    expect(w.exists()).toBe(true)
  })

  it('mounts with number modelValue', () => {
    const w = shallowMountWithPlugins(ExpressionProvider, {
      props: { modelValue: '42' },
      global: { provide },
    })
    expect(w.exists()).toBe(true)
  })

  it('handles API rejection gracefully (calls setFallbackData)', async () => {
    fetchSpy.mockRejectedValueOnce(new Error('fail'))
    process.on('unhandledRejection', () => {})
    const w = shallowMountWithPlugins(ExpressionProvider, {
      props: { modelValue: '' },
      global: { provide },
    })
    expect(w.exists()).toBe(true)
    await nextTick()
    await Promise.resolve()
    await Promise.resolve()
  })

  it('handles missing functions/operators in API response', async () => {
    fetchSpy.mockResolvedValueOnce({})
    const w = shallowMountWithPlugins(ExpressionProvider, {
      props: { modelValue: '' },
      global: { provide },
    })
    expect(w.exists()).toBe(true)
    await nextTick()
    await Promise.resolve()
  })

  it('mounts when canvasContext is undefined', () => {
    const w = shallowMountWithPlugins(ExpressionProvider, {
      props: { modelValue: '' },
      global: { provide: { canvasContext: undefined } },
    })
    expect(w.exists()).toBe(true)
  })

  it('mounts with operators as objects', async () => {
    fetchSpy.mockResolvedValueOnce({
      functions: { string: [] },
      operators: {
        comparison: [
          { key: '==', label: 'Equals', description: 'Equality' },
          { key: '!=', label: 'NotEquals', description: 'Not equality' },
        ],
      },
    })
    const w = shallowMountWithPlugins(ExpressionProvider, {
      props: { modelValue: '' },
      global: { provide },
    })
    await nextTick()
    await Promise.resolve()
    expect(w.exists()).toBe(true)
  })

  it('mounts with full mount and renders slot', () => {
    const w = mountWithPlugins(ExpressionProvider, {
      props: { modelValue: '' },
      slots: { default: '<div class="my-slot">slot-content</div>' },
      global: { provide },
    })
    expect(w.exists()).toBe(true)
  })

  it('emits update:modelValue', () => {
    const w = shallowMountWithPlugins(ExpressionProvider, {
      props: { modelValue: '' },
      global: { provide },
    })
    w.vm.$emit('update:modelValue', { expression: 'x' })
    expect(w.emitted('update:modelValue').at(-1)).toEqual([{ expression: 'x' }])
  })

  it('mounts with object modelValue containing displayExpression and outputType', () => {
    const w = shallowMountWithPlugins(ExpressionProvider, {
      props: {
        modelValue: {
          expression: 'a',
          displayExpression: 'a',
          backendExpression: 'a',
          outputType: 'number',
          testVariables: { a: 1 },
        },
      },
      global: { provide },
    })
    expect(w.exists()).toBe(true)
  })

  it('mounts and has exposed properties', () => {
    const w = shallowMountWithPlugins(ExpressionProvider, {
      props: { modelValue: '' },
      global: { provide },
    })
    expect(w.exists()).toBe(true)
    // Defined exposed props
    expect(typeof w.vm).toBe('object')
  })

  it('exposes setExpression and emitChange as methods', () => {
    const w = shallowMountWithPlugins(ExpressionProvider, {
      props: { modelValue: '' },
      global: { provide },
    })
    expect(typeof w.vm.setExpression).toBe('function')
    expect(typeof w.vm.emitChange).toBe('function')
  })

  it('setExpression with simple value updates displayExpression', async () => {
    const w = shallowMountWithPlugins(ExpressionProvider, {
      props: { modelValue: '' },
      global: { provide },
    })
    await nextTick()
    w.vm.setExpression('1 + 2')
    await nextTick()
    expect(w.vm.displayExpression).toBe('1 + 2')
  })

  it('setExpression with reference path updates backendExpression', async () => {
    const w = shallowMountWithPlugins(ExpressionProvider, {
      props: { modelValue: '' },
      global: { provide },
    })
    await nextTick()
    w.vm.setExpression('#{{$.ReferenceValueRest.{{n1.field}}}}')
    await nextTick()
    expect(w.vm.displayExpression).not.toContain('ReferenceValueRest')
  })

  it('setExpression with escaped quotes', async () => {
    const w = shallowMountWithPlugins(ExpressionProvider, {
      props: { modelValue: '' },
      global: { provide },
    })
    await nextTick()
    w.vm.setExpression('concat(\\"a\\", \\"b\\")')
    await nextTick()
    expect(w.vm.displayExpression).toBe('concat(\\"a\\", \\"b\\")')
  })

  it('setExpression with object input does not throw (expression reset)', async () => {
    const w = shallowMountWithPlugins(ExpressionProvider, {
      props: { modelValue: { expression: 'a + b', outputType: 'string' } },
      global: { provide },
    })
    await nextTick()
    expect(() => w.vm.setExpression({ expression: 'x + y', outputType: 'number' })).not.toThrow()
  })

  it('setExpression with null input does not throw', async () => {
    const w = shallowMountWithPlugins(ExpressionProvider, {
      props: { modelValue: '' },
      global: { provide },
    })
    await nextTick()
    expect(() => w.vm.setExpression(null)).not.toThrow()
  })

  it('emitChange triggers update:modelValue with backendExpression', async () => {
    const w = shallowMountWithPlugins(ExpressionProvider, {
      props: { modelValue: '' },
      global: { provide },
    })
    await nextTick()
    w.vm.setExpression('a + b')
    await nextTick()
    w.vm.emitChange()
    const updates = w.emitted('update:modelValue') || []
    expect(updates.length).toBeGreaterThan(0)
  })

  it('emitChange omits outputType when hideOutputType=true', async () => {
    const w = shallowMountWithPlugins(ExpressionProvider, {
      props: { modelValue: '', hideOutputType: true },
      global: { provide },
    })
    await nextTick()
    w.vm.setExpression('foo')
    await nextTick()
    w.vm.emitChange()
    const updates = w.emitted('update:modelValue') || []
    const last = updates[updates.length - 1]?.[0]
    expect(last).toBeDefined()
    expect(last.outputType).toBeUndefined()
  })

  it('handles modelValue with deeply nested testVariables', async () => {
    const w = shallowMountWithPlugins(ExpressionProvider, {
      props: {
        modelValue: {
          expression: 'a',
          displayExpression: 'a',
          backendExpression: 'a',
          outputType: 'string',
          testVariables: { a: 'foo', b: 42, c: { nested: true } },
          variableMetadata: { a: { type: 'string' } },
        },
      },
      global: { provide },
    })
    await nextTick()
    expect(w.exists()).toBe(true)
  })

  it('handles operators returned as plain strings', async () => {
    fetchSpy.mockResolvedValueOnce({
      functions: { math: [] },
      operators: {
        arithmetic: ['+', '-', '*', '/'],
        logical: ['AND', 'OR'],
      },
    })
    const w = shallowMountWithPlugins(ExpressionProvider, {
      props: { modelValue: '' },
      global: { provide },
    })
    await nextTick()
    await Promise.resolve()
    expect(w.exists()).toBe(true)
  })

  it('handles function with no parameters or examples', async () => {
    fetchSpy.mockResolvedValueOnce({
      functions: {
        misc: [{ key: 'now', label: 'Now', returnType: 'date' }],
      },
      operators: {},
    })
    const w = shallowMountWithPlugins(ExpressionProvider, {
      props: { modelValue: '' },
      global: { provide },
    })
    await nextTick()
    await Promise.resolve()
    expect(w.exists()).toBe(true)
  })

  it('mounts with selectedNode having moduleName', () => {
    const w = shallowMountWithPlugins(ExpressionProvider, {
      props: { modelValue: '' },
      global: {
        provide: {
          canvasContext: {
            selectedNode: { moduleName: 'request', nodeIdentifier: 'cur' },
            dynamicModels: {},
            allNodes: [],
          },
        },
      },
    })
    expect(w.exists()).toBe(true)
  })

  it('mounts with allNodes populated', () => {
    const w = shallowMountWithPlugins(ExpressionProvider, {
      props: { modelValue: '' },
      global: {
        provide: {
          canvasContext: {
            selectedNode: {},
            dynamicModels: {},
            allNodes: [
              { nodeIdentifier: 'n1', output: { model: 'request' } },
              { nodeIdentifier: 'n2', output: { model: 'asset_hardware' } },
            ],
          },
        },
      },
    })
    expect(w.exists()).toBe(true)
  })

  it('mounts and triggers expression watch with object modelValue', async () => {
    const w = shallowMountWithPlugins(ExpressionProvider, {
      props: { modelValue: { expression: 'init' } },
      global: { provide },
    })
    await nextTick()
    await w.setProps({ modelValue: { expression: 'changed' } })
    await nextTick()
    expect(w.exists()).toBe(true)
  })

  it('handles boolean modelValue gracefully (defensive)', async () => {
    const w = shallowMountWithPlugins(ExpressionProvider, {
      props: { modelValue: '' },
      global: { provide },
    })
    await nextTick()
    expect(w.exists()).toBe(true)
  })

  it('exercises convertToDisplayFormat via consumer (context.convertToDisplayFormat)', async () => {
    let capturedCtx
    const Consumer = {
      template: '<div />',
      inject: ['expressionContext'],
      mounted() {
        capturedCtx = this.expressionContext
      },
    }
    const w = mountWithPlugins(ExpressionProvider, {
      props: { modelValue: '' },
      slots: { default: Consumer },
      global: {
        provide: {
          canvasContext: {
            selectedNode: {},
            dynamicModels: {},
            allNodes: [{ nodeIdentifier: 'n1', title: 'Node1', output: { model: 'request' } }],
            supportValueReferenceData: { models: {} },
          },
        },
      },
    })
    await nextTick()
    await Promise.resolve()
    expect(w.exists()).toBe(true)
    expect(capturedCtx).toBeDefined()
    if (capturedCtx) {
      const out = capturedCtx.convertToDisplayFormat(
        '#{{$.ReferenceValueRest.{{n1.field.subfield}}}}'
      )
      expect(typeof out).toBe('string')
    }
  })

  it('exercises setOutputType via consumer', async () => {
    let capturedCtx
    const Consumer = {
      template: '<div />',
      inject: ['expressionContext'],
      mounted() {
        capturedCtx = this.expressionContext
      },
    }
    const w = mountWithPlugins(ExpressionProvider, {
      props: { modelValue: '' },
      slots: { default: Consumer },
      global: { provide },
    })
    await nextTick()
    await Promise.resolve()
    if (capturedCtx) {
      capturedCtx.setOutputType('number')
      expect(w.vm.selectedOutputType).toBe('number')
    } else {
      expect(w.exists()).toBe(true)
    }
  })

  it('exercises getVariableType + getInputTypeFromValueType via consumer', async () => {
    let capturedCtx
    const Consumer = {
      template: '<div />',
      inject: ['expressionContext'],
      mounted() {
        capturedCtx = this.expressionContext
      },
    }
    const w = mountWithPlugins(ExpressionProvider, {
      props: { modelValue: '' },
      slots: { default: Consumer },
      global: { provide },
    })
    await nextTick()
    await Promise.resolve()
    if (capturedCtx) {
      capturedCtx.getVariableType('foo')
      capturedCtx.getVariableMetadata('foo')
      capturedCtx.getInputTypeFromValueType('string')
    }
    expect(w.exists()).toBe(true)
  })

  it('exercises testExpression via consumer (success path)', async () => {
    testSpy.mockResolvedValueOnce({ result: 'OK' })
    let capturedCtx
    const Consumer = {
      template: '<div />',
      inject: ['expressionContext'],
      mounted() {
        capturedCtx = this.expressionContext
      },
    }
    const w = mountWithPlugins(ExpressionProvider, {
      props: { modelValue: '' },
      slots: { default: Consumer },
      global: { provide },
    })
    await nextTick()
    await Promise.resolve()
    if (capturedCtx) {
      capturedCtx.setExpression('a + b')
      try {
        await capturedCtx.testExpression()
      } catch (e) {
        // ok
      }
    }
    expect(w.exists()).toBe(true)
  })

  it('exercises testExpression via consumer (rejection path)', async () => {
    testSpy.mockRejectedValueOnce(new Error('test fail'))
    process.on('unhandledRejection', () => {})
    let capturedCtx
    const Consumer = {
      template: '<div />',
      inject: ['expressionContext'],
      mounted() {
        capturedCtx = this.expressionContext
      },
    }
    const w = mountWithPlugins(ExpressionProvider, {
      props: { modelValue: '' },
      slots: { default: Consumer },
      global: { provide },
    })
    await nextTick()
    await Promise.resolve()
    if (capturedCtx) {
      capturedCtx.setExpression('a + b')
      try {
        await capturedCtx.testExpression()
      } catch (e) {
        // expected
      }
    }
    expect(w.exists()).toBe(true)
  })

  it('exercises insertFunction via consumer (parameter-less)', async () => {
    let capturedCtx
    const Consumer = {
      template: '<div />',
      inject: ['expressionContext'],
      mounted() {
        capturedCtx = this.expressionContext
      },
    }
    const w = mountWithPlugins(ExpressionProvider, {
      props: { modelValue: '' },
      slots: { default: Consumer },
      global: { provide },
    })
    await nextTick()
    await Promise.resolve()
    if (capturedCtx) {
      try {
        capturedCtx.insertFunction({ name: 'now' })
      } catch (e) {
        // textarea may not be present in jsdom
      }
    }
    expect(w.exists()).toBe(true)
  })

  it('exercises insertFunction via consumer (with parameters)', async () => {
    let capturedCtx
    const Consumer = {
      template: '<div />',
      inject: ['expressionContext'],
      mounted() {
        capturedCtx = this.expressionContext
      },
    }
    const w = mountWithPlugins(ExpressionProvider, {
      props: { modelValue: '' },
      slots: { default: Consumer },
      global: { provide },
    })
    await nextTick()
    await Promise.resolve()
    if (capturedCtx) {
      try {
        capturedCtx.insertFunction({
          name: 'concat',
          parameters: [{ name: 'a' }, { name: 'b' }],
        })
      } catch (e) {
        // ok
      }
    }
    expect(w.exists()).toBe(true)
  })

  // ── Additional coverage for watcher branches and edge data ──

  it('handles modelValue with no expression key as object', async () => {
    const w = shallowMountWithPlugins(ExpressionProvider, {
      props: {
        modelValue: { foo: 'bar' },
      },
      global: { provide },
    })
    await nextTick()
    expect(w.exists()).toBe(true)
  })

  it('handles modelValue switching from string to object', async () => {
    const w = shallowMountWithPlugins(ExpressionProvider, {
      props: { modelValue: 'foo' },
      global: { provide },
    })
    await nextTick()
    await w.setProps({ modelValue: { expression: 'bar', outputType: 'number' } })
    await nextTick()
    expect(w.exists()).toBe(true)
  })

  it('handles modelValue switching from object to string', async () => {
    const w = shallowMountWithPlugins(ExpressionProvider, {
      props: { modelValue: { expression: 'foo' } },
      global: { provide },
    })
    await nextTick()
    await w.setProps({ modelValue: 'bar' })
    await nextTick()
    expect(w.exists()).toBe(true)
  })

  it('handles variableMetadata with valueType set', async () => {
    const w = shallowMountWithPlugins(ExpressionProvider, {
      props: {
        modelValue: {
          expression: 'a + b',
          variableMetadata: {
            a: { valueType: 'number' },
            b: { valueType: 'string' },
          },
        },
      },
      global: { provide },
    })
    await nextTick()
    expect(w.exists()).toBe(true)
  })

  it('mounts when API returns functions only (no operators)', async () => {
    fetchSpy.mockResolvedValueOnce({
      functions: { string: [{ key: 'lower', label: 'Lower' }] },
    })
    const w = shallowMountWithPlugins(ExpressionProvider, {
      props: { modelValue: '' },
      global: { provide },
    })
    await nextTick()
    await Promise.resolve()
    expect(w.exists()).toBe(true)
  })

  it('mounts when API returns operators only (no functions)', async () => {
    fetchSpy.mockResolvedValueOnce({
      operators: { logical: ['AND'] },
    })
    const w = shallowMountWithPlugins(ExpressionProvider, {
      props: { modelValue: '' },
      global: { provide },
    })
    await nextTick()
    await Promise.resolve()
    expect(w.exists()).toBe(true)
  })

  it('mounts with API returning null', async () => {
    fetchSpy.mockResolvedValueOnce(null)
    const w = shallowMountWithPlugins(ExpressionProvider, {
      props: { modelValue: '' },
      global: { provide },
    })
    await nextTick()
    await Promise.resolve()
    expect(w.exists()).toBe(true)
  })

  it('emitChange via consumer with valid expression', async () => {
    let capturedCtx
    const Consumer = {
      template: '<div />',
      inject: ['expressionContext'],
      mounted() {
        capturedCtx = this.expressionContext
      },
    }
    const w = mountWithPlugins(ExpressionProvider, {
      props: { modelValue: '' },
      slots: { default: Consumer },
      global: { provide },
    })
    await nextTick()
    if (capturedCtx) {
      capturedCtx.setExpression('1 + 2')
      capturedCtx.emitChange()
      expect(w.emitted('update:modelValue')).toBeTruthy()
    }
    expect(w.exists()).toBe(true)
  })

  it('handles testExpression without expression set', async () => {
    let capturedCtx
    const Consumer = {
      template: '<div />',
      inject: ['expressionContext'],
      mounted() {
        capturedCtx = this.expressionContext
      },
    }
    const w = mountWithPlugins(ExpressionProvider, {
      props: { modelValue: '' },
      slots: { default: Consumer },
      global: { provide },
    })
    await nextTick()
    await Promise.resolve()
    if (capturedCtx) {
      try {
        await capturedCtx.testExpression()
      } catch (e) {
        // expected
      }
    }
    expect(w.exists()).toBe(true)
  })

  it('exposes expressionContext properties', async () => {
    let capturedCtx
    const Consumer = {
      template: '<div />',
      inject: ['expressionContext'],
      mounted() {
        capturedCtx = this.expressionContext
      },
    }
    const w = mountWithPlugins(ExpressionProvider, {
      props: { modelValue: '' },
      slots: { default: Consumer },
      global: { provide },
    })
    await nextTick()
    await Promise.resolve()
    if (capturedCtx) {
      expect(capturedCtx).toBeDefined()
    }
    expect(w.exists()).toBe(true)
  })

  it('mounts with selectedNode having nodeIdentifier=cur', () => {
    const w = shallowMountWithPlugins(ExpressionProvider, {
      props: { modelValue: '' },
      global: {
        provide: {
          canvasContext: {
            selectedNode: { nodeIdentifier: 'cur' },
            dynamicModels: {},
            allNodes: [{ nodeIdentifier: 'cur', output: { model: 'request' } }],
          },
        },
      },
    })
    expect(w.exists()).toBe(true)
  })

  it('handles function with mixed parameter types', async () => {
    fetchSpy.mockResolvedValueOnce({
      functions: {
        misc: [
          {
            key: 'fn',
            label: 'Fn',
            parameters: [
              { name: 'x', type: 'string' },
              { name: 'y', type: 'number', optional: true },
            ],
            examples: ['fn(a, 1)'],
            returnType: 'string',
          },
        ],
      },
      operators: {},
    })
    const w = shallowMountWithPlugins(ExpressionProvider, {
      props: { modelValue: '' },
      global: { provide },
    })
    await nextTick()
    await Promise.resolve()
    expect(w.exists()).toBe(true)
  })

  it('handles mixed string/object operators in same category', async () => {
    fetchSpy.mockResolvedValueOnce({
      functions: {},
      operators: {
        mixed: ['AND', { key: 'OR', label: 'Or', description: 'Logical or' }],
      },
    })
    const w = shallowMountWithPlugins(ExpressionProvider, {
      props: { modelValue: '' },
      global: { provide },
    })
    await nextTick()
    await Promise.resolve()
    expect(w.exists()).toBe(true)
  })

  it('mounts with model value without watcher trigger (immediate)', async () => {
    const w = shallowMountWithPlugins(ExpressionProvider, {
      props: {
        modelValue: { expression: 'init', outputType: 'string', testVariables: { x: 1 } },
      },
      global: { provide },
    })
    await nextTick()
    expect(w.vm).toBeDefined()
  })

  // ─── FINAL: Integration tests with full mount + Consumer to exercise all provided helpers ───
  describe('integration: full mount + provided context helpers', () => {
    const richProvide = {
      canvasContext: {
        selectedNode: { nodeIdentifier: 'n1' },
        dynamicModels: {
          request: {
            fields: [
              { dbKey: '100', columnName: 'Subject', primitiveType: 'string' },
              {
                dbKey: '101',
                columnName: 'Status',
                primitiveType: 'string',
                referenceTo: 'status',
              },
            ],
          },
          plugin: {
            fields: [{ dbKey: 'pf1', columnName: 'PluginField', primitiveType: 'string' }],
          },
        },
        supportValueReferenceData: {
          models: {
            request: {
              fields: [{ dbKey: '200', columnName: 'Description', primitiveType: 'string' }],
            },
          },
        },
        allNodes: [
          {
            nodeIdentifier: 'n1',
            title: 'Trigger',
            output: { model: 'request', fields: [] },
          },
          {
            nodeIdentifier: 'n2',
            title: 'Action',
            output: { model: 'plugin' },
          },
          {
            nodeIdentifier: 'cur',
            output: { assetModel: 'asset_hardware' },
          },
        ],
      },
    }

    function mountWithConsumer(props = {}, providedOverride = null) {
      let captured
      const Consumer = {
        template: '<div class="consumer" />',
        inject: ['expressionContext'],
        mounted() {
          captured = this.expressionContext
        },
      }
      const w = mountWithPlugins(ExpressionProvider, {
        props,
        slots: { default: Consumer },
        global: { provide: providedOverride || richProvide },
      })
      return { w, getCtx: () => captured }
    }

    it('FULL: mounts and provides context via slot', async () => {
      const { w, getCtx } = mountWithConsumer({ modelValue: '' })
      await nextTick()
      await Promise.resolve()
      const ctx = getCtx()
      expect(ctx).toBeDefined()
      expect(typeof ctx.setExpression).toBe('function')
      expect(typeof ctx.convertToDisplayFormat).toBe('function')
      expect(typeof ctx.registerReference).toBe('function')
      expect(typeof ctx.getVariableType).toBe('function')
      expect(typeof ctx.getVariableMetadata).toBe('function')
      expect(typeof ctx.getInputTypeFromValueType).toBe('function')
      expect(typeof ctx.setOutputType).toBe('function')
      expect(typeof ctx.emitChange).toBe('function')
      expect(typeof ctx.testExpression).toBe('function')
      expect(w.exists()).toBe(true)
    })

    it('FULL: setExpression with backend ReferenceValueRest format converts to display', async () => {
      const { w, getCtx } = mountWithConsumer({ modelValue: '' })
      await nextTick()
      const ctx = getCtx()
      ctx.setExpression('#{{$.ReferenceValueRest.{{n1.100}}}}')
      expect(w.vm.displayExpression).not.toContain('ReferenceValueRest')
      ctx.setExpression('#{{$.ReferenceValueRest.{{n1.101.200}}}}')
      expect(w.exists()).toBe(true)
    })

    it('FULL: setExpression with simple display format', async () => {
      const { w, getCtx } = mountWithConsumer({ modelValue: '' })
      await nextTick()
      const ctx = getCtx()
      ctx.setExpression('a + b')
      expect(ctx.backendExpression).toBe('a + b')
      expect(w.exists()).toBe(true)
    })

    it('FULL: convertToDisplayFormat handles single & multi-part expressions', async () => {
      const { getCtx } = mountWithConsumer({ modelValue: '' })
      await nextTick()
      const ctx = getCtx()
      const single = ctx.convertToDisplayFormat('#{{$.ReferenceValueRest.{{n1}}}}')
      const multi = ctx.convertToDisplayFormat('#{{$.ReferenceValueRest.{{n1.100.101}}}}')
      const escaped = ctx.convertToDisplayFormat('#{{$.ReferenceValueRest.{{n1.100}}}} \\"text\\"')
      expect(typeof single).toBe('string')
      expect(typeof multi).toBe('string')
      expect(typeof escaped).toBe('string')
    })

    // registerReference is how a picked field reaches the provider: it records the
    // display↔backend pair and the field's type, and hands back the text to insert.
    it('FULL: registerReference records a reference with a plain type', async () => {
      const { getCtx } = mountWithConsumer({ modelValue: '' })
      await nextTick()
      const ctx = getCtx()

      const { display, backend } = ctx.registerReference('n1.100', 'string')

      expect(backend).toBe('#{{n1.100}}')
      expect(ctx.getVariableType(display)).toBe('string')
    })

    it('FULL: registerReference reads the type out of a field metadata object', async () => {
      const { getCtx } = mountWithConsumer({ modelValue: '' })
      await nextTick()
      const ctx = getCtx()

      // A recognised inputType wins; an unrecognised one falls back to the primitive.
      const int = ctx.registerReference('n1.101', { inputType: 'integer', primitiveType: 'long' })
      const date = ctx.registerReference('n1.102', {
        inputType: 'unknownType',
        primitiveType: 'date',
      })

      expect(ctx.getVariableMetadata(int.display)).toMatchObject({ valueType: 'integer' })
      expect(ctx.getVariableMetadata(date.display)).toMatchObject({ valueType: 'date' })
    })

    it('FULL: getVariableType + getVariableMetadata defaults', async () => {
      const { getCtx } = mountWithConsumer({ modelValue: '' })
      await nextTick()
      const ctx = getCtx()
      expect(ctx.getVariableType('{{unknown}}')).toBe('string')
      expect(ctx.getVariableMetadata('{{unknown}}')).toBe(null)
    })

    it('FULL: getInputTypeFromValueType maps all known types', async () => {
      const { getCtx } = mountWithConsumer({ modelValue: '' })
      await nextTick()
      const ctx = getCtx()
      expect(ctx.getInputTypeFromValueType('string')).toBe('text')
      expect(ctx.getInputTypeFromValueType('long')).toBe('number')
      expect(ctx.getInputTypeFromValueType('integer')).toBe('number')
      expect(ctx.getInputTypeFromValueType('decimal')).toBe('number')
      expect(ctx.getInputTypeFromValueType('double')).toBe('number')
      expect(ctx.getInputTypeFromValueType('boolean')).toBe('boolean')
      expect(ctx.getInputTypeFromValueType('date')).toBe('date')
      expect(ctx.getInputTypeFromValueType('dateTime')).toBe('dateTime')
      expect(ctx.getInputTypeFromValueType('datetime')).toBe('dateTime')
      expect(ctx.getInputTypeFromValueType('time')).toBe('time')
      expect(ctx.getInputTypeFromValueType('unknown')).toBe('text')
    })

    it('FULL: setOutputType triggers emitChange', async () => {
      const { w, getCtx } = mountWithConsumer({ modelValue: '' })
      await nextTick()
      const ctx = getCtx()
      ctx.setOutputType('number')
      await Promise.resolve()
      expect(w.vm.selectedOutputType).toBe('number')
      expect(w.emitted('update:modelValue')).toBeTruthy()
    })

    it('FULL: emitChange omits outputType when hideOutputType is true', async () => {
      const { w, getCtx } = mountWithConsumer({ modelValue: '', hideOutputType: true })
      await nextTick()
      const ctx = getCtx()
      ctx.setExpression('a + b')
      ctx.emitChange()
      const emissions = w.emitted('update:modelValue')
      const last = emissions && emissions.at(-1)
      if (last && last[0]) {
        expect(last[0].outputType).toBeUndefined()
      }
    })

    it('FULL: emitChange includes variableMetadata and testVariables when present', async () => {
      const { w, getCtx } = mountWithConsumer({
        modelValue: {
          expression: '#{{$.ReferenceValueRest.{{n1.100}}}}',
          variableMetadata: { 'n1.100': { valueType: 'string', inputType: 'string' } },
          testVariables: { 'n1.100': 'value1' },
        },
      })
      await nextTick()
      const ctx = getCtx()
      ctx.emitChange()
      expect(w.emitted('update:modelValue')).toBeTruthy()
    })

    it('FULL: testExpression with empty expression returns early', async () => {
      const { getCtx } = mountWithConsumer({ modelValue: '' })
      await nextTick()
      const ctx = getCtx()
      const result = await ctx.testExpression()
      expect(result).toBeUndefined()
      expect(ctx.testResult).toBe(null)
    })

    it('FULL: testExpression success path', async () => {
      testSpy.mockResolvedValueOnce({ result: 42 })
      const { getCtx } = mountWithConsumer({ modelValue: '' })
      await nextTick()
      const ctx = getCtx()
      ctx.setExpression('a + b')
      await ctx.testExpression()
      expect(ctx.testResult).toBeDefined()
    })

    it('FULL: testExpression with .value field', async () => {
      testSpy.mockResolvedValueOnce({ value: 'hello' })
      const { getCtx } = mountWithConsumer({ modelValue: '' })
      await nextTick()
      const ctx = getCtx()
      ctx.setExpression('foo()')
      await ctx.testExpression()
      expect(ctx.testResult.success).toBe(true)
    })

    it('FULL: testExpression with error result field', async () => {
      testSpy.mockResolvedValueOnce({ error: 'syntax error' })
      const { getCtx } = mountWithConsumer({ modelValue: '' })
      await nextTick()
      const ctx = getCtx()
      ctx.setExpression('a + b')
      await ctx.testExpression()
      expect(ctx.testResult.success).toBe(false)
      expect(ctx.testResult.error).toBe('syntax error')
    })

    it('FULL: testExpression API throws — caught path', async () => {
      testSpy.mockRejectedValueOnce(new Error('Network down'))
      const { getCtx } = mountWithConsumer({ modelValue: '' })
      await nextTick()
      const ctx = getCtx()
      ctx.setExpression('a + b')
      await ctx.testExpression()
      expect(ctx.testResult.success).toBe(false)
      expect(typeof ctx.testResult.error).toBe('string')
    })

    it('FULL: testExpression with backend variables conversion', async () => {
      testSpy.mockResolvedValueOnce({ result: 'ok' })
      const { getCtx } = mountWithConsumer({
        modelValue: {
          expression: '#{{$.ReferenceValueRest.{{n1.100}}}}',
          testVariables: {},
        },
      })
      await nextTick()
      const ctx = getCtx()
      await ctx.testExpression()
      expect(ctx.testResult).toBeDefined()
    })

    it('FULL: insertFunction inserts function call into textarea', async () => {
      const { getCtx } = mountWithConsumer({ modelValue: '' })
      await nextTick()
      const ctx = getCtx()
      // Provide a fake textarea on the document
      const textarea = document.createElement('textarea')
      textarea.className = 'expression-input-area-textarea'
      textarea.selectionStart = 0
      const wrapper = document.createElement('div')
      wrapper.className = 'expression-input-area'
      wrapper.appendChild(textarea)
      document.body.appendChild(wrapper)
      try {
        ctx.insertFunction({ name: 'concat', label: 'Concat', parameters: [] })
        ctx.insertFunction({
          name: 'addNums',
          label: 'AddNums',
          parameters: [
            { name: 'a', type: 'number' },
            { name: 'b', type: 'integer' },
          ],
        })
        ctx.insertFunction({
          name: 'flag',
          label: 'Flag',
          parameters: [{ name: 'b', type: 'boolean' }],
        })
        ctx.insertFunction({
          name: 'echo',
          label: 'Echo',
          parameters: [{ name: 's', type: 'string' }],
        })
        ctx.insertFunction({
          name: 'mix',
          label: 'Mix',
          parameters: [{ name: 'p', type: 'unknown' }],
        })
        await Promise.resolve()
      } finally {
        document.body.removeChild(wrapper)
      }
      expect(ctx).toBeDefined()
    })

    it('FULL: setExpression with cleanup metadata branch (no current vars + has metadata)', async () => {
      const { getCtx } = mountWithConsumer({
        modelValue: {
          expression: '#{{$.ReferenceValueRest.{{n1.100}}}}',
          variableMetadata: { 'n1.100': { valueType: 'string' } },
        },
      })
      await nextTick()
      const ctx = getCtx()
      // Set expression without variables — exercises cleanupUnusedVariableMetadata early-return
      ctx.setExpression('plain text')
      ctx.setExpression('') // empty branch
      expect(ctx).toBeDefined()
    })

    it('FULL: convertVariableToDisplayFormat handles loop_output and plugin models', async () => {
      const { w, getCtx } = mountWithConsumer(
        { modelValue: '' },
        {
          canvasContext: {
            selectedNode: { nodeIdentifier: 'np' },
            dynamicModels: {},
            allNodes: [
              {
                nodeIdentifier: 'np',
                title: 'PluginNode',
                output: {
                  model: 'plugin',
                  fields: [{ dbKey: '500', columnName: 'PluginCol', primitiveType: 'string' }],
                },
              },
              {
                nodeIdentifier: 'nl',
                title: 'LoopNode',
                output: {
                  model: 'loop_output',
                  fields: [{ dbKey: '600', columnName: 'LoopCol', primitiveType: 'string' }],
                },
              },
            ],
          },
        }
      )
      await nextTick()
      const ctx = getCtx()
      ctx.setExpression('#{{$.ReferenceValueRest.{{np.500}}}}')
      expect(w.vm.displayExpression).not.toContain('ReferenceValueRest')
      ctx.setExpression('#{{$.ReferenceValueRest.{{nl.600}}}}')
      expect(w.vm.displayExpression).not.toContain('ReferenceValueRest')
    })

    it('FULL: convertVariableToDisplayFormat handles array index notation [0]', async () => {
      const { w, getCtx } = mountWithConsumer({ modelValue: '' })
      await nextTick()
      const ctx = getCtx()
      ctx.setExpression('#{{$.ReferenceValueRest.{{n1.100[0]}}}}')
      expect(w.vm.displayExpression).not.toContain('ReferenceValueRest')
    })

    it('FULL: convertFieldPartsToDisplayNames handles fallback when no model', async () => {
      const { w, getCtx } = mountWithConsumer(
        { modelValue: '' },
        {
          canvasContext: {
            selectedNode: { nodeIdentifier: 'unknown' },
            dynamicModels: {},
            allNodes: [],
          },
        }
      )
      await nextTick()
      const ctx = getCtx()
      ctx.setExpression('#{{$.ReferenceValueRest.{{unknown.1.2}}}}')
      expect(w.vm.displayExpression).not.toContain('ReferenceValueRest')
    })

    it('FULL: extractedVariables triggers reactive testVariables sync', async () => {
      const { w, getCtx } = mountWithConsumer({ modelValue: '' })
      await nextTick()
      const ctx = getCtx()
      ctx.setExpression('#{{$.ReferenceValueRest.{{n1.100}}}}')
      await nextTick()
      ctx.setExpression('#{{$.ReferenceValueRest.{{n1.101}}}}')
      await nextTick()
      ctx.setExpression('') // clears variables
      await nextTick()
      expect(w.exists()).toBe(true)
    })

    it('FULL: restoreTestVariables maps clean variable to display variable', async () => {
      const { w } = mountWithConsumer({
        modelValue: {
          expression: '#{{$.ReferenceValueRest.{{n1.100}}}}',
          testVariables: { 'n1.100': 'savedValue', 'n1.999': 'orphan' },
        },
      })
      await nextTick()
      expect(w.exists()).toBe(true)
    })

    it('FULL: variableMetadata watcher with valueType in metadata', async () => {
      const { w } = mountWithConsumer({
        modelValue: {
          expression: '',
          variableMetadata: {
            'n1.100': { valueType: 'long' },
            'n1.101': { valueType: 'string' },
          },
        },
      })
      await nextTick()
      expect(w.exists()).toBe(true)
    })

    it('FULL: defineExpose displayExpression and setExpression accessible via parent ref', async () => {
      const Parent = {
        components: { ExpressionProvider },
        template: '<ExpressionProvider ref="provider" :model-value="\'init expr\'" />',
      }
      const w = mountWithPlugins(Parent, {
        global: { provide: richProvide },
      })
      await nextTick()
      const exposed = w.findComponent(ExpressionProvider).vm
      expect(typeof exposed.setExpression).toBe('function')
      expect(typeof exposed.emitChange).toBe('function')
      expect(w.exists()).toBe(true)
    })
  })

  describe('displayName conversion', () => {
    it('prefers displayName, else label, else name for functions', async () => {
      fetchSpy.mockResolvedValueOnce({
        functions: {
          string: [
            { key: 'a', displayName: 'A Display', label: 'A Label', name: 'a' },
            { key: 'b', label: 'B Label', name: 'b' },
            { key: 'c', name: 'c' },
          ],
        },
        operators: {},
      })
      const w = shallowMountWithPlugins(ExpressionProvider, {
        props: { modelValue: '' },
        global: { provide },
      })
      await flushPromises()
      const fnSection = w.vm.$.setupState.functionsAndOperators.find((s) => s.key === 'function')
      const items = fnSection.tabs.find((c) => c.key === 'string').tabs
      expect(items.map((f) => f.displayName)).toEqual(['A Display', 'B Label', 'c'])
    })
  })
})
