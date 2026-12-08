// @vitest-environment jsdom
import { afterEach, describe, expect, it, vi } from 'vitest'
import { AiEditor } from 'aieditor'
import {
  RawHtmlBlock,
  cleanRawHtml,
  enableColumnResize,
  rawHtmlTableCommand,
  renderIsolatedHtml,
  shadowCaretRange,
  unwrapRawHtml,
  wrapRawHtml,
} from '../RawHtmlBlock'

const TEMPLATE = `<div style="font-family:Arial;background-color:#EEF2F7"><table role="presentation" width="100%" cellpadding="0" style="border-collapse:collapse"><tbody><tr><td style="background-color:#0f2247;padding:26px 34px"><div style="font-size:30px;color:#ffffff">
      Incident Report
    </div><span style="display:inline-block;padding:10px 14px;background-color:#F0A100">{#Incident Severity#}</span><img src="https://example.com/logo.png" width="200" style="display:block"></td></tr></tbody></table><div style="font-size:12px">Ref: {#id#} &nbsp;&nbsp;|&nbsp;&nbsp; x</div></div>`

const editors = []
const createEditor = () => {
  const el = document.createElement('div')
  document.body.appendChild(el)
  const ed = new AiEditor({
    element: el,
    lang: 'en',
    toolbarKeys: [],
    onCreateBefore: (_editor, extensions) => extensions.concat([RawHtmlBlock]),
  })
  editors.push(ed)
  return ed
}
afterEach(() => editors.splice(0).forEach((e) => e.destroy()))

describe('RawHtmlBlock', () => {
  it('serializes imported html verbatim and parses its own output back identically', () => {
    const ed = createEditor()
    const expected = cleanRawHtml(TEMPLATE)
    ed.innerEditor.commands.setContent(wrapRawHtml(expected))
    const out = ed.getHtml()
    expect(out).toBe(wrapRawHtml(expected))
    expect(out).toContain('<div style="font-size:30px;color:#ffffff"> Incident Report </div>')
    expect(out).toContain('width="100%" cellpadding="0"')

    ed.innerEditor.commands.setContent(out)
    expect(ed.getHtml()).toBe(out)
    expect(unwrapRawHtml(out)).toBe(expected)
  })

  it('collapses indentation but keeps intentional &nbsp;', () => {
    expect(cleanRawHtml('<div>\n    a\n  </div>')).toBe('<div> a </div>')
    expect(cleanRawHtml('<div>a&nbsp;&nbsp;|&nbsp;&nbsp;b</div>')).toBe(
      '<div>a&nbsp;&nbsp;|&nbsp;&nbsp;b</div>'
    )
  })

  it('strips script and event handlers', () => {
    const out = cleanRawHtml('<img src="x" onerror="alert(1)"><script>alert(2)</script>')
    expect(out).not.toMatch(/onerror|script/)
  })

  it('strips overlays and form controls from received mail', () => {
    const out = cleanRawHtml(
      '<div style="position:fixed;top:0;left:0;z-index:99999;padding:4px">fake</div>' +
        '<form action="https://evil.example"><input type="password" name="p"><button>Go</button></form>'
    )
    expect(out).not.toMatch(/position|z-index|<form|<input/)
    expect(out).toContain('padding: 4px')
    expect(out).toContain('<button>Go</button>')
  })
})

describe('renderIsolatedHtml', () => {
  it('keeps the browser-default font unless inheritFont is asked for', () => {
    const plain = renderIsolatedHtml(document.createElement('div'), '<p>x</p>')
    const inherit = renderIsolatedHtml(document.createElement('div'), '<p>x</p>', {
      inheritFont: true,
    })
    expect(plain.parentElement.className).toBe('reset')
    expect(inherit.parentElement.className).toBe('reset inherit-font')
  })
})

