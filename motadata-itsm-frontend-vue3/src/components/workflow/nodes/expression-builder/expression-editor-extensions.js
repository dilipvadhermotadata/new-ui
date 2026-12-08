import {
  EditorView,
  Decoration,
  MatchDecorator,
  ViewPlugin,
  WidgetType,
  keymap,
} from '@codemirror/view'
import { EditorState, Prec, Transaction } from '@codemirror/state'
import { defaultKeymap, history, historyKeymap } from '@codemirror/commands'
import { syntaxHighlighting, syntaxTree } from '@codemirror/language'
import { h, render } from 'vue'
import { Trash2 } from '@lucide/vue'
import {
  argumentSlots,
  expressionHighlight,
  expressionLanguage,
  FUNCTION_RE,
  REFERENCE_RE,
} from './expression-language'

class PlaceholderWidget extends WidgetType {
  constructor(label, active) {
    super()
    this.label = label
    this.active = active
  }

  eq(other) {
    return other.label === this.label && other.active === this.active
  }

  toDOM() {
    const el = document.createElement('span')
    el.className = `expr-arg expr-arg--empty${this.active ? ' expr-arg--active' : ''}`
    el.textContent = this.label
    return el
  }

  // Let the editor handle clicks so clicking the placeholder puts the caret in its slot.
  ignoreEvent() {
    return false
  }
}

const argumentMark = Decoration.mark({ class: 'expr-arg' })
const activeArgumentMark = Decoration.mark({ class: 'expr-arg expr-arg--active' })

// Pills are outer decorations so CodeMirror keeps each in one piece where other marks overlap.
function argumentPills(parametersOf) {
  return ViewPlugin.fromClass(
    class {
      constructor(view) {
        this.build(view)
      }

      update(update) {
        if (
          update.docChanged ||
          update.selectionSet ||
          update.focusChanged ||
          syntaxTree(update.startState) !== syntaxTree(update.state)
        ) {
          this.build(update.view)
        }
      }

      build(view) {
        const head = view.hasFocus ? view.state.selection.main.head : -1
        const pills = []
        const placeholders = []
        for (const slot of argumentSlots(view.state, parametersOf)) {
          const active = head >= slot.from && head <= slot.to
          if (slot.empty) {
            const widget = new PlaceholderWidget(slot.label, active)
            placeholders.push(Decoration.widget({ widget, side: 1 }).range(slot.from))
          } else {
            pills.push((active ? activeArgumentMark : argumentMark).range(slot.from, slot.to))
          }
        }
        this.pills = Decoration.set(pills)
        this.placeholders = Decoration.set(placeholders)
      }
    },
    {
      decorations: (p) => p.placeholders,
      provide: (plugin) =>
        EditorView.outerDecorations.of((view) => view.plugin(plugin)?.pills || Decoration.none),
    }
  )
}

// Past the last slot Tab falls through to normal focus movement.
function moveToSlot(parametersOf, dir) {
  return (view) => {
    const slots = argumentSlots(view.state, parametersOf)
    const { from, to } = view.state.selection.main
    const current = slots.findIndex((s) => s.from <= from && to <= s.to)
    const target =
      current >= 0
        ? slots[current + dir]
        : dir > 0
          ? slots.find((s) => s.from >= to)
          : slots.findLast((s) => s.to <= from)
    if (!target) return false
    view.dispatch({ selection: { anchor: target.from, head: target.to }, scrollIntoView: true })
    return true
  }
}

class ReferenceWidget extends WidgetType {
  constructor(label, length, removeLabel) {
    super()
    this.label = label
    this.length = length
    this.removeLabel = removeLabel
  }

  eq(other) {
    return other.label === this.label && other.length === this.length
  }

  toDOM(view) {
    const chip = document.createElement('span')
    chip.className = 'expr-ref'
    const text = chip.appendChild(document.createElement('span'))
    text.className = 'expr-ref__text'
    text.textContent = this.label
    const remove = chip.appendChild(document.createElement('button'))
    remove.type = 'button'
    remove.className = 'expr-ref__x'
    // Widgets are plain DOM, so MIcon can't render here — mount the same Lucide glyph directly.
    render(h(Trash2, { size: 14 }), remove)
    remove.setAttribute('aria-label', this.removeLabel)
    remove.addEventListener('mousedown', (e) => {
      e.preventDefault()
      const from = view.posAtDOM(chip)
      view.dispatch({
        changes: { from, to: from + this.length },
        selection: { anchor: from },
        userEvent: 'delete',
      })
      view.focus()
    })
    return chip
  }
}

// `#` is backend syntax only — show the bare function name, as one unit.
class FunctionWidget extends WidgetType {
  constructor(name) {
    super()
    this.name = name
  }

  eq(other) {
    return other.name === this.name
  }

  toDOM() {
    const el = document.createElement('span')
    el.className = 'expr-fn'
    el.textContent = this.name
    return el
  }
}

// Only where the tokenizer saw that token: the same text inside a quoted string is a value.
function atomicWidgets(regexp, tokenName, widgetFor) {
  const decorator = new MatchDecorator({
    regexp,
    decoration: (m, view, pos) =>
      syntaxTree(view.state).resolveInner(pos, 1).name === tokenName
        ? Decoration.replace({ widget: widgetFor(m) })
        : null,
  })
  return ViewPlugin.fromClass(
    class {
      constructor(view) {
        this.decorations = decorator.createDeco(view)
      }

      update(update) {
        this.decorations = decorator.updateDeco(update, this.decorations)
      }
    },
    {
      decorations: (p) => p.decorations,
      provide: (plugin) =>
        EditorView.atomicRanges.of((view) => view.plugin(plugin)?.decorations || Decoration.none),
    }
  )
}

