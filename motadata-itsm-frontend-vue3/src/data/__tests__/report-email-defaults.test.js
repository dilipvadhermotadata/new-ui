import { describe, it, expect, vi } from 'vitest'

vi.mock('@utils/get-module-translator', () => {
  const messages = {
    report: 'Report',
    dashboard: 'Dashboard',
    report_email_subject: '{resource} - {name}',
    report_email_attached_description: 'Please find attached {resource} - {name}',
    report_email_link_description: 'Please find link of {resource} - {link}',
  }
  const translate = (key, params = {}) =>
    (messages[key] || key).replace(/\{(\w+)\}/g, (_, p) => params[p] ?? `{${p}}`)
  return {
    getModuleTranslator: () => translate,
    getModulePluaralTranslator: () => translate,
    getRootTranslator: () => translate,
    getRootPluaralTranslator: () => translate,
  }
})

const {
  LINK_TOKEN,
  getDefaultEmailSubject,
  getDefaultEmailDescription,
  swapDefaultEmailDescription,
} = await import('../report-email-defaults')

describe('report-email-defaults', () => {
  describe('getDefaultEmailDescription', () => {
    it('builds the attachment body', () => {
      expect(getDefaultEmailDescription('report', 'SLA', 'attachment')).toBe(
        '<p>Please find attached Report - SLA</p>'
      )
    })

    it('builds the link body with the link token', () => {
      expect(getDefaultEmailDescription('report', 'SLA', 'link')).toBe(
        `<p>Please find link of Report - ${LINK_TOKEN}</p>`
      )
    })

    it('escapes HTML special characters in the name', () => {
      const body = getDefaultEmailDescription('report', '<b>Q1</b> & <i>x', 'attachment')

      expect(body).toBe(
        '<p>Please find attached Report - &lt;b&gt;Q1&lt;/b&gt; &amp; &lt;i&gt;x</p>'
      )
      expect(body).not.toContain('<b>')
      expect(body).not.toContain('<i>')
    })

    it('does not escape the markup it generates itself', () => {
      expect(getDefaultEmailDescription('report', 'SLA', 'attachment').startsWith('<p>')).toBe(true)
    })

    it('tolerates a missing name', () => {
      expect(getDefaultEmailDescription('report', undefined, 'attachment')).toBe(
        '<p>Please find attached Report - </p>'
      )
    })
  })

  describe('swapDefaultEmailDescription', () => {
    it('swaps attachment wording for link wording while untouched', () => {
      const current = getDefaultEmailDescription('report', 'SLA', 'attachment')

      expect(swapDefaultEmailDescription(current, 'report', 'SLA', 'attachment', 'link')).toBe(
        getDefaultEmailDescription('report', 'SLA', 'link')
      )
    })

    it('keeps a body the user has edited', () => {
      expect(
        swapDefaultEmailDescription('<p>mine</p>', 'report', 'SLA', 'attachment', 'link')
      ).toBe('<p>mine</p>')
    })

    it('still swaps after the editor re-serializes repeated spaces as &nbsp;', () => {
      const normalized = '<p>Please find attached Report - &nbsp;SLA</p>'

      expect(swapDefaultEmailDescription(normalized, 'report', ' SLA', 'attachment', 'link')).toBe(
        getDefaultEmailDescription('report', ' SLA', 'link')
      )
    })

    it('still swaps for a name the editor escapes', () => {
      const name = 'R&D'
      const current = getDefaultEmailDescription('report', name, 'attachment')

      expect(current).toContain('&amp;')
      expect(swapDefaultEmailDescription(current, 'report', name, 'attachment', 'link')).toBe(
        getDefaultEmailDescription('report', name, 'link')
      )
    })
  })

  describe('getDefaultEmailSubject', () => {
    it('builds the subject from resource and name', () => {
      expect(getDefaultEmailSubject('dashboard', 'Ops')).toBe('Dashboard - Ops')
    })

    it('leaves the subject unescaped, it is sent as plain text', () => {
      expect(getDefaultEmailSubject('report', 'R&D')).toBe('Report - R&D')
    })
  })
})
