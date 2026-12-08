import { describe, it, expect, vi, beforeEach } from 'vitest'

vi.mock('@utils/get-module-translator', () => ({
  getRootTranslator: vi.fn(() => (k) => k),
  getRootPluaralTranslator: vi.fn(() => (k) => k),
  getModuleTranslator: vi.fn(() => (k) => k),
  getModulePluaralTranslator: vi.fn(() => (k) => k),
}))
vi.mock('@/composables/useI18n', () => {
  // Like vue-i18n, a missing key throws.
  const translate = (k) => {
    if (k === undefined || k === null) throw new Error('Invalid arguments')
    return k
  }
  return { useI18n: () => ({ t: translate, tc: translate, __t: translate, __tc: translate }) }
})
vi.mock('@modules/advanced-workflow/advanced-workflow-api', () => ({
  getExpressionFunctionsApi: vi.fn(() => Promise.resolve({})),
  testExpressionApi: vi.fn(() => Promise.resolve({ result: 'ok' })),
  validateExpressionApi: vi.fn(() => Promise.resolve({ valid: true, returnType: 'string' })),
}))

import { nextTick } from 'vue'
import { shallowMountWithPlugins } from '@/tests/helpers/mount-helper'
import {
  testExpressionApi,
  validateExpressionApi,
} from '@modules/advanced-workflow/advanced-workflow-api'
import ExpressionProvider from '../ExpressionProvider.vue'

const REF = '#{{$.ReferenceValueRest.{{n1.subject}}}}'
// The server answers with a code and its values; the wording is looked up in the locale
// file, which the mocked i18n echoes back as the key.
const TYPE_PROBLEM = {
  valid: false,
  code: 'TYPE_MISMATCH',
  params: { returnType: 'string', outputType: 'number' },
  position: { from: 0, to: 7 },
}
const TYPE_PROBLEM_TEXT = 'expression_error_type_mismatch'

const mountProvider = (allNodes = [{ nodeIdentifier: 'n1', title: 'Trigger' }]) =>
  shallowMountWithPlugins(ExpressionProvider, {
    props: {},
    global: {
      provide: {
        canvasContext: { selectedNode: {}, dynamicModels: {}, allNodes },
        workflowContext: { workflow: { moduleName: 'request' } },
      },
    },
  })

