import { describe, it, expect, vi, beforeEach } from 'vitest'
import { mount } from '@vue/test-utils'

vi.mock('../../../composables/useSslCertificateDisplay', () => ({
  useSslCertificateDisplay: () => ({
    formatDateTime: (v) => (v ? `dt(${v})` : '-'),
    expiryLabel: (d) => (d == null ? '' : `expires(${d})`),
    daysBandTagStyle: (band) => ({ band }),
    tagStyle: (color) => ({ background: color }),
  }),
}))

import SslCertificateFacts from '../../ssl-certificate/ssl-certificate-facts.vue'

const baseCertificate = {
  subjectCommonName: '*.example.com',
  validFrom: 1000,
  validUntil: 2000,
  daysRemaining: 45,
  daysBand: 'amber',
  issuerName: 'Some CA',
  issuerOrganization: '',
  intermediateCa: '',
  rootCa: '',
  fullChainProvided: true,
  fileName: '',
  format: '',
  subjectAlternativeNames: [],
}

const mountFacts = (certificate = {}) =>
  mount(SslCertificateFacts, { props: { certificate: { ...baseCertificate, ...certificate } } })

const labels = (wrapper) =>
  wrapper.findAllComponents({ name: 'FlotoFormItemReadOnly' }).map((c) => c.attributes('label'))

describe('SslCertificateFacts', () => {
  beforeEach(() => vi.clearAllMocks())

  describe('always-present fields', () => {
    it('shows subject, validity, issuer, chain and covered domains', () => {
      expect(labels(mountFacts())).toEqual(
        expect.arrayContaining([
          'subject_common_name',
          'valid_from',
          'valid_until',
          'issuer_name',
          'certificate_chain',
          'covered_domains',
        ])
      )
    })

    it('formats both validity dates', () => {
      const text = mountFacts().text()
      expect(text).toContain('dt(1000)')
      expect(text).toContain('dt(2000)')
    })

    it('falls back to a dash for a missing common name', () => {
      expect(mountFacts({ subjectCommonName: '' }).text()).toContain('-')
    })
  })

  describe('expiry pill', () => {
    it('renders the expiry label next to valid_until', () => {
      expect(mountFacts({ daysRemaining: 45 }).text()).toContain('expires(45)')
    })

    it('renders no pill when daysRemaining is unknown', () => {
      expect(mountFacts({ daysRemaining: null }).text()).not.toContain('expires(')
    })
  })

  describe('chain status', () => {
    it('reports a complete chain', () => {
      const wrapper = mountFacts({ fullChainProvided: true })
      expect(wrapper.text()).toContain('chain_complete')
      expect(wrapper.html()).toContain('check-circle')
    })

    it('warns on an incomplete chain', () => {
      const wrapper = mountFacts({ fullChainProvided: false })
      expect(wrapper.text()).toContain('chain_incomplete')
      expect(wrapper.html()).toContain('exclamation-triangle')
    })
  })

  describe('optional fields', () => {
    it.each([
      ['issuerOrganization', 'issuer_organization'],
      ['intermediateCa', 'intermediate_ca'],
      ['rootCa', 'root_ca'],
    ])('hides %s when empty and shows it when present', (field, label) => {
      expect(labels(mountFacts({ [field]: '' }))).not.toContain(label)
      expect(labels(mountFacts({ [field]: 'value' }))).toContain(label)
    })

    it('hides the file row until a file name is known', () => {
      expect(labels(mountFacts({ fileName: '' }))).not.toContain('file')
      expect(labels(mountFacts({ fileName: 'star.crt' }))).toContain('file')
    })

    it('shows the format tag only alongside a file name', () => {
      expect(mountFacts({ fileName: 'star.crt', format: 'CRT' }).text()).toContain('CRT')
    })
  })

  describe('covered domains', () => {
    it('renders one tag per subject alternative name', () => {
      const wrapper = mountFacts({ subjectAlternativeNames: ['a.example.com', 'b.example.com'] })
      const text = wrapper.text()
      expect(text).toContain('a.example.com')
      expect(text).toContain('b.example.com')
    })

    it('renders a dash when the certificate covers no SANs', () => {
      expect(mountFacts({ subjectAlternativeNames: [] }).text()).toContain('-')
    })

    it('tolerates a missing SAN list entirely', () => {
      expect(() => mountFacts({ subjectAlternativeNames: undefined })).not.toThrow()
    })
  })
})
