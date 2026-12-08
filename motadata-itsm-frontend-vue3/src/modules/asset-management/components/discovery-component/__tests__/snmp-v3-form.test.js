/**
 * @covers src/modules/asset-management/components/discovery-component/snmp-v3-form.vue
 *
 * TFS-40357: both passphrases used to share vid="password", which made them a single
 * vee-validate field — filling one satisfied the other and enabled Test Connection.
 */
import { describe, it, expect } from 'vitest'
import { mount } from '@vue/test-utils'
import { defineComponent, h, nextTick, ref } from 'vue'
import { getEncryptedPassword } from '@utils/password'
import FlotoForm from '@/components/_base-form.vue'
import FlotoFormItem from '@/components/_base-form-item.vue'
import SNMPV3Form from '../snmp-v3-form.vue'

const passthrough = { template: '<div><slot /></div>' }

const mountForm = (data) => {
  const formData = ref(data)
  const Host = defineComponent({
    setup() {
      return () =>
        h(FlotoForm, null, {
          default: () =>
            h(SNMPV3Form, {
              modelValue: formData.value,
              'onUpdate:modelValue': (v) => (formData.value = v),
            }),
        })
    },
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

const filled = {
  securityLevel: 'private_authentication',
  port: 161,
  authenticationProtocol: 'md5',
  userName: 'admin',
  authPassphrase: getEncryptedPassword('auth-secret'),
  privacyPassphrase: getEncryptedPassword('privacy-secret'),
}

describe('SNMPV3Form validation', () => {
  it('is invalid while the privacy passphrase is empty even though auth passphrase is filled', async () => {
    const form = mountForm({ ...filled, privacyPassphrase: undefined })
    await nextTick()
    expect(await form.validateSilently()).toBe(false)
  })

  it('is invalid while the auth passphrase is empty even though privacy passphrase is filled', async () => {
    const form = mountForm({ ...filled, authPassphrase: undefined })
    await nextTick()
    expect(await form.validateSilently()).toBe(false)
  })

  it('is valid once every required field is filled', async () => {
    const form = mountForm({ ...filled })
    await nextTick()
    expect(await form.validateSilently()).toBe(true)
  })
})
