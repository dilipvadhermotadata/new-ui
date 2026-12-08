import { StreamLanguage, HighlightStyle, syntaxTree } from '@codemirror/language'
import { Tag } from '@lezer/highlight'
import { SpelDiagnosticEngine, SpelExpressionParser } from '@agentix-e/spel-ts'
import { PROBLEM_CODE, REFERENCE_RE } from './expression-problem-text'

export { REFERENCE_RE }
const REFERENCE_AT_RE = new RegExp(`^${REFERENCE_RE.source}`)
// `#name` is a function only when `name` is a known function AND a `(` follows, so a
// half-typed `#a` / `#addDays` stays plain text until the call is actually opened.
export const FUNCTION_RE = /#([A-Za-z_]\w*)(?=\()/g
const FUNCTION_AT_RE = new RegExp(`^${FUNCTION_RE.source}`)
const MULTI_OP_RE = /^(&&|\|\||[=!<>]=)/
const SINGLE_OPS = '+-*/%<>'
// SpEL strings take either quote and escape it by doubling it: 'it''s'.
const STRING_AT_RE = /^'(?:[^']|'')*'|^"(?:[^"]|"")*"/

const exprTags = {
  function: Tag.define(),
  operator: Tag.define(),
  punctuation: Tag.define(),
  argument: Tag.define(),
  reference: Tag.define(),
}

// Single-char operators only count when space-delimited, so `2026-01-01` or `-5`
// stay literals. The stream holds one line, so a line edge counts as a space.
const spaceOrEdge = (ch) => ch === undefined || /\s/.test(ch)
function isSingleOpAt(stream) {
  const { string, pos } = stream
  return (
    SINGLE_OPS.includes(string[pos]) && spaceOrEdge(string[pos - 1]) && spaceOrEdge(string[pos + 1])
  )
}

