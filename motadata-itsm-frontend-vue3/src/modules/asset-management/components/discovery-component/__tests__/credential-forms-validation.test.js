/**
 * Test Connection is gated purely by the credential form's own rules, so every credential
 * type must report invalid while empty — both on a fresh mount and after switching type
 * away from a fully-filled one, which is where TFS-40357 leaked.
 */
import { describe, it, expect, vi } from 'vitest'
import { mount } from '@vue/test-utils'
import { defineComponent, h, nextTick, ref } from 'vue'
import FlotoForm from '@/components/_base-form.vue'
import FlotoFormItem from '@/components/_base-form-item.vue'
import { getEncryptedPassword } from '@utils/password'
import CredentialsForm from '../credentials-form.vue'
import WMIForm from '../wmi-form.vue'
import SSHForm from '../ssh-form.vue'
import SNMPForm from '../snmp-form.vue'
import SNMPV3Form from '../snmp-v3-form.vue'
import VmWareForm from '../vmware-form.vue'
import AWSForm from '../aws-form.vue'
import AZUREForm from '../azure-form.vue'
import NutanixForm from '../nutanix-form.vue'

// aws/azure forms fire this on mount and index straight into the response; an unmocked
// call rejects mid-test and vitest counts that as a false-positive risk.
vi.mock('../../../api/credentials-api', () => ({
  getSupportedDataCloudCredentialsApi: () =>
    Promise.resolve({ aws: { region: {} }, azure: { region: {} } }),
}))

const passthrough = { template: '<div><slot /></div>' }

const mountForm = (Component, data) => {
  const formData = ref(data)
  const Host = defineComponent({
    setup: () => () =>
      h(FlotoForm, null, {
        default: () =>
          h(Component, {
            modelValue: formData.value,
            'onUpdate:modelValue': (v) => (formData.value = v),
          }),
      }),
  })
  const wrapper = mount(Host, {
    global: {
      stubs: {
        FlotoForm,
        FlotoFormItem,
        MForm: { template: '<form><slot /></form>' },
        MFormItem: passthrough,
        MInput: { props: ['modelValue'], template: '<input />' },
        MPopover: { template: '<div><slot name="trigger" /></div>' },
      },
    },
  })
  return wrapper.findComponent(FlotoForm).vm
}

// Belt and braces: even if a previous type's values were to leak through, an empty
// type must still report invalid on its own required fields.
const LEFTOVER = {
  password: 'leftover-wmi-password',
  userName: 'leftover-user',
}

const CASES = [
  ['wmi', WMIForm, {}],
  ['ssh (password auth)', SSHForm, { port: 22, authType: 'password' }],
  ['ssh (key auth)', SSHForm, { port: 22, authType: 'sshkey' }],
  ['snmp', SNMPForm, { port: 161 }],
  ['snmp_v3', SNMPV3Form, { port: 161, securityLevel: 'private_authentication' }],
  ['vmware', VmWareForm, { port: 443, timeout: 60 }],
  ['aws', AWSForm, {}],
  ['azure', AZUREForm, {}],
  ['nutanix', NutanixForm, {}],
]

describe('credential type forms report invalid while empty', () => {
  it.each(CASES)('%s', async (_name, Component, seed) => {
    const form = mountForm(Component, { ...LEFTOVER, ...seed })
    await nextTick()
    expect(await form.validateSilently()).toBe(false)
  })
})

const FILLED_WMI = {
  name: 'cred',
  discoveryType: 'wmi',
  userName: 'admin',
  password: getEncryptedPassword('wmi-secret'),
  domain: 'corp',
}

// The type switch clears every field the outgoing type owned, so no destination type can
// arrive pre-satisfied — not even ssh/vmware/nutanix, which reuse wmi's userName/password keys.
const TYPES = ['ssh', 'vmware', 'nutanix', 'snmp', 'snmp_v3', 'aws', 'azure']

describe('switching away from a filled credential type', () => {
  it.each(TYPES)('wmi -> %s is invalid', async (type) => {
    const formData = ref({ ...FILLED_WMI })
    const Host = defineComponent({
      setup: () => () =>
        h(FlotoForm, null, {
          default: () =>
            h(CredentialsForm, {
              formData: formData.value,
              resetForm: (data) => (formData.value = { ...data }),
              oauthUrl: '',
              scope: '',
            }),
        }),
    })
    const wrapper = mount(Host, {
      global: {
        stubs: {
          FlotoForm,
          FlotoFormItem,
          MForm: { template: '<form><slot /></form>' },
          MFormItem: passthrough,
          MInput: { props: ['modelValue'], template: '<input />' },
          MPopover: { template: '<div><slot name="trigger" /></div>' },
          OAuthForm: true,
          ProxyServerPicker: true,
        },
      },
    })
    const form = wrapper.findComponent(FlotoForm).vm
    await nextTick()
    expect(await form.validateSilently()).toBe(true)

    // credentials-form's own watcher applies the destination type's defaults.
    formData.value = { ...formData.value, discoveryType: type }
    await nextTick()
    await nextTick()
    expect(await form.validateSilently()).toBe(false)
  })
})
