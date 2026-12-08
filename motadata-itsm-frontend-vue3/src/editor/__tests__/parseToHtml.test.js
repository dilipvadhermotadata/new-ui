import { describe, it, expect } from 'vitest'
import { marked } from 'marked'
import { parseToHtml } from '../parseToHtml.js'

// transformTicketForDetail turns every newline into <br /> before the editor sees it
const flatten = (text) => text.replace(/\n/g, '<br />')
// What the editor rendered before markdown detection existed
const previous = (value) => marked.parse(value, { async: false })

describe('parseToHtml', () => {
  it('returns editor HTML untouched', () => {
    const html = '<p>Hello <strong>world</strong></p><ul><li><p>a</p></li></ul>'
    expect(parseToHtml(html)).toBe(html)
  })

  it('passes empty values through', () => {
    expect(parseToHtml('')).toBe('')
    expect(parseToHtml(null)).toBe(null)
  })

  it('renders AI markdown whose newlines were flattened to <br />', () => {
    const out = parseToHtml(flatten('## Findings\n\nSummary\n\n### Open\n\n- **INC-1** — open'))
    expect(out).toContain('<h2>Findings</h2>')
    expect(out).toContain('<h3>Open</h3>')
    expect(out).toContain('<li><strong>INC-1</strong> — open</li>')
    expect(out).not.toContain('##')
  })

  it('renders AI markdown tables', () => {
    expect(parseToHtml(flatten('| A | B |\n|---|---|\n| 1 | 2 |'))).toContain('<table>')
  })

  it.each([
    ['paragraphs', 'Hi team,\n\nPlease check the VPN.\n\nThanks\nJohn'],
    ['dash lines', 'Issues:\n- printer\n- wifi\n\nThanks'],
    ['numbered steps', 'Steps:\n1. Open Outlook\n2. Click send'],
    ['reply quote', 'Done.\n\n> On Mon John wrote:\n> please fix'],
    ['signature underline', 'Regards\n---\nJohn'],
  ])('renders a plain-text email with %s exactly as before', (_, email) => {
    const value = flatten(email)
    expect(parseToHtml(value)).toBe(previous(value))
  })
})
