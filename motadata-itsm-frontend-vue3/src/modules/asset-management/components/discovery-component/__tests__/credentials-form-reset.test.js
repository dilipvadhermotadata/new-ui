/**
 * @covers src/modules/asset-management/components/discovery-component/credentials-form.vue
 *
 * Switching credential type used to spread the previous type's formData forward, so its
 * values prefilled the new type's inputs and rode along in the save/test payload.
 */
import { describe, it, expect, vi } from 'vitest'
import { mount, shallowMount, flushPromises } from '@vue/test-utils'
import { defineComponent, h, nextTick, ref, reactive } from 'vue'
import FlotoForm from '@/components/_base-form.vue'
import FlotoFormItem from '@/components/_base-form-item.vue'
import CredentialsForm from '../credentials-form.vue'
import WMIForm from '../wmi-form.vue'
import SSHForm from '../ssh-form.vue'
import SNMPForm from '../snmp-form.vue'
import SNMPV3Form from '../snmp-v3-form.vue'
import VmWareForm from '../vmware-form.vue'
import AWSForm from '../aws-form.vue'
import AZUREForm from '../azure-form.vue'
import NutanixForm from '../nutanix-form.vue'
import OAuthForm from '@/modules/integration/components/api-credential/oauth-form.vue'
import ProxyServerPicker from '@/components/data-picker/proxy-server-picker.vue'

const mountForm = (initial) => {
  const formData = ref({ ...initial })
  const Host = defineComponent({
    setup: () => () =>
      h(FlotoForm, null, {
        default: () =>
          h(CredentialsForm, {
            formData: formData.value,
            resetForm: (data) => (formData.value = { ...data }),
            oauthUrl: '',
            scope: 'test-scope',
          }),
      }),
  })
  const wrapper = mount(Host, {
    global: {
      stubs: {
        FlotoForm,
        FlotoFormItem,
        MForm: { template: '<form><slot /></form>' },
        MFormItem: {
          props: ['error'],
          template: '<div :data-err="error"><slot /></div>',
        },
        MInput: {
          props: ['modelValue'],
          emits: ['update:modelValue'],
          template:
            '<input :value="modelValue" @input="$emit(\'update:modelValue\', $event.target.value)" />',
        },
        OAuthForm: true,
        ProxyServerPicker: true,
      },
    },
  })
  const form = wrapper.findComponent(FlotoForm).vm
  // FlotoDropdownPicker v-models into the object, so the real switch is an in-place mutation.
  const setType = async (type) => {
    formData.value.discoveryType = type
    await nextTick()
    await nextTick()
    await flushPromises()
  }
  // Likewise, typing into a field mutates the object the sub-form was handed.
  const fill = async (values) => {
    Object.assign(formData.value, values)
    await nextTick()
  }
  const type = async (index, value) => {
    await wrapper.findAll('input')[index].setValue(value)
    await flushPromises()
  }
  const errors = () =>
    wrapper
      .findAll('[data-err]')
      .map((e) => e.attributes('data-err'))
      .filter(Boolean)
  return { wrapper, form, formData, setType, fill, type, errors }
}

const FILLED_WMI = {
  name: 'my-cred',
  description: 'notes',
  discoveryType: 'wmi',
  userName: 'admin',
  password: 'secret',
  domain: 'corp',
}

