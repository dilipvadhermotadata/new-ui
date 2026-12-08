/**
 * @covers src/modules/asset-management/components/discovery-component/test-connection-btn.vue
 *
 * TFS-40357: the button stayed enabled after switching credential type, because validation
 * ran against the outgoing type's still-populated fields.
 */
import { describe, it, expect } from 'vitest'
import { mount, flushPromises } from '@vue/test-utils'
import { defineComponent, h, nextTick, ref } from 'vue'
import { getEncryptedPassword } from '@utils/password'
import FlotoForm from '@/components/_base-form.vue'
import FlotoFormItem from '@/components/_base-form-item.vue'
import CredentialsForm from '../credentials-form.vue'
import TestConnectionBtn from '../test-connection-btn.vue'

const passthrough = { template: '<div><slot /></div>' }

const FILLED_WMI = {
  name: 'cred',
  discoveryType: 'wmi',
  userName: 'admin',
  password: getEncryptedPassword('wmi-secret'),
  domain: 'corp',
}

const mountDrawer = () => {
  const formData = ref({ ...FILLED_WMI })
  const formRef = ref(null)
  const Host = defineComponent({
    setup: () => () =>
      h(
        FlotoForm,
        { ref: formRef },
        {
          // FlotoForm exposes the form API to its slots under kebab-case keys.
          default: (slotProps) => [
            h(CredentialsForm, {
              formData: formData.value,
              resetForm: (data) => (formData.value = { ...data }),
              oauthUrl: '',
              scope: '',
            }),
            h(TestConnectionBtn, {
              item: formData.value,
              credentialType: formData.value.discoveryType,
              validateSilently: slotProps['validate-silently'] || slotProps.validateSilently,
            }),
          ],
        }
      ),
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
        MButton: {
          props: ['disabled'],
          template: '<button :disabled="disabled"><slot /></button>',
        },
        OAuthForm: true,
        ProxyServerPicker: true,
        PollerConfigPicker: true,
      },
    },
  })
  const settle = async () => {
    await nextTick()
    await flushPromises()
    await nextTick()
  }
  const setType = async (type, extra = {}) => {
    formData.value = { ...formData.value, discoveryType: type, ...extra }
    await settle()
  }
  return { wrapper, formData, settle, setType }
}

const isDisabled = (wrapper) =>
  wrapper.find('#test-connection-btn').attributes('disabled') !== undefined

describe('TestConnectionBtn enablement', () => {
  it('is enabled when the current credential type is fully filled', async () => {
    const { wrapper, settle } = mountDrawer()
    await settle()
    expect(isDisabled(wrapper)).toBe(false)
  })

  it('disables again when switching to a type with unfilled required fields', async () => {
    const { wrapper, settle, setType } = mountDrawer()
    await settle()
    expect(isDisabled(wrapper)).toBe(false)

    await setType('snmp', { port: 161 })
    expect(isDisabled(wrapper)).toBe(true)
  })

  it('stays disabled through snmp -> snmp_v3 while passphrases are empty', async () => {
    const { wrapper, settle, setType, formData } = mountDrawer()
    await setType('snmp')
    // The type switch clears everything, so fill snmp out completely before switching on.
    formData.value = { ...formData.value, name: 'cred', communityString: 'public' }
    await settle()
    expect(isDisabled(wrapper)).toBe(false)

    await setType('snmp_v3', {
      port: 161,
      securityLevel: 'private_authentication',
      authenticationProtocol: 'md5',
    })
    expect(isDisabled(wrapper)).toBe(true)
  })
})