describe('rawHtmlTableCommand', () => {
  // Caret in the first cell of the middle row of a 3x2 table.
  const setup = () => {
    const content = document.createElement('div')
    content.innerHTML =
      '<table><tr><td style="color:red">a</td><td>b</td></tr><tr><td>c</td><td>d</td></tr><tr><td>e</td><td>f</td></tr></table>'
    document.body.appendChild(content)
    const range = document.createRange()
    range.setStart(content.querySelectorAll('td')[2].firstChild, 0)
    const editor = { storage: { rawHtmlBlock: { active: { content, range } } } }
    const shape = () =>
      [...content.querySelector('table').rows].map((r) => r.cells.length).join(',')
    return { content, editor, shape }
  }

  it('adds and removes the caret column in every row', () => {
    const { content, editor, shape } = setup()
    rawHtmlTableCommand(editor, 'add_column_after')
    expect(shape()).toBe('3,3,3')
    expect(content.querySelectorAll('tr')[0].cells[1].getAttribute('style')).toBe('color:red')
    rawHtmlTableCommand(editor, 'delete_column')
    expect(shape()).toBe('2,2,2')
    expect([...content.querySelectorAll('tr')].map((r) => r.cells[0].textContent)).toEqual([
      '',
      '',
      '',
    ])
  })

  it('adds an empty row next to the caret and removes the caret row', () => {
    const { content, editor, shape } = setup()
    rawHtmlTableCommand(editor, 'add_row_before')
    expect(shape()).toBe('2,2,2,2')
    expect(content.querySelectorAll('tr')[1].textContent).toBe('')
    rawHtmlTableCommand(editor, 'delete_row')
    expect([...content.querySelectorAll('tr')].map((r) => r.textContent)).toEqual(['ab', '', 'ef'])
  })

  it('does nothing when no imported block holds the caret', () => {
    expect(rawHtmlTableCommand({ storage: {} }, 'delete_row')).toBe(false)
  })
})

describe('shadowCaretRange', () => {
  afterEach(() => vi.restoreAllMocks())

  // No shadowRoot.getSelection() and the document selection only exposes the host, as in Safari.
  // Current browsers read only the options object (a bare root yields the host range, as Chrome
  // does); Safari 17 takes only the bare root and throws on the object.
  it.each([
    ['options object', (arg, root) => arg?.shadowRoots?.[0] === root],
    [
      'Safari 17 bare root',
      (arg, root) => {
        if (!(arg instanceof ShadowRoot)) throw new TypeError('not a ShadowRoot')
        return arg === root
      },
    ],
  ])('reads the caret inside the shadow root (%s)', (_name, seesInside) => {
    const host = document.createElement('div')
    const root = host.attachShadow({ mode: 'open' })
    const text = root.appendChild(document.createTextNode('abc'))
    const hostRange = { startContainer: host, startOffset: 0, endContainer: host, endOffset: 0 }
    vi.spyOn(document, 'getSelection').mockReturnValue({
      rangeCount: 1,
      getRangeAt: () => ({ cloneRange: () => hostRange }),
      getComposedRanges: (arg) => [
        seesInside(arg, root)
          ? { startContainer: text, startOffset: 1, endContainer: text, endOffset: 2 }
          : hostRange,
      ],
    })
    const range = shadowCaretRange(root)
    expect(range.startContainer).toBe(text)
    expect([range.startOffset, range.endOffset]).toEqual([1, 2])
  })
})

describe('enableColumnResize', () => {
  it('drags a column border and sets that column width in every row', () => {
    const content = document.createElement('div')
    content.contentEditable = 'true'
    content.innerHTML = '<table><tr><td>a</td><td>b</td></tr><tr><td>c</td><td>d</td></tr></table>'
    document.body.appendChild(content)
    // jsdom has no layout: each cell is 100px wide, side by side.
    content.querySelectorAll('td').forEach((td) => {
      td.getBoundingClientRect = () => ({
        left: td.cellIndex * 100,
        right: td.cellIndex * 100 + 100,
        width: 100,
      })
    })
    let done = 0
    enableColumnResize(content, () => done++)
    const [a] = content.querySelectorAll('td')
    a.dispatchEvent(new MouseEvent('mousedown', { bubbles: true, clientX: 98 }))
    document.dispatchEvent(new MouseEvent('mousemove', { clientX: 148 }))
    document.dispatchEvent(new MouseEvent('mouseup'))
    expect([...content.querySelectorAll('tr')].map((r) => r.cells[0].style.width)).toEqual([
      '150px',
      '150px',
    ])
    expect(content.querySelectorAll('tr')[0].cells[1].style.width).toBe('')
    expect(done).toBe(1)
  })
})
