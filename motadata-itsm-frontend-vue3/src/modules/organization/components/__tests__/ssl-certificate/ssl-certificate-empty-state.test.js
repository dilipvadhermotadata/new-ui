import { describe, it, expect } from 'vitest'
import { mount } from '@vue/test-utils'

import SslCertificateEmptyState from '../../ssl-certificate/ssl-certificate-empty-state.vue'

describe('SslCertificateEmptyState', () => {
  it('states that no certificate is uploaded', () => {
    expect(mount(SslCertificateEmptyState).text()).toContain('no_ssl_certificate_uploaded')
  })

  it('explains what uploading one achieves', () => {
    expect(mount(SslCertificateEmptyState).text()).toContain(
      'upload_certificate_to_secure_web_console'
    )
  })

  it('shows a lock badge', () => {
    expect(mount(SslCertificateEmptyState).html()).toContain('lock')
  })

  it('takes no props — it is purely presentational', () => {
    expect(Object.keys(SslCertificateEmptyState.props || {})).toHaveLength(0)
  })
})
