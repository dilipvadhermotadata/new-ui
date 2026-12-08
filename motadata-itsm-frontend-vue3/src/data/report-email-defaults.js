import { getRootTranslator, getRootPluaralTranslator } from '@utils/get-module-translator'

// Kept out of data/report.js on purpose: the schedule form and the export popover both
// need these, and report.js pulls in the whole qualification/dashboard/moment graph.
export const LINK_TOKEN = '{#link#}'

const __rootT = getRootTranslator()
const __rootTc = getRootPluaralTranslator()

// Only &<> — the rich editor escapes exactly these in text nodes, so escaping more
// would make a generated default stop matching what the editor hands back.
function escapeHtml(value) {
  return String(value == null ? '' : value).replace(
    /[&<>]/g,
    (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;' })[c]
  )
}

// kind is the i18n key of the resource: 'report' | 'dashboard'
export function getDefaultEmailSubject(kind, name) {
  return __rootT('report_email_subject', { resource: __rootTc(kind), name })
}

// LINK_TOKEN goes in as a param: its braces would otherwise be parsed as i18n interpolation.
export function getDefaultEmailDescription(kind, name, type) {
  const resource = escapeHtml(__rootTc(kind))
  return type === 'link'
    ? `<p>${__rootT('report_email_link_description', { resource, link: LINK_TOKEN })}</p>`
    : `<p>${__rootT('report_email_attached_description', { resource, name: escapeHtml(name) })}</p>`
}

// The editor re-serializes on blur (&nbsp; for repeated spaces), so raw equality
// would read an untouched body as edited.
function normalizeForCompare(html) {
  return String(html || '')
    .replace(/&nbsp;/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
}

// Returns the new body only while `current` is still the untouched default for oldType.
export function swapDefaultEmailDescription(current, kind, name, oldType, newType) {
  return normalizeForCompare(current) ===
    normalizeForCompare(getDefaultEmailDescription(kind, name, oldType))
    ? getDefaultEmailDescription(kind, name, newType)
    : current
}
