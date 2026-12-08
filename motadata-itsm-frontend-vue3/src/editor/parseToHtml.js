import { Marked } from 'marked'

// Own instance (as in ai-chatbot/utils/markdown.js): lexer()/parser() then use its defaults
// (GFM on, breaks on) and never touch the global marked's options.
const md = new Marked({ breaks: true })

// ponytail: markdown = "#" heading, table, or a list with **bold** — what AI output uses.
// Plain-text emails ("- item" lines, "> " reply quotes, "---" signatures) stay as-is.
const isMarkdownBlock = (token) =>
  (token.type === 'heading' && token.raw.trimStart().startsWith('#')) ||
  token.type === 'table' ||
  (token.type === 'list' && token.raw.includes('**'))

// transformTicketForDetail flattens newlines to <br />: detect markdown with them restored,
// but render plain text from the original so email blank lines survive.
export function parseToHtml(value) {
  if (!value || /^\s*</.test(value)) return value
  const tokens = md.lexer(value.replace(/<br\s*\/?>/gi, '\n'))
  return tokens.some(isMarkdownBlock) ? md.parser(tokens) : md.parse(value)
}
