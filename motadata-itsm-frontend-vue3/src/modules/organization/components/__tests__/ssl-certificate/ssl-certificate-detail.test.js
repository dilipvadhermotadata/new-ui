import { describe, it, expect } from 'vitest'
import { mount } from '@vue/test-utils'

import SslCertificateDetail from '../../ssl-certificate/ssl-certificate-detail.vue'

const certificate = { id: 1, subjectCommonName: '*.example.com' }

const stubs = {
  SslCertificateFacts: { name: 'SslCertificateFacts', props: ['certificate'], template: '<div />' },
  SslCertificateAppliedToTable: {
    name: 'SslCertificateAppliedToTable',
    props: ['appliedTo', 'retrying'],
    template: '<div />',
  },
}

const mountDetail = (props = {}) =>
  mount(SslCertificateDetail, {
    props: { certificate, appliedTo: [], ...props },
    global: { stubs },
  })

describe('SslCertificateDetail', () => {
  it('renders the facts panel with the certificate', () => {
    const facts = mountDetail().findComponent({ name: 'SslCertificateFacts' })
    expect(facts.props('certificate')).toEqual(certificate)
  })

  it('passes appliedTo and the retrying service down to the table', () => {
    const appliedTo = [{ serviceType: 'web_server', status: 'failed' }]
    const table = mountDetail({ appliedTo, retryingServiceType: 'web_server' }).findComponent({
      name: 'SslCertificateAppliedToTable',
    })
    expect(table.props('appliedTo')).toEqual(appliedTo)
    expect(table.props('retrying')).toBe('web_server')
  })

  it('defaults appliedTo to an empty list', () => {
    expect(
      mountDetail().findComponent({ name: 'SslCertificateAppliedToTable' }).props('appliedTo')
    ).toEqual([])
  })

  it('emits open-expiry-alerts when the alerts button is clicked', async () => {
    const wrapper = mountDetail()
    await wrapper.findComponent({ name: 'MButton' }).trigger('click')
    expect(wrapper.emitted('open-expiry-alerts')).toHaveLength(1)
  })

  it('re-emits retry from the table with the service type', () => {
    const wrapper = mountDetail()
    wrapper.findComponent({ name: 'SslCertificateAppliedToTable' }).vm.$emit('retry', 'rdp')
    expect(wrapper.emitted('retry')).toEqual([['rdp']])
  })

  it('titles both cards', () => {
    const text = mountDetail().text()
    expect(text).toContain('ssl_certificate_details')
    expect(text).toContain('applied_to_application_service')
  })
})
