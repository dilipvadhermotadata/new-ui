import { describe, it, expect, afterEach } from 'vitest'
import { EditorView, runScopeHandlers } from '@codemirror/view'
import { EditorState } from '@codemirror/state'
import {
  expressionEditorExtensions,
  insertFunction,
  insertText,
} from '../expression-editor-extensions'

// Editor behaviour ExpressionTokenInput.test.js does not reach: Enter, Tab from outside a
// slot, chips and inserts.

const REF = '#{{$.ReferenceValueRest.{{node_1.12}}}}'
const catalogue = { len: [{ type: 'string' }], concat: [{ type: 'string' }, { type: 'string' }] }
const findFunction = (name) => (catalogue[name] ? { name, parameters: catalogue[name] } : null)

// jsdom has no layout; CodeMirror's async measure pass needs these to exist.
Range.prototype.getClientRects = () => []
Range.prototype.getBoundingClientRect = () => ({ top: 0, left: 0, right: 0, bottom: 0 })

let view
function createView(doc = '', { cursor = doc.length, ...options } = {}) {
  view = new EditorView({
    state: EditorState.create({
      doc,
      selection: { anchor: cursor },
      extensions: expressionEditorExtensions({
        resolveLabel: () => 'Ticket > Subject',
        findFunction,
        ...options,
      }),
    }),
    parent: document.body,
  })
  return view
}
const doc = () => view.state.doc.toString()
const selected = () => {
  const { from, to } = view.state.selection.main
  return doc().slice(from, to)
}
const pressKey = (key, shiftKey = false) =>
  runScopeHandlers(view, new KeyboardEvent('keydown', { key, shiftKey }), 'editor')

describe('expression editor extensions', () => {
  afterEach(() => view?.destroy())

  it('ignores Enter, so the expression stays on one line', () => {
    createView('a')
    expect(pressKey('Enter')).toBe(true)
    expect(doc()).toBe('a')
  })

  it('multiline: Enter starts a new line with the current indentation', () => {
    createView('#len({\n  a', { multiline: true })
    expect(pressKey('Enter')).toBe(true)
    expect(doc()).toBe('#len({\n  a\n  ')
  })

  it('multiline: pasted line breaks are kept; single-line turns them into spaces', () => {
    const body = "#len({\n  'a': 1\n})"
    const paste = () =>
      view.dispatch({ changes: { from: 0, insert: body }, userEvent: 'input.paste' })
    createView('', { multiline: true })
    paste()
    expect(doc()).toBe(body)

    view.destroy()
    createView('')
    paste()
    expect(doc()).toBe("#len({   'a': 1 })")
  })

  it('Tab / Shift-Tab from outside every slot jump to the nearest one', () => {
    createView('x #concat("a", "b") y', { cursor: 0 })
    expect(pressKey('Tab')).toBe(true)
    expect(selected()).toBe('"a"')

    view.dispatch({ selection: { anchor: doc().length } })
    expect(pressKey('Tab', true)).toBe(true)
    expect(selected()).toBe('"b"')
  })

  it('inserts a symbolic function without parameters space-delimited, like an operator', () => {
    createView('ab', { cursor: 1 })
    insertFunction(view, { name: '==', parameters: [] })
    expect(doc()).toBe('a == b')
  })

  it('labels the reference chip remove button for screen readers', () => {
    createView(REF, { removeLabel: 'Remove field' })
    expect(view.dom.querySelector('.expr-ref__x').getAttribute('aria-label')).toBe('Remove field')
  })

  it('draws the reference chip remove button as a trash icon', () => {
    createView(REF)
    const remove = view.dom.querySelector('.expr-ref__x')
    expect(remove.querySelector('svg.lucide-trash-2')).not.toBeNull()
    expect(remove.textContent).toBe('')
  })

  it('leaves the caret in the slot a removed chip emptied', () => {
    createView(`#concat(${REF}, "b")`, { cursor: 0 })
    view.dom.querySelector('.expr-ref__x').dispatchEvent(new MouseEvent('mousedown'))
    expect(doc()).toBe('#concat(, "b")')
    expect(view.state.selection.main.head).toBe('#concat('.length)
  })

  it('draws no chip or function name inside a quoted string', () => {
    createView(`#concat("#len(x)", '${REF}')`)
    expect([...view.dom.querySelectorAll('.expr-fn')].map((el) => el.textContent)).toEqual([
      'concat',
    ])
    expect(view.dom.querySelector('.expr-ref')).toBeNull()
  })

  it('replaces the filled argument holding the caret with an inserted reference or function', () => {
    createView('#len("234")', { cursor: '#len("2'.length })
    insertText(view, REF)
    expect(doc()).toBe(`#len(${REF})`)

    view.destroy()
    createView('#concat(abc, "b")', { cursor: '#concat(a'.length })
    insertFunction(view, { name: 'len', parameters: [{ type: 'string' }] })
    expect(doc()).toBe('#concat(#len(), "b")')
  })

  it('inserts an operator at the caret, never over the argument', () => {
    createView('#len(x)', { cursor: '#len(x'.length })
    insertFunction(view, { name: '+', parameters: [] }, 'operator')
    expect(doc()).toBe('#len(x + )')
  })
})
