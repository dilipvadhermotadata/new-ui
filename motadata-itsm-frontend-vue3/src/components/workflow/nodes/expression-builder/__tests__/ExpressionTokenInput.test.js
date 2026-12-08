import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest'

vi.mock('@utils/get-module-translator', () => ({
  getRootTranslator: vi.fn(() => (k) => k),
  getRootPluaralTranslator: vi.fn(() => (k) => k),
  getModuleTranslator: vi.fn(() => (k) => k),
  getModulePluaralTranslator: vi.fn(() => (k) => k),
}))
vi.mock('@/composables/useI18n', () => ({
  useI18n: () => ({ t: (k) => k, tc: (k) => k, __t: (k) => k, __tc: (k) => k }),
}))

import { mount } from '@vue/test-utils'
import { reactive, nextTick } from 'vue'
import { EditorView, runScopeHandlers } from '@codemirror/view'
import { EditorState } from '@codemirror/state'
import { deleteCharBackward, undo } from '@codemirror/commands'
import ExpressionTokenInput from '../ExpressionTokenInput.vue'
import {
  expressionEditorExtensions,
  insertFunction,
  insertText,
} from '../expression-editor-extensions'
import { expressionProblems, REFERENCE_RE } from '../expression-language'
import { PROBLEM_CODE } from '../expression-problem-text'

// The wording comes from the locale file; these tests are about which problem is found,
// so the describer just echoes the code.
const describeProblem = (code) => code

const REF = '#{{$.ReferenceValueRest.{{node_1.12}}}}'
const REF_2 = '#{{$.ReferenceValueRest.{{node_2.7}}}}'
const labels = { [REF]: 'Ticket > Subject', [REF_2]: 'Request > Priority' }
const ADD_DAYS = {
  name: 'addDays',
  parameters: [
    { name: 'date', type: 'string' },
    { name: 'days', type: 'integer' },
  ],
}
const catalogue = {
  addDays: ADD_DAYS.parameters,
  concat: [{ type: 'string' }, { type: 'integer' }],
  len: [{ type: 'string' }],
  upper: [{ type: 'string' }],
  date: [{ type: 'string' }],
  now: [],
  substring: [{ type: 'string' }, { type: 'integer' }, { type: 'integer', optional: true }],
}
const findFunction = (name) => (catalogue[name] ? { name, parameters: catalogue[name] } : null)

// jsdom has no layout; CodeMirror's async measure pass needs these to exist.
Range.prototype.getClientRects = () => []
Range.prototype.getBoundingClientRect = () => ({ top: 0, left: 0, right: 0, bottom: 0 })

let view
function createView(doc = '', cursor = doc.length) {
  view = new EditorView({
    state: EditorState.create({
      doc,
      selection: { anchor: cursor },
      extensions: [
        ...expressionEditorExtensions({
          resolveLabel: (raw) => labels[raw] || raw,
          findFunction,
        }),
      ],
    }),
    parent: document.body,
  })
  return view
}
const doc = () => view.state.doc.toString()
const pressKey = (key, shiftKey = false) =>
  runScopeHandlers(view, new KeyboardEvent('keydown', { key, shiftKey }), 'editor')
const selected = () => {
  const { from, to } = view.state.selection.main
  return doc().slice(from, to)
}
const chips = () => [...view.dom.querySelectorAll('.expr-ref__text')].map((el) => el.textContent)

