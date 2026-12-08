/**
 * Test type: Component
 * Covers: EmailConfigCard.vue — provider-conditional fields,
 * getProviderDisplayName mapping, delete emit, EmailTestConnectionButton mount.
 */
import { describe, it, expect, vi } from 'vitest'
import { mount } from '@vue/test-utils'

vi.mock('../../components/EmailTestConnectionButton.vue', () => ({
  default: {
    name: 'EmailTestConnectionButton',
    props: ['mode', 'configId'],
    template: '<div class="stub-test-button" />',
  },
}))

import EmailConfigCard from '../../components/EmailConfigCard.vue'

const baseConfig = {
  name: 'My SMTP',
  email: 'support@example.com',
  emailProvider: 'other',
  outgoing: {
    protocol: 'SMTP',
    server: 'smtp.example.com',
    port: '587',
    senderName: 'Support',
    replyToEmail: 'support@example.com',
  },
  securityType: 'tls',
  emailAuthType: 'basic_auth',
  outgoingConfigId: 7,
}

describe('EmailConfigCard', () => {
  it('renders the config name and email', () => {
    const wrapper = mount(EmailConfigCard, { props: { config: baseConfig } })
    expect(wrapper.text()).toContain('My SMTP')
    expect(wrapper.text()).toContain('support@example.com')
  })

  it('falls back to email_configuration when name is missing', () => {
    const wrapper = mount(EmailConfigCard, {
      props: { config: { ...baseConfig, name: '' } },
    })
    expect(wrapper.text()).toContain('email_configuration')
  })

  it('renders other-provider fields (protocol, server, port, senderName, replyToEmail)', () => {
    const wrapper = mount(EmailConfigCard, { props: { config: baseConfig } })
    expect(wrapper.text()).toContain('SMTP')
    expect(wrapper.text()).toContain('smtp.example.com')
    expect(wrapper.text()).toContain('587')
    expect(wrapper.text()).toContain('Support')
  })

  it('shows security and auth type only for "other" provider', () => {
    const wrapper = mount(EmailConfigCard, { props: { config: baseConfig } })
    expect(wrapper.text()).toContain('security_type')
    expect(wrapper.text()).toContain('authentication_type')
  })

  it('hides security/auth blocks for outlook provider', () => {
    const wrapper = mount(EmailConfigCard, {
      props: {
        config: {
          ...baseConfig,
          emailProvider: 'outlook',
        },
      },
    })
    expect(wrapper.text()).not.toContain('security_type')
    expect(wrapper.text()).not.toContain('authentication_type')
  })

  it('renders the test-connection button only when outgoingConfigId is present', () => {
    const wrapper = mount(EmailConfigCard, {
      props: { config: { ...baseConfig, outgoingConfigId: 0 } },
    })
    expect(wrapper.findComponent({ name: 'EmailTestConnectionButton' }).exists()).toBe(false)
  })

  it('emits delete when the FlotoDeleteBtn confirms', async () => {
    const wrapper = mount(EmailConfigCard, {
      props: { config: baseConfig },
      global: {
        stubs: {
          FlotoDeleteBtn: {
            name: 'FlotoDeleteBtn',
            emits: ['confirm'],
            template: '<button class="stub-delete" @click="$emit(\'confirm\')" />',
          },
        },
      },
    })
    await wrapper.find('.stub-delete').trigger('click')
    expect(wrapper.emitted('delete')).toHaveLength(1)
  })

  it('maps provider key to display name (outlook → microsoft_outlook)', () => {
    const wrapper = mount(EmailConfigCard, {
      props: {
        config: {
          ...baseConfig,
          emailProvider: 'outlook',
          outgoing: { ...baseConfig.outgoing, replyToEmail: 'r@x.com' },
        },
      },
    })
    expect(wrapper.text()).toContain('microsoft_outlook')
  })

  it('maps unknown provider keys to themselves', () => {
    const wrapper = mount(EmailConfigCard, {
      props: { config: { ...baseConfig, emailProvider: 'gmail' } },
    })
    expect(wrapper.text()).toContain('gmail')
  })

  it('renders dashes for missing optional outgoing fields', () => {
    const wrapper = mount(EmailConfigCard, {
      props: {
        config: {
          ...baseConfig,
          outgoing: {
            protocol: '',
            server: '',
            port: '',
            senderName: '',
            replyToEmail: '',
          },
        },
      },
    })
    // Check at least one dash placeholder rendered
    expect(wrapper.text()).toContain('—')
  })

  it('renders dash for missing email field', () => {
    const wrapper = mount(EmailConfigCard, {
      props: { config: { ...baseConfig, email: '' } },
    })
    expect(wrapper.text()).toContain('—')
  })

  it('renders dashes for empty outlook outgoing fields (protocol, server, replyToEmail)', () => {
    const wrapper = mount(EmailConfigCard, {
      props: {
        config: {
          ...baseConfig,
          emailProvider: 'outlook',
          outgoing: { protocol: '', server: '', port: '', senderName: '', replyToEmail: '' },
        },
      },
    })
    expect(wrapper.text()).toContain('—')
  })

  it('renders dashes when securityType and emailAuthType are empty for "other" provider', () => {
    const wrapper = mount(EmailConfigCard, {
      props: {
        config: { ...baseConfig, emailProvider: 'other', securityType: '', emailAuthType: '' },
      },
    })
    const text = wrapper.text()
    expect(text).toContain('security_type')
    expect(text).toContain('authentication_type')
    expect(text).toContain('—')
  })

  it('maps "other" provider key to t("other") display name', () => {
    const wrapper = mount(EmailConfigCard, {
      props: { config: { ...baseConfig, emailProvider: 'other' } },
    })
    expect(wrapper.text()).toContain('other')
  })
})