describe('ExpressionProvider validation', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    validateExpressionApi.mockResolvedValue({ valid: true, returnType: 'string' })
    testExpressionApi.mockResolvedValue({ result: 'ok' })
  })

  it('reports a reference as resolvable only while its node is on the canvas', () => {
    const state = mountProvider().vm.$.setupState

    expect(state.isReferenceResolvable(REF)).toBe(true)
    expect(state.isReferenceResolvable('#{{$.ReferenceValueRest.{{gone.subject}}}}')).toBe(false)
    // Plain text is not a reference, so it is never called out as a dangling one.
    expect(state.isReferenceResolvable('#concat(1, 2)')).toBe(true)
  })

  it('does not call the server while the user types', async () => {
    const state = mountProvider().vm.$.setupState

    state.setExpression('#concat(1, 2)')
    state.setExpression('#concat(1, 3)')
    await nextTick()

    expect(validateExpressionApi).not.toHaveBeenCalled()
  })

  it('sends the expression with its output type when asked', async () => {
    const state = mountProvider().vm.$.setupState

    state.setExpression('#concat(1, 2)')
    expect(await state.validateExpression()).toEqual({})
    expect(validateExpressionApi).toHaveBeenCalledWith('#concat(1, 2)', 'string')
  })

  it('returns the server problem and lists it with the editor problems', async () => {
    const state = mountProvider().vm.$.setupState
    validateExpressionApi.mockResolvedValue(TYPE_PROBLEM)

    state.setExpression('#concat(1, 2)')
    const { problem } = await state.validateExpression()

    expect(problem).toEqual({ code: 'TYPE_MISMATCH', message: TYPE_PROBLEM_TEXT })
    expect(state.problems.map((p) => p.message)).toEqual([TYPE_PROBLEM_TEXT])
  })

  it.each([
    ['without params', { valid: false, code: 'TYPE_MISMATCH' }],
    ['with null params', { valid: false, code: 'TYPE_MISMATCH', params: null }],
    ['with an unknown code', { valid: false, code: 'SOMETHING_NEW' }],
  ])('still blocks a server rejection sent %s', async (_, response) => {
    const state = mountProvider().vm.$.setupState
    validateExpressionApi.mockResolvedValue(response)

    state.setExpression('#concat(1, 2)')
    const { problem } = await state.validateExpression()

    expect(problem).toMatchObject({ message: 'expression_error_invalid' })
  })

  it('answers with the editor problem without asking the server', async () => {
    const state = mountProvider().vm.$.setupState

    state.setProblems([{ from: 0, to: 1, message: 'Missing )' }])
    state.setExpression('#concat(1, 2')

    expect(await state.validateExpression()).toMatchObject({ problem: { message: 'Missing )' } })
    expect(validateExpressionApi).not.toHaveBeenCalled()
  })

  it('refuses a blank expression as required, without asking the server', async () => {
    const state = mountProvider().vm.$.setupState

    state.setExpression('   ')

    expect(await state.validateExpression()).toMatchObject({
      problem: { message: 'veevalidaion_messages.required' },
    })
    expect(validateExpressionApi).not.toHaveBeenCalled()
  })

  it('drops the last answer as soon as the expression changes', async () => {
    const state = mountProvider().vm.$.setupState
    validateExpressionApi.mockResolvedValue(TYPE_PROBLEM)

    state.setExpression('#concat(1, 2)')
    await state.validateExpression()
    expect(state.problems).toHaveLength(1)

    state.setExpression('#concat(1, 3)')
    await nextTick()
    expect(state.problems).toEqual([])
  })

  it('checks the new text when the expression changed while the check was out', async () => {
    const state = mountProvider().vm.$.setupState
    let resolveCheck
    validateExpressionApi.mockReturnValueOnce(
      new Promise((resolve) => {
        resolveCheck = resolve
      })
    )

    state.setExpression('#concat(1, 2)')
    const pending = state.validateExpression()
    state.setExpression('#concat(1, 3)')
    resolveCheck(TYPE_PROBLEM)

    // The rejection was about the old text; the answer is about the text that is there now.
    expect(await pending).toEqual({})
    expect(validateExpressionApi).toHaveBeenLastCalledWith('#concat(1, 3)', 'string')
    expect(state.serverProblem).toBeNull()
  })

  it('keeps the spinner on until every check has answered', async () => {
    const state = mountProvider().vm.$.setupState
    let resolveFirst
    validateExpressionApi.mockReturnValueOnce(
      new Promise((resolve) => {
        resolveFirst = resolve
      })
    )

    state.setExpression('#concat(1, 2)')
    const first = state.validateExpression()
    const second = state.validateExpression()
    await second
    expect(state.isValidating).toBe(true)

    resolveFirst({ valid: true })
    await first
    expect(state.isValidating).toBe(false)
  })

  it('says when the check could not run, without blocking anything itself', async () => {
    const state = mountProvider().vm.$.setupState
    validateExpressionApi.mockRejectedValue(new Error('network down'))

    state.setExpression('#concat(1, 2)')

    expect(await state.validateExpression()).toEqual({ unchecked: true })
    expect(state.problems).toEqual([])
  })

  it('validates before running a test, and does not run it when invalid', async () => {
    const state = mountProvider().vm.$.setupState
    validateExpressionApi.mockResolvedValue(TYPE_PROBLEM)

    state.setExpression('#concat(1, 2)')
    await state.testExpression()

    expect(testExpressionApi).not.toHaveBeenCalled()
    // Nothing under the box says why, so the test result does.
    expect(state.testResult).toEqual({ success: false, error: TYPE_PROBLEM_TEXT })
  })

  it('reports nothing until a check is asked for', async () => {
    const state = mountProvider().vm.$.setupState
    state.setExpression('#concat(1, 2)')
    // What the editor found is held back too, so typing an unfinished call is not an error yet.
    state.setProblems([{ message: 'editor_problem', from: 0, to: 1 }])

    expect(state.problems).toEqual([])

    await state.validateExpression()
    expect(state.problems.map((p) => p.message)).toEqual(['editor_problem'])
    // The editor's own problem answers the check, so the server is never asked.
    expect(validateExpressionApi).not.toHaveBeenCalled()
  })

  it('goes quiet again as soon as the expression is edited', async () => {
    const state = mountProvider().vm.$.setupState
    validateExpressionApi.mockResolvedValue(TYPE_PROBLEM)
    state.setExpression('#concat(1, 2)')
    await state.validateExpression()

    state.setExpression('#concat(1, 3)')

    expect(state.problems).toEqual([])
  })

  it('says why Test did not run when the check itself could not run', async () => {
    const state = mountProvider().vm.$.setupState
    validateExpressionApi.mockRejectedValue(new Error('network down'))

    state.setExpression('#concat(1, 2)')
    await state.testExpression()

    expect(testExpressionApi).not.toHaveBeenCalled()
    // Nothing is under the expression box for this, so the result carries the reason.
    expect(state.testResult).toEqual({ success: false, error: 'unable_to_connect_server' })
  })

  it('runs the test once the expression validates', async () => {
    const state = mountProvider().vm.$.setupState

    state.setExpression('#concat(1, 2)')
    await state.testExpression()

    expect(validateExpressionApi).toHaveBeenCalled()
    expect(testExpressionApi).toHaveBeenCalled()
    expect(state.testResult).toMatchObject({ success: true })
  })
})
