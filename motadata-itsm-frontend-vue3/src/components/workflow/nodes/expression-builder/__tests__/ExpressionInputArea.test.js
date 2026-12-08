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
import ExpressionInputArea from '../ExpressionInputArea.vue'

const buildExpressionContext = (overrides = {}) => ({
  backendExpression: '',
  setExpression: vi.fn(),
  emitChange: vi.fn(),
  outputTypes: ['string', 'number', 'boolean', 'date'],
  selectedOutputType: 'string',
  setOutputType: vi.fn(),
  convertToDisplayFormat: vi.fn((v) => v),
  testExpression: vi.fn(() => Promise.resolve({ result: 'OK' })),
  isTestingExpression: false,
  testResult: null,
  testVariables: {},
  variableTypes: {},
  variableMetadata: {},
  extractedVariables: [],
  functionsAndOperators: { functions: {}, operators: {} },
  loading: false,
  apiData: { functions: {}, operators: {} },
  getVariableType: vi.fn(() => 'string'),
  getVariableMetadata: vi.fn(() => ({})),
  getVariableInputType: vi.fn(() => 'text'),
  getVariableValueType: vi.fn(() => 'string'),
  insertFunction: vi.fn(),
  generateExample: vi.fn(() => ''),
  getCleanErrorMessage: vi.fn((e) => String(e)),
  ...overrides,
})

const mountWith = (ctx = buildExpressionContext(), props = {}) =>
  shallowMountWithPlugins(ExpressionInputArea, {
    props,
    global: { provide: { expressionContext: ctx } },
  })

// The Run button and its result only exist in the Test tab.
const mountTestTab = (ctx) => mountWith(ctx, { mode: 'test' })

describe('ExpressionInputArea.vue', () => {
  beforeEach(() => vi.clearAllMocks())

  it('mounts with default expressionContext', () => {
    expect(mountWith().exists()).toBe(true)
  })

  it('mounts with various output types', () => {
    const ctx = buildExpressionContext({
      outputTypes: ['string', 'number', 'boolean', 'date', 'array'],
      selectedOutputType: 'array',
    })
    expect(mountWith(ctx).exists()).toBe(true)
  })

  it('mounts with empty outputTypes (default fallback)', () => {
    const ctx = buildExpressionContext({ outputTypes: [] })
    expect(mountWith(ctx).exists()).toBe(true)
  })

  it('mounts when isTestingExpression is true', () => {
    const ctx = buildExpressionContext({ isTestingExpression: true })
    expect(mountWith(ctx).exists()).toBe(true)
  })

  it('mounts with testResult populated (success)', () => {
    const ctx = buildExpressionContext({ testResult: { result: 'PASSED', value: 42 } })
    expect(mountWith(ctx).exists()).toBe(true)
  })

  it('mounts with testResult error', () => {
    const ctx = buildExpressionContext({ testResult: { error: 'syntax error' } })
    expect(mountWith(ctx).exists()).toBe(true)
  })

  it('mounts with testVariables populated', () => {
    const ctx = buildExpressionContext({
      testVariables: { a: 1, b: 'foo' },
      variableTypes: { a: 'number', b: 'string' },
    })
    expect(mountWith(ctx).exists()).toBe(true)
  })

  it('mounts when selectedOutputType is undefined', () => {
    const ctx = buildExpressionContext({ selectedOutputType: undefined })
    expect(mountWith(ctx).exists()).toBe(true)
  })

  // MButton is a global stub with no declared props, so bindings land as attributes and
  // arrive as strings — `disabled="false"` rather than the attribute being absent.
  const runButton = (w) => w.findAll('.floto-btn-primary').at(-1)

  describe('Run button', () => {
    it('is enabled once there is an expression and nothing is wrong with it', () => {
      const w = mountTestTab(buildExpressionContext({ backendExpression: '#now()', problems: [] }))

      expect(runButton(w).attributes('disabled')).toBe('false')
    })

    it('is disabled while the expression has a problem, because there is nothing to run', () => {
      const ctx = buildExpressionContext({
        backendExpression: '#concat("a"',
        problems: [{ from: 0, to: 1, message: 'This bracket is never closed' }],
      })

      expect(runButton(mountTestTab(ctx)).attributes('disabled')).toBe('true')
    })

    it('stays disabled while the expression is empty', () => {
      const w = mountTestTab(buildExpressionContext({ backendExpression: '', problems: [] }))

      expect(runButton(w).attributes('disabled')).toBe('true')
    })

    it('shows a loading state while the check is in flight', () => {
      const ctx = buildExpressionContext({ backendExpression: '#now()', isValidating: true })

      expect(runButton(mountTestTab(ctx)).attributes('loading')).toBe('true')
    })

    it('runs the expression through the provider when pressed', async () => {
      const ctx = buildExpressionContext({ backendExpression: '#now()', problems: [] })
      await runButton(mountTestTab(ctx)).trigger('click')

      expect(ctx.testExpression).toHaveBeenCalled()
    })
  })
})