describe('expression editor (CodeMirror)', () => {
  afterEach(() => view?.destroy())

  it('renders references as chips while the document keeps the backend syntax', () => {
    createView(`#concat(${REF}, "x")`)
    expect(chips()).toEqual(['Ticket > Subject'])
    expect(doc()).toBe(`#concat(${REF}, "x")`)
  })

  it('styles functions, punctuation, operators and in-paren arguments like the token UI', () => {
    createView(`#concat("a, b", 12) == x - y + ${REF}`)
    const text = (cls) => [...view.dom.querySelectorAll(`.${cls}`)].map((el) => el.textContent)
    expect(text('expr-fn')).toEqual(['concat'])
    expect(text('expr-punc')).toEqual(['(', ',', ')'])
    // quoted comma stays inside one argument; literals outside parens get no pill
    expect(text('expr-arg')).toEqual(['"a, b"', '12'])
    expect(text('expr-op')).toEqual(['==', '-', '+'])
  })

  it('shows function names without the backend "#" and deletes them as one unit', () => {
    createView('#len(x)', '#len'.length)
    expect(view.contentDOM.textContent).toBe('len(x)')
    expect(doc()).toBe('#len(x)')

    deleteCharBackward(view)
    expect(doc()).toBe('(x)')
  })

  it('keeps one pill per argument while typing an unclosed quote', () => {
    createView('test ')
    insertFunction(view, ADD_DAYS)
    insertText(view, '"') // quote not closed yet

    const text = (cls) => [...view.dom.querySelectorAll(`.${cls}`)].map((el) => el.textContent)
    expect(doc()).toBe('test #addDays(", )')
    expect(text('expr-punc')).toEqual(['(', ',', ')'])
    // the typed `"` pill plus the still-empty `days` placeholder — no swallowed `, )`
    expect(text('expr-arg')).toEqual(['"', 'days'])
  })

  it('keeps a half-typed `#name` as plain text until a known function call is opened', () => {
    createView()
    const fnText = () => [...view.dom.querySelectorAll('.expr-fn')].map((el) => el.textContent)

    insertText(view, '#a')
    expect(fnText()).toEqual([])
    expect(view.contentDOM.textContent).toBe('#a')

    insertText(view, 'ddDays')
    expect(fnText()).toEqual([]) // complete name, but no `(` yet

    insertText(view, '(')
    expect(fnText()).toEqual(['addDays'])
    expect(view.contentDOM.textContent.startsWith('addDays(')).toBe(true)
  })

  it('leaves an unknown `#name(` as text, with its `#`', () => {
    createView('#nope(x)')
    expect(view.dom.querySelectorAll('.expr-fn')).toHaveLength(0)
    expect(view.contentDOM.textContent).toContain('#nope')
  })

  it('treats a hyphen without surrounding spaces as part of a literal, not an operator', () => {
    createView('#date(2026-01-01)')
    expect(view.dom.querySelectorAll('.expr-op')).toHaveLength(0)
    expect(view.dom.querySelector('.expr-arg').textContent).toBe('2026-01-01')
  })

  it('rings the argument that holds the caret while focused', () => {
    createView('#len(abc)', '#len(a'.length)
    view.focus()
    view.dispatch({ selection: { anchor: '#len(ab'.length } })
    expect(view.dom.querySelector('.expr-arg--active')?.textContent).toBe('abc')
  })

  it('inserts a function at the caret in the middle of the expression', () => {
    createView('a == b', 1) // caret right after "a"
    insertFunction(view, { name: 'now', parameters: [] })
    expect(doc()).toBe('a#now() == b')
    expect(view.state.selection.main.head).toBe('a#now()'.length)
  })

  it('inserts parameters as empty slots showing placeholders, caret in the first', () => {
    createView()
    insertFunction(view, ADD_DAYS)
    // placeholders are display-only: the saved expression has no `str1`/`num2` text
    expect(doc()).toBe('#addDays(, )')
    expect(view.state.selection.main.head).toBe('#addDays('.length)
    const placeholders = [...view.dom.querySelectorAll('.expr-arg--empty')]
    expect(placeholders.map((el) => el.textContent)).toEqual(['date', 'days'])
  })

  it('falls back to type-based placeholder names when the parameter has no name', () => {
    createView('#concat(, )')
    const placeholders = [...view.dom.querySelectorAll('.expr-arg--empty')]
    expect(placeholders.map((el) => el.textContent)).toEqual(['str1', 'num2'])
  })

  it('replaces a placeholder with typed text and moves between slots with Tab / Shift-Tab', () => {
    createView()
    insertFunction(view, ADD_DAYS)
    insertText(view, '"234"')
    expect(pressKey('Tab')).toBe(true)
    insertText(view, '5')
    expect(doc()).toBe('#addDays("234", 5)')
    expect(view.dom.querySelectorAll('.expr-arg--empty')).toHaveLength(0)

    expect(pressKey('Tab', true)).toBe(true)
    expect(selected()).toBe('"234"') // filled slot is selected, like the old arg input
    expect(pressKey('Tab')).toBe(true)
    expect(selected()).toBe('5')
    expect(pressKey('Tab')).toBe(false) // past the last slot: normal focus movement
  })

  it('backspace inside a filled argument deletes one character, not the whole value', () => {
    createView()
    insertFunction(view, ADD_DAYS)
    insertText(view, REF)
    pressKey('Tab')
    insertText(view, '"234"')
    view.dispatch({ selection: { anchor: doc().indexOf('4') + 1 } }) // caret after the 4
    deleteCharBackward(view)
    expect(doc()).toBe(`#addDays(${REF}, "23")`)
  })

  it('nests a function into the current slot', () => {
    createView()
    insertFunction(view, { name: 'concat', parameters: [{ type: 'string' }] })
    insertFunction(view, { name: 'upper', parameters: [{ type: 'string' }] })
    expect(doc()).toBe('#concat(#upper())')
    expect(view.state.selection.main.head).toBe('#concat(#upper('.length)
  })

  it('inserts operators space-delimited at the caret', () => {
    createView('ab', 1)
    insertFunction(view, { name: '&&', parameters: [] }, 'operator')
    expect(doc()).toBe('a && b')
  })

  it('inserts a reference at the caret and backspace removes it as one unit', () => {
    createView('a  b', 2)
    insertText(view, REF)
    expect(doc()).toBe(`a ${REF} b`)
    expect(chips()).toEqual(['Ticket > Subject'])

    deleteCharBackward(view)
    expect(doc()).toBe('a  b')
  })

  it('removes a reference via its chip button', () => {
    createView(`x ${REF} y`)
    view.dom.querySelector('.expr-ref__x').dispatchEvent(new MouseEvent('mousedown'))
    expect(doc()).toBe('x  y')
  })

  it('clears every reference on paste, leaving the empty slot to fill in', () => {
    createView()
    const paste = (text) =>
      view.dispatch({ changes: { from: 0, insert: text }, userEvent: 'input.paste' })

    paste(`#addDays(${REF}, 5)`)

    expect(doc()).toBe('#addDays(, 5)')
    expect(chips()).toEqual([])
    // The placeholder is back, so the user can pick the field again.
    expect([...view.dom.querySelectorAll('.expr-arg--empty')].map((e) => e.textContent)).toEqual([
      'date',
    ])
    expect(view.state.selection.main.head).toBe('#addDays(, 5)'.length)
  })

  it('leaves a pasted expression without references untouched', () => {
    createView()
    view.dispatch({ changes: { from: 0, insert: '#concat("a", "b")' }, userEvent: 'input.paste' })
    expect(doc()).toBe('#concat("a", "b")')
  })

  it('keeps references that the builder itself inserts', () => {
    createView()
    insertText(view, REF) // Add Reference, not a paste
    expect(doc()).toBe(REF)
    expect(chips()).toEqual(['Ticket > Subject'])
  })

  it('copies the backend syntax, and pastes back the shape without the fields', () => {
    createView(`#concat(${REF}, ${REF_2})`)
    const copied = view.state.sliceDoc(0, doc().length) // what CodeMirror puts on the clipboard
    expect(copied).toContain('ReferenceValueRest')

    view.dispatch({ changes: { from: 0, to: doc().length, insert: '' } })
    view.dispatch({ changes: { from: 0, insert: copied }, userEvent: 'input.paste' })

    // Functions and structure survive; the fields are cleared for this workflow to fill in.
    expect(doc()).toBe('#concat(, )')
    expect(chips()).toEqual([])
  })

  it('keeps the expression on one line (pasted newlines become spaces, Enter is a no-op)', () => {
    createView()
    insertText(view, 'a\nb')
    expect(doc()).toBe('a b')
  })

  it('undo restores the previous expression', () => {
    createView('a')
    insertText(view, ' && b')
    undo(view)
    expect(doc()).toBe('a')
  })
})

