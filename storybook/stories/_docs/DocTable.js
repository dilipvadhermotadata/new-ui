/**
 * Tables for MDX docs pages. Storybook's MDX compiler is not configured with
 * remark-gfm (and .storybook/ is off-limits), so Markdown pipe tables and task
 * lists would render as plain text. Use these instead:
 *
 *   <DocTable rows={[['Prop', 'Use'], ['`size`', 'Out of **12**']]} />
 *   <CheckList items={['Checked in Dark theme', 'No console errors']} />
 *
 * Cell strings support `code` and **bold**.
 */
import React from 'react'

const h = React.createElement

/** Inline `code` / **bold** markup → React nodes. */
export function inline(text) {
  return String(text)
    .split(/(`[^`]+`)/g)
    .map((part, i) => {
      if (part.startsWith('`') && part.endsWith('`') && part.length > 1) return h('code', { key: i }, part.slice(1, -1))
      return part
        .split(/(\*\*[^*]+\*\*)/g)
        .map((p, j) =>
          p.startsWith('**') && p.endsWith('**') ? h('strong', { key: `${i}-${j}` }, p.slice(2, -2)) : p
        )
    })
}

export function DocTable({ rows, widths }) {
  const [head, ...body] = rows
  return h(
    'table',
    { className: 'doc-table', style: { width: '100%', display: 'table' } },
    h(
      'thead',
      null,
      h('tr', null, head.map((c, i) => h('th', { key: i, style: widths?.[i] ? { width: widths[i] } : undefined }, inline(c))))
    ),
    h(
      'tbody',
      null,
      body.map((r, ri) => h('tr', { key: ri }, r.map((c, ci) => h('td', { key: ci }, inline(c)))))
    )
  )
}

export function CheckList({ items }) {
  return h(
    'ul',
    { style: { listStyle: 'none', paddingInlineStart: 0 } },
    items.map((t, i) =>
      h(
        'li',
        { key: i, style: { display: 'flex', gap: 8, alignItems: 'baseline', margin: '4px 0' } },
        h('span', { 'aria-hidden': true, style: { display: 'inline-block', width: 12, height: 12, border: '1.5px solid #7186a8', borderRadius: 3, flexShrink: 0, transform: 'translateY(1px)' } }),
        h('span', null, inline(t))
      )
    )
  )
}

/** Callout box used on intro / foundations pages. */
export function Callout({ tone = 'warning', title, children }) {
  const colors = { warning: '#e8b407', info: '#006dfa', success: '#14b053', danger: '#ec5b5b' }
  const c = colors[tone] || colors.info
  return h(
    'div',
    {
      style: {
        padding: '10px 14px',
        borderInlineStart: `3px solid ${c}`,
        background: `${c}14`,
        borderRadius: 4,
        fontSize: 13,
        margin: '16px 0',
        lineHeight: 1.55,
      },
    },
    title ? h('strong', null, title, ' ') : null,
    children
  )
}
