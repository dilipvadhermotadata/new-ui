import { describe, it, expect, vi } from 'vitest'
import { EditorState } from '@codemirror/state'
import { syntaxTree } from '@codemirror/language'
import { argumentSlots, expressionLanguage, expressionProblems } from '../expression-language'
import { PROBLEM_CODE } from '../expression-problem-text'

// The language is DOM-free: a bare EditorState is enough to tokenize and check an expression.

const REF = '#{{$.ReferenceValueRest.{{node_1.12}}}}'
const catalogue = {
  len: [{ name: 'text', type: 'string' }],
  concat: [{ type: 'string' }, { type: 'string' }],
  substring: [{ type: 'string' }, { type: 'integer' }, { type: 'integer', optional: true }],
  flag: [{ type: 'boolean' }, { type: 'date' }],
}
const findFunction = (name) => (catalogue[name] ? { name, parameters: catalogue[name] } : null)
const parametersOf = (name) => findFunction(name)?.parameters || []

const stateOf = (doc) =>
  EditorState.create({ doc, extensions: expressionLanguage((name) => Boolean(findFunction(name))) })

const TOKEN_NAMES = ['function', 'operator', 'punctuation', 'argument', 'reference']
function tokens(doc) {
  const state = stateOf(doc)
  const found = []
  syntaxTree(state).iterate({
    enter: ({ name, from, to }) => {
      if (TOKEN_NAMES.includes(name)) found.push([name, state.sliceDoc(from, to)])
    },
  })
  return found
}

const problemsFor = (doc, describeProblem = (code) => code, options = {}) =>
  expressionProblems(stateOf(doc), {
    findFunction,
    knownFunctions: Object.keys(catalogue),
    describeProblem,
    ...options,
  })
const codes = (problems) => problems.map((p) => p.code)

describe('expression language — tokenizer', () => {
  it('reads functions, references, quoted arguments and space-delimited operators', () => {
    expect(tokens(`#concat(${REF}, "a, b") == x - 1`)).toEqual([
      ['function', '#concat'],
      ['punctuation', '('],
      ['reference', REF],
      ['punctuation', ','],
      ['argument', '"a, b"'],
      ['punctuation', ')'],
      ['operator', '=='],
      ['operator', '-'],
    ])
  })

  it('reads a single-quoted SpEL string, with its doubled quote, as one argument', () => {
    expect(tokens("#concat('a, b', 'it''s')")).toEqual([
      ['function', '#concat'],
      ['punctuation', '('],
      ['argument', "'a, b'"],
      ['punctuation', ','],
      ['argument', "'it''s'"],
      ['punctuation', ')'],
    ])
  })

  it('leaves an unknown `#name` as plain text, its brackets still grouping an argument', () => {
    expect(tokens('#nope(1)')).toEqual([
      ['punctuation', '('],
      ['argument', '1'],
      ['punctuation', ')'],
    ])
  })
})

describe('expression language — argument slots', () => {
  const labels = (doc) =>
    argumentSlots(stateOf(doc), parametersOf)
      .filter((slot) => slot.empty)
      .map((slot) => slot.label)

  it('names an empty slot after its parameter, else after its type', () => {
    expect(labels('#len()')).toEqual(['text'])
    expect(labels('#flag(, )')).toEqual(['bool1', 'param2'])
  })

  it('leaves a slot past the last parameter unnamed', () => {
    expect(labels('#len(, )')).toEqual(['text', ''])
  })

  it('returns filled slots with the range of the argument', () => {
    expect(argumentSlots(stateOf('#len("a")'), parametersOf)).toEqual([
      { from: 5, to: 8, empty: false },
    ])
  })

  it('finds the same slots when the call is laid out over several lines', () => {
    const doc = "#concat(\n  'a',\n  \n)"
    expect(argumentSlots(stateOf(doc), parametersOf)).toEqual([
      { from: 11, to: 14, empty: false },
      { from: 19, to: 19, empty: true, label: 'str2' },
    ])
    expect(labels("#len({\n  'a': #concat(x,\n  )\n})")).toEqual(['str2'])
  })

  it('reads a space-delimited operator at a line edge as an operator', () => {
    expect(tokens("#len('a' +\n'b')")).toContainEqual(['operator', '+'])
    expect(tokens("#len('a'\n+ 'b')")).toContainEqual(['operator', '+'])
  })
})