describe('expression problems (checks that need no request)', () => {
  afterEach(() => view?.destroy())

  const problemsFor = (doc, extra = {}) => {
    createView(doc)
    return expressionProblems(view.state, {
      findFunction,
      knownFunctions: Object.keys(catalogue),
      describeProblem,
      ...extra,
    }).map((p) => ({ code: p.code, text: doc.slice(p.from, p.to) }))
  }

  it('accepts a valid expression', () => {
    expect(problemsFor(`#concat(${REF}, "x")`)).toEqual([])
  })

  it('reports an unknown function and suggests the nearest name', () => {
    const [problem] = problemsFor('#concatt("a", "b")')
    expect(problem.text).toBe('#concatt')
    expect(problem.code).toBe(PROBLEM_CODE.unknownFunction)
  })

  it('reports the wrong number of parameters', () => {
    expect(problemsFor('#concat("a")')[0].code).toBe(PROBLEM_CODE.arity)
    expect(problemsFor('#now("a")')[0].code).toBe(PROBLEM_CODE.arity)
  })

  it('refuses a call left on its placeholders, underlining the empty slot', () => {
    // A function inserted from the panel and not filled in is not SpEL yet.
    expect(problemsFor('#concat(, )')).toEqual([{ code: PROBLEM_CODE.parseError, text: ', )' }])
    expect(problemsFor('#concat(, "b")')[0].code).toBe(PROBLEM_CODE.parseError)
    // SpEL, like Spring's parser, reads a trailing comma as no argument, so the count catches it.
    expect(problemsFor('#concat("a", )')[0].code).toBe(PROBLEM_CODE.arity)
    expect(problemsFor('#concat("a", "b")')).toEqual([])
  })

  it('lets a call leave out optional parameters, but not required ones', () => {
    expect(problemsFor('#substring("abc", 1)')).toEqual([])
    expect(problemsFor('#substring("abc", 1, 2)')).toEqual([])
    expect(problemsFor('#substring("abc")')[0].code).toBe(PROBLEM_CODE.arity)
    expect(problemsFor('#substring("abc", 1, 2, 3)')[0].code).toBe(PROBLEM_CODE.arity)
  })

  it('still finds a dangling reference after the decorations have scanned the document', () => {
    // The check and the editor's MatchDecorator share one global regex; a decoration pass
    // leaves its lastIndex mid-document, which would make the check skip the start.
    REFERENCE_RE.lastIndex = 7
    const problems = problemsFor(`#upper(${REF})`, { isKnownReference: () => false })
    REFERENCE_RE.lastIndex = 0
    expect(problems.map((p) => p.code)).toEqual([PROBLEM_CODE.unknownReference])
  })

  it('calls nothing unknown when the function catalogue failed to load', () => {
    // One failed request must not mark every saved expression invalid.
    expect(
      problemsFor('#concat("a", "b")', { knownFunctions: [], findFunction: () => null })
    ).toEqual([])
  })

  it('reports a bracket that is never closed, and one too many', () => {
    expect(problemsFor('#concat("a", "b"')[0].code).toBe(PROBLEM_CODE.missingClosingBracket)
    expect(problemsFor('#now())')[0].code).toBe(PROBLEM_CODE.unexpectedClosingBracket)
  })

  it('reports an unclosed quote', () => {
    const [problem] = problemsFor('#upper("abc)')
    expect(problem.code).toBe(PROBLEM_CODE.unclosedQuote)
  })

  it('reads quotes the SpEL way: a doubled quote is escaped, a backslash is plain text', () => {
    expect(problemsFor('#upper("a\\")')).toEqual([])
    expect(problemsFor("#upper('it''s')")).toEqual([])
    expect(problemsFor('#upper("a""b)')[0].code).toBe(PROBLEM_CODE.unclosedQuote)
  })

  it('accepts single-quoted SpEL strings, even holding a comma or bracket', () => {
    expect(problemsFor("#concat('a,b', 1)")).toEqual([])
    expect(problemsFor("#upper('a(b')")).toEqual([])
  })

  it('does not mistake a bracket or hash inside a string for code', () => {
    expect(problemsFor('#upper("a ) #nope( b")')).toEqual([])
  })

  it('reports a reference whose node is gone', () => {
    const problems = problemsFor(`#upper(${REF})`, { isKnownReference: () => false })
    expect(problems).toHaveLength(1)
    expect(problems[0].code).toBe(PROBLEM_CODE.unknownReference)
  })
})