// A pasted reference names a node that is not on this canvas, so it is dropped and the
// user fills the slot with Add Reference.
const clearReferencesOnPaste = EditorState.transactionFilter.of((tr) => {
  if (!tr.docChanged || !(tr.isUserEvent('input.paste') || tr.isUserEvent('input.drop'))) {
    return tr
  }

  const changes = []
  let strippedAny = false
  let caret = null
  let shift = 0
  tr.changes.iterChanges((fromA, toA, fromB, toB, inserted) => {
    const text = inserted.toString()
    const insert = text.replace(REFERENCE_RE, '')
    if (insert !== text) strippedAny = true
    changes.push({ from: fromA, to: toA, insert })
    caret = fromA + shift + insert.length
    shift += insert.length - (toA - fromA)
  })

  if (!strippedAny) return tr
  return {
    changes,
    selection: { anchor: caret },
    scrollIntoView: true,
    userEvent: tr.annotation(Transaction.userEvent),
  }
})

const singleLine = EditorState.transactionFilter.of((tr) => {
  const doc = tr.newDoc
  if (doc.lines === 1) return tr
  const changes = []
  for (let i = 1; i < doc.lines; i++) {
    const { to } = doc.line(i)
    changes.push({ from: to, to: to + 1, insert: ' ' })
  }
  return [tr, { changes, sequential: true }]
})

// CodeMirror's base theme out-specifies plain stylesheet rules, so its chrome is overridden here.
const editorTheme = EditorView.theme({
  '&': { color: 'var(--page-text-color)', backgroundColor: 'transparent' },
  '&.cm-focused': { outline: 'none' },
  '.cm-scroller': { fontFamily: 'inherit', lineHeight: '22px' },
  // 2px vertical inset = the active pill's ring width; without it the scroller clips the
  // ring's top/bottom and only its sides show, reading as extra brackets.
  '.cm-content': { padding: '2px 0', caretColor: 'var(--page-text-color)' },
  // The cursor is drawn 0.6px left of its position; with zero inset the scroller clips a
  // caret at column 0, so it looked missing in an empty/cleared field.
  '.cm-line': { padding: '0 2px' },
  '.cm-placeholder': { color: 'var(--neutral-regular)' },
})

// `multiline` keeps typed and pasted line breaks; Enter then falls through to defaultKeymap,
// which carries the current line's indentation onto the new one.
export function expressionEditorExtensions({
  resolveLabel,
  findFunction = () => null,
  removeLabel = 'remove',
  multiline = false,
}) {
  const isFunction = (name) => Boolean(findFunction(name))
  const parametersOf = (name) => findFunction(name)?.parameters || []
  return [
    // Not `minimalSetup`: its drawSelection() paints the selection behind the text, where the
    // argument pills hide it.
    history(),
    keymap.of([...defaultKeymap, ...historyKeymap]),
    editorTheme,
    EditorView.lineWrapping,
    clearReferencesOnPaste,
    ...(multiline ? [] : [singleLine]),
    Prec.highest(
      keymap.of([
        ...(multiline ? [] : [{ key: 'Enter', run: () => true }]),
        { key: 'Tab', run: moveToSlot(parametersOf, 1) },
        { key: 'Shift-Tab', run: moveToSlot(parametersOf, -1) },
      ])
    ),
    expressionLanguage(isFunction),
    syntaxHighlighting(expressionHighlight),
    argumentPills(parametersOf),
    atomicWidgets(
      REFERENCE_RE,
      'reference',
      (m) => new ReferenceWidget(resolveLabel(m[0]), m[0].length, removeLabel)
    ),
    atomicWidgets(FUNCTION_RE, 'function', (m) => new FunctionWidget(m[1])),
  ]
}

function isSymbolic(name) {
  return name && !/^[A-Za-z]/.test(name)
}

// With the caret in a filled argument, a function or reference replaces that argument, as the
// old token box did with its focused argument input. Operators still go in at the caret.
function insertionRange(state) {
  const { from, to } = state.selection.main
  if (from !== to) return { from, to }
  const slot = argumentSlots(state, () => []).find(
    (s) => !s.empty && s.from <= from && from <= s.to
  )
  return slot || { from, to }
}

export function insertText(view, text, { from, to } = insertionRange(view.state)) {
  view.dispatch({
    changes: { from, to, insert: text },
    selection: { anchor: from + text.length },
    scrollIntoView: true,
    userEvent: 'input',
  })
  view.focus()
}

// Parameters go in as empty slots: their names are drawn as placeholders, never saved as text.
export function insertFunction(view, func, kind = 'function') {
  if (kind === 'operator' || (!func.parameters?.length && isSymbolic(func.name))) {
    insertText(view, ` ${func.name} `, view.state.selection.main)
    return
  }
  const params = func.parameters || []
  const head = `#${func.name}(`
  const text = `${head}${params.map(() => '').join(', ')})`
  const { from, to } = insertionRange(view.state)
  view.dispatch({
    changes: { from, to, insert: text },
    selection: { anchor: from + (params.length ? head.length : text.length) },
    scrollIntoView: true,
    userEvent: 'input',
  })
  view.focus()
}