describe('expression language — problems', () => {
  it('hands the nearest known name to the wording as a suggestion, when there is one', () => {
    const describeProblem = vi.fn(() => '')
    problemsFor('#concatt("a", "b")', describeProblem)
    expect(describeProblem).toHaveBeenCalledWith(PROBLEM_CODE.unknownFunction, {
      name: 'concatt',
      suggestion: 'concat',
    })

    describeProblem.mockClear()
    problemsFor('#zzz(1)', describeProblem)
    expect(describeProblem).toHaveBeenCalledWith(PROBLEM_CODE.unknownFunction, {
      name: 'zzz',
      suggestion: undefined,
    })
  })

  it('states the expected parameter count, as a range when some are optional', () => {
    const describeProblem = vi.fn(() => '')
    problemsFor('#concat("a")', describeProblem)
    expect(describeProblem).toHaveBeenCalledWith(PROBLEM_CODE.arity, {
      name: 'concat',
      expected: 2,
      given: 1,
    })

    describeProblem.mockClear()
    problemsFor('#substring("abc")', describeProblem)
    expect(describeProblem).toHaveBeenCalledWith(PROBLEM_CODE.arity, {
      name: 'substring',
      expected: '2-3',
      given: 1,
    })
  })

  it('does not count a grouping bracket inside a call as a second argument', () => {
    expect(problemsFor('#len((x))')).toEqual([])
  })

  it('returns problems in document order, whatever order they were found in', () => {
    expect(codes(problemsFor('#len("a", "b") + #nope(1)'))).toEqual([
      PROBLEM_CODE.arity,
      PROBLEM_CODE.unknownFunction,
    ])
  })

  it('skips the function checks while the catalogue is missing', () => {
    expect(problemsFor('#nope(1)', undefined, { knownFunctions: [] })).toEqual([])
  })

  it('flags a reference whose node is gone, at the reference', () => {
    const doc = `#len(${REF})`
    const problems = problemsFor(doc, undefined, { isKnownReference: () => false })
    expect(problems).toEqual([
      expect.objectContaining({ code: PROBLEM_CODE.unknownReference, from: 5, to: 5 + REF.length }),
    ])
  })
})

describe('expression language — SpEL syntax', () => {
  it.each([
    "#concat('a,b', 'c')",
    "'a(b'",
    `'say "hi'`,
    "'it''s'",
    'a and b or not c',
    "x > 1 ? 'yes' : 'no'",
    "'abc'.substring(1, 2)",
    `#len(${REF}) > 2`,
  ])('accepts valid SpEL: %s', (doc) => {
    expect(problemsFor(doc)).toEqual([])
  })

  it.each([
    ['#len("a"', PROBLEM_CODE.missingClosingBracket, 7, 8],
    ['#len("a"))', PROBLEM_CODE.unexpectedClosingBracket, 9, 10],
    ["#len('ab", PROBLEM_CODE.unclosedQuote, 5, 8],
    ['1 +', PROBLEM_CODE.parseError, 2, 3],
    ['#concat(, "a")', PROBLEM_CODE.parseError, 8, 14],
  ])('reports %s as %s at %i-%i', (doc, code, from, to) => {
    expect(problemsFor(doc)).toEqual([expect.objectContaining({ code, from, to })])
  })

  it('keeps positions on the editor text when a reference stands before the problem', () => {
    const doc = `#len(${REF}`
    expect(problemsFor(doc)).toEqual([
      expect.objectContaining({ code: PROBLEM_CODE.missingClosingBracket, to: doc.length }),
    ])
  })

  it('reports nothing for an empty or blank expression; "required" is decided on Save', () => {
    expect(problemsFor('')).toEqual([])
    expect(problemsFor('   ')).toEqual([])
  })
})