describe('ExpressionTokenInput', () => {
  const buildContext = (overrides = {}) =>
    reactive({
      backendExpression: `#len(${REF})`,
      functionsAndOperators: [
        {
          key: 'function',
          tabs: [{ key: 'string', tabs: [{ name: 'len', parameters: catalogue.len }] }],
        },
      ],
      setExpression: vi.fn(),
      setProblems: vi.fn(),
      isReferenceResolvable: vi.fn(() => true),
      convertToDisplayFormat: vi.fn((raw) => labels[raw] || raw),
      registerReference: vi.fn(() => ({ display: 'Ticket > Subject', backend: REF })),
      registerTokenApi: vi.fn(),
      ...overrides,
    })

  const mounted = []
  const factory = (ctx) => {
    const w = mount(ExpressionTokenInput, {
      attachTo: document.body,
      global: {
        provide: { expressionContext: ctx },
        stubs: {
          ReferenceFieldSelector: { name: 'ReferenceFieldSelector', template: '<div />' },
          MButton: { template: '<button class="m-btn"><slot /></button>' },
          MIcon: { template: '<i />' },
        },
      },
    })
    mounted.push(w)
    return w
  }
  const editorOf = (w) => EditorView.findFromDOM(w.find('.cm-editor').element)

  beforeEach(() => vi.clearAllMocks())
  afterEach(() => mounted.splice(0).forEach((w) => w.unmount()))

  it('loads the backend expression without basicSetup chrome (no gutter / active line)', () => {
    const w = factory(buildContext())
    expect(editorOf(w).state.doc.toString()).toBe(`#len(${REF})`)
    expect(w.find('.cm-content').text()).toContain('len(')
    expect(w.find('.cm-gutters').exists()).toBe(false)
    expect(w.find('.cm-activeLine').exists()).toBe(false)
  })

  it('picks up a function catalogue that arrives after the editor opened', async () => {
    const ctx = buildContext({ backendExpression: '#len("a", "b")', functionsAndOperators: [] })
    const w = factory(ctx)
    expect(w.find('.expr-fn').exists()).toBe(false)

    ctx.functionsAndOperators = buildContext().functionsAndOperators
    await nextTick()
    expect(w.find('.expr-fn').text()).toBe('len')
    // The arity check now knows `len` takes one argument.
    const [problems] = ctx.setProblems.mock.lastCall
    expect(problems.map((p) => p.code)).toEqual([PROBLEM_CODE.arity])
  })

  it('opens and reloads with the caret at the end, so a picked function is appended', async () => {
    const ctx = buildContext()
    const w = factory(ctx)
    expect(editorOf(w).state.selection.main.head).toBe(`#len(${REF})`.length)

    ctx.backendExpression = '#now()'
    await nextTick()
    expect(editorOf(w).state.selection.main.head).toBe('#now()'.length)
  })

  it('writes edits back to the provider', () => {
    const ctx = buildContext({ backendExpression: '' })
    const w = factory(ctx)
    editorOf(w).dispatch({ changes: { from: 0, insert: 'abc' } })
    expect(ctx.setExpression).toHaveBeenCalledWith('abc')
  })

  it('follows external changes (Reset / Cancel / reopen) without echoing them back', async () => {
    const ctx = buildContext()
    const w = factory(ctx)
    ctx.backendExpression = '#now()'
    await nextTick()
    expect(editorOf(w).state.doc.toString()).toBe('#now()')
    expect(ctx.setExpression).not.toHaveBeenCalled()
  })

  it('registers its insert API with the provider', () => {
    const ctx = buildContext()
    factory(ctx)
    expect(ctx.registerTokenApi).toHaveBeenCalledWith({
      insertFunction: expect.any(Function),
      insertReference: expect.any(Function),
    })
  })

  it('clears the expression', async () => {
    const ctx = buildContext()
    const w = factory(ctx)
    await w.find('.expr-clear').trigger('click')
    expect(ctx.setExpression).toHaveBeenCalledWith('')
  })

  it('hides Clear when the expression is empty', () => {
    const w = factory(buildContext({ backendExpression: '' }))
    expect(w.find('.expr-clear').exists()).toBe(false)
  })

  it('registers a selected reference and inserts its backend form at the caret', () => {
    const ctx = buildContext({ backendExpression: '' })
    const w = factory(ctx)

    w.findComponent({ name: 'ReferenceFieldSelector' }).vm.$emit('update:model-value', {
      value: '$.ReferenceValueRest.{{node_1.12}}',
    })

    expect(ctx.registerReference).toHaveBeenCalled()
    expect(editorOf(w).state.doc.toString()).toBe(REF)
    expect(w.find('.expr-ref__text').text()).toBe('Ticket > Subject')
  })

  it('marks a problem with the red border only, with no message, underline or tooltip', async () => {
    const ctx = buildContext()
    const w = factory(ctx)
    expect(w.find('.expr-token-box').classes()).not.toContain('is-invalid')

    ctx.problems = [{ from: 0, to: 1, message: 'This bracket is never closed' }]
    await nextTick()

    expect(w.find('.expr-token-box').classes()).toContain('is-invalid')
    expect(w.text()).not.toContain('This bracket is never closed')
  })

  it('tells screen readers the expression is invalid, not only the colour', async () => {
    const ctx = buildContext()
    const w = factory(ctx)
    const content = () => w.find('.cm-content').attributes('aria-invalid')
    expect(content()).toBe('false')

    ctx.problems = [{ from: 0, to: 1, message: 'This bracket is never closed' }]
    await nextTick()
    expect(content()).toBe('true')

    ctx.problems = []
    await nextTick()
    expect(content()).toBe('false')
  })

  it("reports the editor's own problems to the provider", () => {
    const ctx = buildContext({ backendExpression: '#len("a"' })
    factory(ctx)
    expect(ctx.setProblems.mock.lastCall).toEqual([
      [expect.objectContaining({ code: PROBLEM_CODE.missingClosingBracket })],
    ])
  })

  it('destroys the editor on unmount', () => {
    const w = factory(buildContext())
    const view = editorOf(w)
    const destroy = vi.spyOn(view, 'destroy')
    w.unmount()
    mounted.pop()
    expect(destroy).toHaveBeenCalled()
  })
})

