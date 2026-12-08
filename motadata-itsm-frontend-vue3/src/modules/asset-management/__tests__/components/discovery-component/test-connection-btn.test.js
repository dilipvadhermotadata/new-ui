import { describe, it, expect, vi, beforeEach } from 'vitest'
import { mount, shallowMount, flushPromises } from '@vue/test-utils'
import { createPinia, setActivePinia } from 'pinia'
import { reactive } from 'vue'
import { Field as VField } from 'vee-validate'

vi.mock('@/composables/useI18n', () => ({
  useI18n: vi.fn(() => ({ t: (k) => k, tc: (k) => k, __t: (k) => k })),
}))
vi.mock('vue-router', () => ({
  useRouter: () => ({
    push: vi.fn(),
    replace: vi.fn(),
    back: vi.fn(),
    currentRoute: { value: { params: {}, query: {}, meta: {} } },
  }),
  useRoute: () => ({ params: {}, query: {}, meta: {}, name: '' }),
}))
vi.mock('@/components/data-picker/poller-config-picker.vue', () => ({
  default: { template: '<div />', name: 'PollerConfigPicker' },
}))

import TestConnectionBtn from '@/modules/asset-management/components/discovery-component/test-connection-btn.vue'
// nosemgrep: semgrep.no-import-floto-components
// Test-only harness: the global @ui plugin that registers Floto* components app-wide is
// never installed in the Vitest/jsdom tree, so FlotoForm must be imported and locally
// registered here (with its default stub disabled below) to exercise real form validation.
import FlotoForm from '@/components/_base-form.vue'

const requiredRule = (value) =>
  value === undefined || value === null || value === '' ? 'required' : true

// Stubs only the UI chrome — VForm, FlotoForm and the silent validation stay real.
// FlotoForm must be re-stubbed with itself: setup.js stubs it globally, and a global
// stub outranks a locally-registered component, so the harness would otherwise gate on
// a bare <slot /> that forwards no validateSilently and never disables the button.
const harnessStubs = {
  FlotoForm,
  MForm: { name: 'MForm', template: '<form @submit.prevent><slot /></form>' },
  MPopover: { name: 'MPopover', template: '<div><slot name="trigger" /></div>' },
  MButton: {
    name: 'MButton',
    props: ['disabled', 'loading', 'variant'],
    template: '<button :disabled="disabled"><slot /></button>',
  },
}

const CredentialFormHarness = {
  components: { FlotoForm, VField, TestConnectionBtn },
  setup() {
    return { requiredRule, item: reactive({ discoveryType: 'wmi' }), testConnection: vi.fn() }
  },
  template: `
    <FlotoForm>
      <template #default="{ validateSilently }">
        <VField v-model="item.userName" name="userName" :rules="requiredRule" v-slot="{ field }">
          <input v-bind="field" />
        </VField>
        <TestConnectionBtn
          credential-type="wmi"
          :item="item"
          :test-connection="testConnection"
          :validate-silently="validateSilently"
        />
      </template>
    </FlotoForm>
  `,
}