function atDelimiter(stream) {
  return (
    /[(),{}#"']/.test(stream.peek()) || stream.match(MULTI_OP_RE, false) || isSingleOpAt(stream)
  )
}

export const expressionLanguage = (isFunction) =>
  StreamLanguage.define({
    name: 'expression',
    startState: () => ({ depth: 0 }),
    copyState: (state) => ({ depth: state.depth }),
    tokenTable: exprTags,
    token(stream, state) {
      if (stream.eatSpace()) return null
      if (stream.match(REFERENCE_AT_RE)) return 'reference'
      const fn = stream.match(FUNCTION_AT_RE, false)
      if (fn && isFunction(fn[1])) {
        stream.match(FUNCTION_AT_RE)
        return 'function'
      }
      if (stream.eat('(')) {
        state.depth++
        return 'punctuation'
      }
      if (stream.eat(')')) {
        state.depth = Math.max(0, state.depth - 1)
        return 'punctuation'
      }
      if (stream.eat(',') || stream.eat('{') || stream.eat('}')) return 'punctuation'
      if (stream.match(MULTI_OP_RE)) return 'operator'
      if (isSingleOpAt(stream)) {
        stream.next()
        return 'operator'
      }
      // A closed quoted string is one literal even when it contains `,` or `(`. An
      // unclosed quote (mid-typing) is a plain char, so it can't swallow the rest of the line.
      if (!stream.match(STRING_AT_RE)) {
        do {
          stream.next()
        } while (!stream.eol() && !atDelimiter(stream))
        const text = stream.current()
        stream.backUp(text.length - text.trimEnd().length)
      }
      return state.depth > 0 ? 'argument' : null
    },
  })

export const expressionHighlight = HighlightStyle.define([
  { tag: exprTags.function, class: 'expr-fn' },
  { tag: exprTags.operator, class: 'expr-op' },
  { tag: exprTags.punctuation, class: 'expr-punc' },
])

function defaultArgName(param, idx) {
  switch (param?.type) {
    case 'string':
      return `str${idx + 1}`
    case 'integer':
    case 'number':
      return `num${idx + 1}`
    case 'boolean':
      return `bool${idx + 1}`
    default:
      return `param${idx + 1}`
  }
}

// Filled and empty argument positions, for the pills and Tab stops. Walked over the tokens,
// not a SpEL parse, because an empty slot does not parse. An inline map or list `{…}` is one
// argument: its commas are not argument separators and its contents are never a filled slot,
// so an insert inside it lands at the caret instead of replacing a key.
export function argumentSlots(state, parametersOf) {
  const slots = []
  const open = []
  let pendingParams = null
  const markFilled = () => {
    if (open.length) open[open.length - 1].filled = true
  }
  // Only the innermost call: a function called inside a map still has its own arguments.
  const insideBraces = () => open[open.length - 1]?.braces > 0
  syntaxTree(state).iterate({
    enter: ({ name, from, to }) => {
      if (name === 'function') {
        markFilled()
        pendingParams = parametersOf(state.sliceDoc(from + 1, to))
        return
      }
      const params = pendingParams
      pendingParams = null
      if (name === 'punctuation') {
        // The stream parser merges adjacent same-type tokens, so `(,` or `))` arrive as
        // one node — walk it character by character.
        const text = state.sliceDoc(from, to)
        for (let i = 0; i < text.length; i++) {
          const pos = from + i
          if (text[i] === '(') {
            markFilled()
            open.push({ params: (i === 0 && params) || [], index: 0, filled: false, braces: 0 })
            continue
          }
          const call = open[open.length - 1]
          if (!call) continue
          if (text[i] === '{') {
            call.filled = true
            call.braces++
            continue
          }
          if (text[i] === '}') {
            call.braces = Math.max(0, call.braces - 1)
            continue
          }
          // `)` still closes the call, so a `{` not yet closed mid-typing can't swallow the rest.
          if (call.braces > 0 && text[i] === ',') continue
          if (!call.filled && (text[i] === ',' || call.index > 0 || call.params.length)) {
            const param = call.params[call.index]
            const label = param ? param.name || defaultArgName(param, call.index) : ''
            slots.push({ from: pos, to: pos, empty: true, label })
          }
          if (text[i] === ',') {
            call.index++
            call.filled = false
          } else {
            open.pop()
          }
        }
        return
      }
      if (name === 'argument' && !insideBraces()) slots.push({ from, to, empty: false })
      if (name === 'argument' || name === 'reference' || name === 'operator') markFilled()
    },
  })
  return slots
}

// The shared regexes' `lastIndex` is left wherever MatchDecorator stopped; a copy always
// starts at 0.
const scan = (re) => new RegExp(re.source, re.flags)

const spelParser = new SpelExpressionParser()

function nearestFunction(name, knownFunctions) {
  const lower = name.toLowerCase()
  return knownFunctions.find((f) => f.toLowerCase().startsWith(lower.slice(0, 3)))
}

// spel-ts words an unexpected token as "<expected>, <found>"; the bracket cases have their
// own sentence, everything else is a generic parse error at the reported position.
function syntaxProblemCode({ code, message }) {
  if (code === 'SYNTAX-1007') return PROBLEM_CODE.unclosedQuote
  if (/RPAREN, EOF$/.test(message)) return PROBLEM_CODE.missingClosingBracket
  if (/EOF, RPAREN$/.test(message)) return PROBLEM_CODE.unexpectedClosingBracket
  return PROBLEM_CODE.parseError
}

// `#name(…)` parses as a method call whose node starts on the `#`; `x.name(…)` does not.
function functionCalls(node, text, calls = []) {
  if (node.nodeType === 'method_reference' && text[node.startPos] === '#') calls.push(node)
  for (let i = 0; i < node.getChildCount(); i++) functionCalls(node.getChild(i), text, calls)
  return calls
}

// No request, so it runs on every keystroke; the server's parse on Test and Save stays the
// final word, since a JavaScript SpEL parser can still disagree with Spring's.
export function expressionProblems(
  state,
  { findFunction, knownFunctions, isKnownReference, describeProblem }
) {
  const text = state.doc.toString()
  const problems = []
  const report = (from, to, code, params) =>
    problems.push({ from, to, code, message: describeProblem(code, params) })

  if (isKnownReference) {
    for (const match of text.matchAll(scan(REFERENCE_RE))) {
      if (!isKnownReference(match[0])) {
        report(match.index, match.index + match[0].length, PROBLEM_CODE.unknownReference)
      }
    }
  }
  if (!text.trim()) return problems

  // References are not SpEL. A variable of the same length stands in, so every position the
  // parser reports still points into the editor text.
  const spel = text.replace(scan(REFERENCE_RE), (m) => `#${'r'.repeat(m.length - 1)}`)
  const syntax = SpelDiagnosticEngine.checkSyntax(spel).filter((d) => d.severity === 'error')
  for (const problem of syntax) {
    // An error at the end of the text would be a range past the document.
    const from = Math.min(problem.from, text.length - 1)
    report(from, Math.min(Math.max(problem.to, from + 1), text.length), syntaxProblemCode(problem))
  }

  // With no catalogue — the request failed — nothing can be called unknown, or one failed
  // request would mark every saved expression invalid and block Save on all of them.
  if (!syntax.length && knownFunctions?.length) {
    for (const call of functionCalls(spelParser.parseRaw(spel), spel)) {
      const name = call.methodName
      const from = call.startPos
      const to = from + name.length + 1
      const fn = findFunction(name)
      if (!fn) {
        report(from, to, PROBLEM_CODE.unknownFunction, {
          name,
          suggestion: nearestFunction(name, knownFunctions),
        })
        continue
      }
      // Optional parameters may be left out, so a call is valid anywhere in required..all.
      const params = fn.parameters || []
      const required = params.filter((param) => !param?.optional).length
      const given = call.getChildCount()
      if (given < required || given > params.length) {
        report(from, to, PROBLEM_CODE.arity, {
          name,
          expected: required === params.length ? required : `${required}-${params.length}`,
          given,
        })
      }
    }
  }

  return problems.sort((a, b) => a.from - b.from)
}