// jsdom has no layout, so the overlap fix (Bug: "+ Add Reference" covering long expressions)
// is pinned at the stylesheet: the box anchors the absolute buttons and must not be the scroller.
describe('ExpressionTokenInput styles', () => {
  // Read from disk: `css: false` empties a `?raw` stylesheet import, and a static `node:fs`
  // import fails to resolve under the current vite/vitest.
  const { readFileSync } = process.getBuiltinModule('fs')
  const tokenInputStyles = readFileSync(
    `${process.cwd()}/src/components/workflow/nodes/expression-builder/ExpressionTokenInput.less`,
    'utf8'
  )
  const ruleBody = (selector) => {
    const start = tokenInputStyles.indexOf(`${selector} {`)
    if (start === -1) return null
    let depth = 0
    for (let i = tokenInputStyles.indexOf('{', start); i < tokenInputStyles.length; i++) {
      if (tokenInputStyles[i] === '{') depth++
      if (tokenInputStyles[i] === '}' && --depth === 0) {
        return tokenInputStyles.slice(start, i)
      }
    }
    return null
  }

  it('keeps the button-anchoring box from scrolling, so the buttons never ride over the text', () => {
    const box = ruleBody('.expr-token-box')
    expect(box).toMatch(/position:\s*relative/)
    expect(box).not.toMatch(/overflow(-y)?:\s*(auto|scroll)/)
    expect(box).not.toMatch(/max-height/)
  })

  it('scrolls a long expression inside the editor, above the reserved button strip', () => {
    const scroller = ruleBody('.expr-editor :deep(.cm-scroller)')
    expect(scroller).toMatch(/max-height:\s*\d+px/)
    expect(scroller).toMatch(/overflow-y:\s*auto/)
    expect(ruleBody('.expr-token-box')).toMatch(/padding:\s*10px 10px 38px/)
  })
})