describe('TestConnectionBtn', () => {
  let wrapper
  const defaultProps = {
    item: { id: 1, name: 'Scan 1' },
    processing: false,
    testConnection: vi.fn(() => Promise.resolve()),
    validate: vi.fn(() => Promise.resolve()),
    credentialType: 'snmp',
  }

  beforeEach(() => {
    vi.clearAllMocks()
    setActivePinia(createPinia())
    wrapper = shallowMount(TestConnectionBtn, {
      props: defaultProps,
      global: { plugins: [createPinia()] },
    })
  })

  it('renders without errors', () => {
    expect(wrapper.exists()).toBe(true)
  })

  it('binds the trigger button disabled state to canTest', async () => {
    const triggerStubs = {
      MPopover: { name: 'MPopover', template: '<div><slot name="trigger" /></div>' },
      MButton: {
        name: 'MButton',
        props: ['disabled', 'loading', 'variant'],
        template: '<button :disabled="disabled"><slot /></button>',
      },
    }
    const validateSilently = vi.fn().mockResolvedValue(false)
    const gated = shallowMount(TestConnectionBtn, {
      props: { ...defaultProps, validateSilently },
      global: { stubs: triggerStubs },
    })
    await flushPromises()
    expect(gated.vm.canTest).toBe(false)
    expect(gated.find('#test-connection-btn').attributes('disabled')).toBeDefined()

    validateSilently.mockResolvedValue(true)
    await gated.setProps({ item: { ...defaultProps.item, userName: 'admin' } })
    await flushPromises()
    expect(gated.find('#test-connection-btn').attributes('disabled')).toBeUndefined()
  })

  it('enables the trigger once the credential form validates', async () => {
    const validateSilently = vi.fn().mockResolvedValue(true)
    const gated = shallowMount(TestConnectionBtn, {
      props: { ...defaultProps, validateSilently },
    })
    await flushPromises()
    expect(validateSilently).toHaveBeenCalled()
    expect(gated.vm.canTest).toBe(true)
  })

  it('re-checks completeness when the credential changes', async () => {
    const validateSilently = vi.fn().mockResolvedValue(false)
    const gated = shallowMount(TestConnectionBtn, {
      props: { ...defaultProps, item: { discoveryType: 'snmp' }, validateSilently },
    })
    await flushPromises()
    validateSilently.mockResolvedValue(true)
    await gated.setProps({ item: { discoveryType: 'snmp', communityString: 'public' } })
    await flushPromises()
    expect(gated.vm.canTest).toBe(true)
  })

  it('ignores a stale check that resolves after a newer one', async () => {
    let resolveFirst
    const validateSilently = vi
      .fn()
      .mockImplementationOnce(() => new Promise((resolve) => (resolveFirst = resolve)))
      .mockResolvedValue(true)
    const gated = shallowMount(TestConnectionBtn, {
      props: { ...defaultProps, item: { discoveryType: 'snmp' }, validateSilently },
    })
    await gated.setProps({ item: { discoveryType: 'snmp', communityString: 'public' } })
    await flushPromises()
    resolveFirst(false)
    await flushPromises()
    expect(gated.vm.canTest).toBe(true)
  })

  it('stays enabled when no validator is supplied', async () => {
    await flushPromises()
    expect(wrapper.vm.canTest).toBe(true)
  })

  it('gates on the real credential form and surfaces no errors while typing', async () => {
    const harness = mount(CredentialFormHarness, { global: { stubs: harnessStubs } })
    await flushPromises()

    const trigger = () => harness.find('#test-connection-btn')
    expect(trigger().attributes('disabled')).toBeDefined()
    expect(harness.text()).not.toContain('required')

    await harness.find('input').setValue('admin')
    await flushPromises()
    expect(trigger().attributes('disabled')).toBeUndefined()

    await harness.find('input').setValue('')
    await flushPromises()
    expect(trigger().attributes('disabled')).toBeDefined()
  })

  it('isTesting defaults to false', () => {
    expect(wrapper.vm.isTesting).toBe(false)
  })

  it('ipAddress defaults to undefined', () => {
    expect(wrapper.vm.ipAddress).toBeUndefined()
  })

  it('pollerId defaults to undefined', () => {
    expect(wrapper.vm.pollerId).toBeUndefined()
  })

  it('rendorCount defaults to 1', () => {
    expect(wrapper.vm.rendorCount).toBe(1)
  })

  it('handleFormSubmit validates the parent credential form', async () => {
    wrapper.vm.ipAddress = '192.168.1.1'
    wrapper.vm.pollerId = 99
    await wrapper.vm.handleFormSubmit()
    expect(defaultProps.validate).toHaveBeenCalled()
  })

  it('handleFormSubmit forwards pollerId and ipAddress to testConnection', async () => {
    wrapper.vm.ipAddress = '192.168.1.1'
    wrapper.vm.pollerId = 42
    await wrapper.vm.handleFormSubmit()
    await Promise.resolve()
    expect(defaultProps.testConnection).toHaveBeenCalledWith(
      expect.objectContaining({
        item: defaultProps.item,
        ipAddress: '192.168.1.1',
        pollerId: 42,
      })
    )
  })

  it('handleFormSubmit skips testConnection when the credential form is invalid', async () => {
    await wrapper.setProps({ validate: vi.fn(() => Promise.reject(new Error('invalid'))) })
    await wrapper.vm.handleFormSubmit()
    expect(defaultProps.testConnection).not.toHaveBeenCalled()
    expect(wrapper.vm.rendorCount).toBe(1)
  })

  it('handleFormSubmit omits ipAddress for cloud credential types', async () => {
    await wrapper.setProps({ credentialType: 'aws' })
    wrapper.vm.ipAddress = '192.168.1.1'
    wrapper.vm.pollerId = 7
    await wrapper.vm.handleFormSubmit()
    expect(defaultProps.testConnection).toHaveBeenCalledWith({
      item: defaultProps.item,
      pollerId: 7,
    })
  })

  it('handleFormSubmit increments rendorCount after validation', async () => {
    wrapper.vm.ipAddress = '192.168.1.1'
    await wrapper.vm.handleFormSubmit()
    expect(wrapper.vm.rendorCount).toBe(2)
  })

  it('helperMessage maps SNMP correctly', () => {
    expect(wrapper.vm.helperMessage).toBe('poller_hint_snmp')
  })

  it('helperMessage maps SNMP V3 to same SNMP key', async () => {
    await wrapper.setProps({ credentialType: 'snmp_v3' })
    expect(wrapper.vm.helperMessage).toBe('poller_hint_snmp')
  })

  it('helperMessage maps VMware', async () => {
    await wrapper.setProps({ credentialType: 'vmware' })
    expect(wrapper.vm.helperMessage).toBe('poller_hint_vmware')
  })

  it('helperMessage maps AWS', async () => {
    await wrapper.setProps({ credentialType: 'aws' })
    expect(wrapper.vm.helperMessage).toBe('poller_hint_aws')
  })

  it('helperMessage maps Azure', async () => {
    await wrapper.setProps({ credentialType: 'azure' })
    expect(wrapper.vm.helperMessage).toBe('poller_hint_azure')
  })

  it('helperMessage maps Nutanix', async () => {
    await wrapper.setProps({ credentialType: 'nutanix' })
    expect(wrapper.vm.helperMessage).toBe('poller_hint_nutanix')
  })

  it('helperMessage maps OAuth', async () => {
    await wrapper.setProps({ credentialType: 'oauth' })
    expect(wrapper.vm.helperMessage).toBe('poller_hint_oauth')
  })

  it('helperMessage maps WMI', async () => {
    await wrapper.setProps({ credentialType: 'wmi' })
    expect(wrapper.vm.helperMessage).toBe('poller_hint_wmi')
  })

  it('helperMessage maps SSH', async () => {
    await wrapper.setProps({ credentialType: 'ssh' })
    expect(wrapper.vm.helperMessage).toBe('poller_hint_ssh')
  })

  it('helperMessage is empty string for unknown type', async () => {
    await wrapper.setProps({ credentialType: 'unknown_type' })
    expect(wrapper.vm.helperMessage).toBe('')
  })
})