describe('credential type switch', () => {
  it('keeps nothing but the new type and its defaults', async () => {
    const { formData, setType } = mountForm(FILLED_WMI)
    await setType('snmp')

    expect(formData.value).toEqual({ discoveryType: 'snmp', port: 161 })
  })

  it('clears values typed into the previous type after mount', async () => {
    const { formData, setType, fill } = mountForm({ discoveryType: 'wmi' })
    await fill({ name: 'my-cred', userName: 'admin', password: 'secret', domain: 'corp' })
    await setType('snmp')

    expect(formData.value).toEqual({ discoveryType: 'snmp', port: 161 })
  })

  it('clears the name without flagging it as a validation error', async () => {
    const { form, formData, setType, type, errors } = mountForm({ discoveryType: 'wmi' })
    await type(0, 'my-cred')
    expect(errors()).toEqual([])

    await setType('vmware')

    expect(formData.value.name).toBeUndefined()
    expect(errors()).toEqual([])
    // Still gated — the button and Save must see an incomplete form, just without red text.
    expect(await form.validateSilently()).toBe(false)
  })

  it("applies the new type's defaults", async () => {
    const { formData, setType } = mountForm(FILLED_WMI)

    await setType('ssh')
    expect(formData.value).toMatchObject({ port: 22, authType: 'password' })

    await setType('vmware')
    expect(formData.value).toMatchObject({ port: 443, timeout: 60 })
    expect(formData.value.authType).toBeUndefined()

    await setType('oauth')
    expect(formData.value).toMatchObject({ scope: 'test-scope' })
  })

  it('leaves a loaded credential alone, since editing locks the type', async () => {
    const { formData } = mountForm({})
    formData.value = { ...FILLED_WMI, id: 7 }
    await nextTick()
    await nextTick()

    expect(formData.value).toMatchObject({ id: 7, userName: 'admin', password: 'secret' })
  })
})

describe('credentials form - sub form rendering', () => {
  const FORMS = [
    ['wmi', WMIForm],
    ['ssh', SSHForm],
    ['snmp', SNMPForm],
    ['snmp_v3', SNMPV3Form],
    ['vmware', VmWareForm],
    ['aws', AWSForm],
    ['azure', AZUREForm],
    ['nutanix', NutanixForm],
    ['oauth', OAuthForm],
  ]

  const build = (formData) =>
    shallowMount(CredentialsForm, {
      props: { formData, resetForm: vi.fn(), oauthUrl: 'http://o', scope: 'sc' },
    })

  it.each(FORMS)('renders only the %s form for that discovery type', (type, Form) => {
    const wrapper = build(reactive({ discoveryType: type }))
    expect(wrapper.findComponent(Form).exists()).toBe(true)
    for (const [other, OtherForm] of FORMS) {
      if (other !== type) expect(wrapper.findComponent(OtherForm).exists()).toBe(false)
    }
  })

  it.each(FORMS)(
    '%s sub form receives the form data and tolerates a model update',
    async (type, Form) => {
      const warn = vi.spyOn(console, 'warn').mockImplementation(() => {})
      const formData = reactive({ discoveryType: type, name: 'n' })
      const wrapper = build(formData)
      const form = wrapper.findComponent(Form)
      expect(form.props('modelValue')).toEqual(formData)
      form.vm.$emit('update:modelValue', { discoveryType: type })
      await nextTick()
      expect(formData.name).toBe('n')
      warn.mockRestore()
    }
  )

  it('passes oauth url and scope and shows the proxy picker only for oauth', () => {
    const oauth = build(reactive({ discoveryType: 'oauth' }))
    const form = oauth.findComponent(OAuthForm)
    expect(form.props('oauthUrl')).toBe('http://o')
    expect(form.props('scope')).toBe('sc')
    expect(oauth.findComponent(ProxyServerPicker).exists()).toBe(true)
    expect(
      build(reactive({ discoveryType: 'wmi' }))
        .findComponent(ProxyServerPicker)
        .exists()
    ).toBe(false)
  })

  it('writes the model updates of the name, type, proxy and description fields', async () => {
    const formData = reactive({ discoveryType: 'oauth' })
    const wrapper = build(formData)
    wrapper.findAllComponents({ name: 'FlotoFormItem' }).forEach((i) => {
      i.vm.$emit('update:modelValue', 'v')
    })
    wrapper.findComponent({ name: 'FlotoDropdownPicker' }).vm.$emit('update:modelValue', 'ssh')
    wrapper.findComponent(ProxyServerPicker).vm.$emit('update:modelValue', 4)
    await nextTick()
    expect(formData.name).toBe('v')
    expect(formData.description).toBe('v')
    expect(formData.discoveryType).toBe('ssh')
    expect(formData.proxyConfigId).toBe(4)
  })

  it('disables the type picker for an existing credential', () => {
    const wrapper = build(reactive({ id: 3, discoveryType: 'wmi' }))
    expect(
      wrapper.findComponent({ name: 'FlotoDropdownPicker' }).attributes('disabled')
    ).toBeDefined()
  })
})
