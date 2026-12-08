import { describe, it, expect, vi, beforeEach } from 'vitest'

import { createProblemDescriber, PROBLEM_CODE } from '../expression-problem-text'

// Each helper records how it was called and echoes the key, so a test can assert both the
// key that was looked up and the values handed to the translator.
const buildI18n = () => ({
  t: vi.fn((key, params) => `t:${key}:${JSON.stringify(params || {})}`),
  tc: vi.fn((key, count, params) =>
    count === undefined ? `tc:${key}` : `tc:${key}:${count}:${JSON.stringify(params || {})}`
  ),
  __t: vi.fn((key, params) => `__t:${key}:${JSON.stringify(params || {})}`),
  __tc: vi.fn((key, count, params) => `__tc:${key}:${count}:${JSON.stringify(params || {})}`),
})

describe('createProblemDescriber', () => {
  let i18n
  let describeProblem

  beforeEach(() => {
    vi.clearAllMocks()
    i18n = buildI18n()
    describeProblem = createProblemDescriber(i18n)
  })

  it('uses the shared required message, naming the field', () => {
    describeProblem(PROBLEM_CODE.required)

    expect(i18n.t).toHaveBeenCalledWith('veevalidaion_messages.required', {
      field: 'tc:expression',
    })
  })

  it('asks for the plain unknown-function key when there is nothing to suggest', () => {
    describeProblem(PROBLEM_CODE.unknownFunction, { name: 'concatt' })

    expect(i18n.__t).toHaveBeenCalledWith('expression_error_unknown_function', { name: 'concatt' })
  })

  it('switches to the suggestion key when a near match is offered', () => {
    describeProblem(PROBLEM_CODE.unknownFunction, { name: 'concatt', suggestion: 'concat' })

    expect(i18n.__t).toHaveBeenCalledWith('expression_error_unknown_function_suggestion', {
      name: 'concatt',
      suggestion: 'concat',
    })
  })

  it('pluralises the parameter count on the expected number', () => {
    describeProblem(PROBLEM_CODE.arity, { name: 'upper', expected: 1, given: 2 })

    expect(i18n.__tc).toHaveBeenCalledWith('expression_error_parameter_count', 1, {
      name: 'upper',
      expected: 1,
      given: 2,
    })
  })

  it('falls back to the plural form when the count is a range, as an overload gives', () => {
    describeProblem(PROBLEM_CODE.arity, { name: 'substring', expected: '1 or 2', given: 3 })

    expect(i18n.__tc).toHaveBeenCalledWith('expression_error_parameter_count', 2, {
      name: 'substring',
      expected: '1 or 2',
      given: 3,
    })
  })

  it('translates the type names inside the type-mismatch message', () => {
    describeProblem(PROBLEM_CODE.typeMismatch, { returnType: 'string', outputType: 'number' })

    expect(i18n.tc).toHaveBeenCalledWith('string')
    expect(i18n.tc).toHaveBeenCalledWith('number')
    expect(i18n.__t).toHaveBeenCalledWith('expression_error_type_mismatch', {
      returnType: 'tc:string',
      outputType: 'tc:number',
    })
  })

  it.each([
    [PROBLEM_CODE.missingClosingBracket, 'expression_error_missing_closing_bracket'],
    [PROBLEM_CODE.unexpectedClosingBracket, 'expression_error_unexpected_closing_bracket'],
    [PROBLEM_CODE.unclosedQuote, 'expression_error_unclosed_quote'],
    [PROBLEM_CODE.unknownReference, 'expression_error_unknown_reference'],
  ])('%s reads from the module key %s', (code, key) => {
    const message = describeProblem(code)

    expect(i18n.__t).toHaveBeenCalledWith(key, {})
    expect(message).toContain(key)
  })

  it('passes the parser detail through to its key', () => {
    describeProblem(PROBLEM_CODE.parseError, { detail: 'EL1043E: …' })
    expect(i18n.__t).toHaveBeenCalledWith('expression_error_parse', { detail: 'EL1043E: …' })
  })

  it('falls back to the generic sentence for a code it does not know, never an empty one', () => {
    // Save decides whether to refuse by reading this sentence, so an unknown code must
    // still produce one — and it must not leak the raw code to the user.
    const message = describeProblem('SOMETHING_NEW_FROM_THE_SERVER', { a: 1 })

    expect(i18n.__t).toHaveBeenCalledWith('expression_error_invalid', { a: 1 })
    expect(message).toBeTruthy()
    expect(message).not.toContain('SOMETHING_NEW_FROM_THE_SERVER')
  })

  it('works when a problem carries no params at all', () => {
    expect(() => describeProblem(PROBLEM_CODE.unclosedQuote)).not.toThrow()
    expect(i18n.__t).toHaveBeenCalledWith('expression_error_unclosed_quote', {})
  })
})
