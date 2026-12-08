import { describe, it, expect, vi, beforeEach } from 'vitest'
import { shallowMount, flushPromises } from '@vue/test-utils'
import { reactive } from 'vue'

const h = await vi.hoisted(async () => {
  const { ref } = await import('vue')
  return { rtl: ref(false) }
})

vi.mock('@/composables/useI18n', () => ({
  useI18n: () => ({
    t: (k) => k,
    tc: (k) => `tc:${k}`,
    __t: (k) => `__${k}`,
    __tc: (k) => `__tc:${k}`,
  }),
}))
vi.mock('@/state/license/helpers', () => ({
  useLicenseComputed: () => ({ availableModules: { value: [] } }),
}))
vi.mock('@/state/auth/helpers', () => ({ useAuthComputed: () => ({ isRtl: h.rtl }) }))
vi.mock('@/utils/password', () => ({ getDecryptedPassword: (p) => (p ? `dec:${p}` : '') }))

import AgentNetworkScanForm from '../../../components/discovery-component/agent-network-scan-form.vue'

const pass = (name, props = []) => ({ name, props, template: '<div><slot /></div>' })
const stubs = {
  MRow: pass('MRow'),
  MCol: pass('MCol'),
  MIcon: { template: '<i />' },
  MTooltip: { name: 'MTooltip', template: '<div><slot name="trigger" /><slot /></div>' },
  MSwitch: {
    name: 'MSwitch',
    props: { modelValue: null, disabled: Boolean },
    emits: ['update:modelValue'],
    template: '<i />',
  },
  MRadioGroup: {
    name: 'MRadioGroup',
    props: { modelValue: null, options: Array, disabled: Boolean },
    emits: ['update:modelValue'],
    template: '<i />',
  },
  FlotoFormItem: {
    name: 'FlotoFormItem',
    props: ['id', 'modelValue', 'rules', 'label', 'validationLabel'],
    template: '<div><slot name="label" /><slot /></div>',
  },
  PollerConfigPicker: {
    name: 'PollerConfigPicker',
    props: ['modelValue'],
    emits: ['change', 'update:modelValue'],
    template: '<i />',
  },
  CredentialProfilePicker: {
    name: 'CredentialProfilePicker',
    props: ['modelValue'],
    template: '<i />',
  },
  CredentialsPicker: {
    name: 'CredentialsPicker',
    props: { modelValue: null, omittedTypes: Array, multiple: Boolean },
    template: '<i />',
  },
  CredentialDrawer: { name: 'CredentialDrawer', emits: ['refresh'], template: '<i />' },
  PasswordInput: { name: 'PasswordInput', props: ['id', 'modelValue', 'rules'], template: '<i />' },
  AgentNetworkScanComputerSelectionComponent: {
    name: 'AgentNetworkScanComputerSelectionComponent',
    props: ['modelValue', 'formData', 'validateAddComputer'],
    template: '<i />',
  },
  CommaSeparatedIpAddress: {
    name: 'CommaSeparatedIpAddress',
    props: ['id', 'modelValue', 'rules'],
    template: '<i />',
  },
}

const mountForm = (data = {}, props = {}) => {
  const formData = reactive({ ipRangeType: 'entire_network', ...data })
  const w = shallowMount(AgentNetworkScanForm, { props: { formData, ...props }, global: { stubs } })
  return { w, formData }
}
const item = (w, id) =>
  w.findAllComponents({ name: 'FlotoFormItem' }).find((c) => c.props('id') === id)
const ipField = (w, id) =>
  w.findAllComponents({ name: 'CommaSeparatedIpAddress' }).find((c) => c.props('id') === id)

describe('agent-network-scan-form', () => {
  beforeEach(() => {
    h.rtl.value = false
  })

  describe('domain vs ip-range mode', () => {
    it('domain mode shows the domain settings and hides range inputs', () => {
      const { w } = mountForm({ fetchFromDomain: true })
      ;['domain-controller-name-input', 'domain-name-input', 'ou-input', 'username-input'].forEach(
        (id) => expect(item(w, id)).toBeDefined()
      )
      expect(w.findComponent({ name: 'PasswordInput' }).exists()).toBe(true)
      expect(w.findComponent({ name: 'AgentNetworkScanComputerSelectionComponent' }).exists()).toBe(
        true
      )
      ;['ip-range-type-input', 'credential-ids-picker', 'ip-range-start-input'].forEach((id) =>
        expect(item(w, id)).toBeUndefined()
      )
    })

    it('range mode hides the domain settings', () => {
      const { w } = mountForm({ fetchFromDomain: false })
      ;['domain-controller-name-input', 'domain-name-input', 'ou-input', 'username-input'].forEach(
        (id) => expect(item(w, id)).toBeUndefined()
      )
      expect(w.findComponent({ name: 'PasswordInput' }).exists()).toBe(false)
      expect(item(w, 'credential-ids-picker')).toBeDefined()
    })

    it('domain fields are required except OU', () => {
      const { w } = mountForm({ fetchFromDomain: true })
      expect(item(w, 'domain-controller-name-input').props('rules')).toBe('required|short_text')
      expect(item(w, 'domain-name-input').props('rules')).toBe('required|short_text')
      expect(item(w, 'username-input').props('rules')).toBe('required|short_text')
      expect(item(w, 'ou-input').props('rules')).toBeUndefined()
      expect(w.findComponent({ name: 'PasswordInput' }).props('rules')).toBe('required|short_text')
    })

    it.each([
      [{ id: 4 }, true],
      [{}, false],
    ])('domain switch locked once saved %j', (extra, locked) => {
      const { w } = mountForm(extra)
      expect(w.findComponent({ name: 'MSwitch' }).props('disabled')).toBe(locked)
    })

    it('flipping the switch swaps the section', async () => {
      const { w } = mountForm({ fetchFromDomain: false })
      w.findComponent({ name: 'MSwitch' }).vm.$emit('update:modelValue', true)
      await flushPromises()
      expect(item(w, 'domain-name-input')).toBeDefined()
      expect(item(w, 'ip-range-type-input')).toBeUndefined()
    })
  })

  describe('ip range types', () => {
    it.each([
      ['entire_network', true, false, false, true],
      ['specific_range', true, true, false, true],
      ['comma_separated_ips', false, false, true, false],
    ])('%s', (type, start, end, list, exclude) => {
      const { w } = mountForm({ ipRangeType: type })
      expect(!!item(w, 'ip-range-start-input')).toBe(start)
      expect(!!item(w, 'ip-range-end-input')).toBe(end)
      expect(!!ipField(w, 'ip-list-input')).toBe(list)
      expect(!!ipField(w, 'exclude-ip-list-in-scan-input')).toBe(exclude)
    })

    it('range end must be a valid ip after the start', () => {
      const { w } = mountForm({ ipRangeType: 'specific_range', ipRangeStart: '10.0.0.1' })
      expect(item(w, 'ip-range-end-input').props('rules')).toEqual({
        required: true,
        ip: true,
        ip_range: '10.0.0.1',
      })
      expect(item(w, 'ip-range-start-input').props('rules')).toBe('required|ip')
    })

    it('comma separated list is required', () => {
      expect(
        ipField(mountForm({ ipRangeType: 'comma_separated_ips' }).w, 'ip-list-input').props('rules')
      ).toBe('required')
    })

    it.each([
      [{ id: 1 }, true],
      [{}, false],
    ])('scan type locked once saved %j', (extra, locked) => {
      const { w } = mountForm(extra)
      const radio = item(w, 'ip-range-type-input').findComponent({ name: 'MRadioGroup' })
      expect(radio.props('disabled')).toBe(locked)
      expect(radio.props('options').map((o) => o.value)).toEqual([
        'entire_network',
        'specific_range',
        'comma_separated_ips',
      ])
    })

    it.each([
      ['dhcp', true],
      ['static', false],
      [undefined, false],
    ])('host resolution %s -> dns note shown=%s', (hostResolutionType, shown) => {
      const { w } = mountForm({ hostResolutionType })
      expect(w.text().includes('__dns_configuration_required_note')).toBe(shown)
    })

    it('domain mode always shows the dns note', () => {
      expect(mountForm({ fetchFromDomain: true }).w.text()).toContain(
        '__dns_configuration_required_note'
      )
    })
  })

  describe('communication', () => {
    it('offers direct and poller communication', () => {
      const radio = item(mountForm().w, 'communication-type').findComponent({ name: 'MRadioGroup' })
      expect(radio.props('options')).toEqual([
        { text: 'tc:direct_communication', value: false },
        { text: 'tc:poller_communication', value: true },
      ])
    })

    it.each([
      [true, true],
      [false, false],
      [undefined, false],
    ])('poller communication=%s -> poller url field shown=%s', (pollerCommunication, shown) => {
      const { w } = mountForm({ pollerCommunication })
      expect(!!item(w, 'poller-communication-input')).toBe(shown)
      if (shown)
        expect(item(w, 'poller-communication-input').props('rules')).toBe('ip_or_host|required')
    })

    it('poller is mandatory and non-zero', () => {
      expect(item(mountForm().w, 'poller-ids-picker').props('rules')).toEqual({
        required: true,
        nonzero: true,
      })
    })

    it('picking a poller keeps it on the form data', async () => {
      const { w, formData } = mountForm()
      w.findComponent({ name: 'PollerConfigPicker' }).vm.$emit('update:modelValue', 7)
      w.findComponent({ name: 'PollerConfigPicker' }).vm.$emit('change', 7)
      await flushPromises()
      expect(formData.pollerId).toBe(7)
    })
  })

  describe('credential profile', () => {
    it.each([
      [true, true, false],
      [false, false, true],
    ])('secure communication=%s -> required=%s, hint tooltip=%s', (secure, required, hint) => {
      const { w } = mountForm({}, { isOptedAgentServerSecureCommunication: secure })
      const fi = item(w, 'credential-profile-picker')
      expect(fi.props('rules')).toEqual({ required })
      expect(fi.props('validationLabel')).toBe('tc:agent_credential_profile')
      expect(fi.find('label').classes().includes('field-lable-required')).toBe(secure)
      expect(w.findComponent({ name: 'MTooltip' }).exists()).toBe(hint)
      if (hint)
        expect(w.text()).toContain(
          'keep_this_field_blank_for_agent_installation_with_activation_code'
        )
    })
  })

  describe('add-computer gating', () => {
    const full = {
      fetchFromDomain: true,
      domainControllerName: 'dc',
      domainName: 'd',
      userName: 'u',
      password: 'p',
    }
    it.each([
      ['all domain details and no poller', full, true],
      ['missing controller', { ...full, domainControllerName: '' }, false],
      ['missing domain', { ...full, domainName: '' }, false],
      ['missing user', { ...full, userName: '' }, false],
      ['missing password', { ...full, password: '' }, false],
      ['a poller selected', { ...full, pollerId: 3 }, false],
    ])('%s -> %s', (_, data, enabled) => {
      const { w } = mountForm(data)
      expect(
        w
          .findComponent({ name: 'AgentNetworkScanComputerSelectionComponent' })
          .props('validateAddComputer')
      ).toBe(enabled)
    })

    it('reacts as the user fills the form', async () => {
      const { w, formData } = mountForm({ ...full, password: '' })
      const comp = () => w.findComponent({ name: 'AgentNetworkScanComputerSelectionComponent' })
      expect(comp().props('validateAddComputer')).toBe(false)
      formData.password = 'secret'
      await flushPromises()
      expect(comp().props('validateAddComputer')).toBe(true)
    })
  })

  describe('credential creation', () => {
    const drawer = (w) => w.findComponent({ name: 'CredentialDrawer' })
    const pickerKey = (w) => w.findComponent({ name: 'CredentialsPicker' }).vm.$.vnode.key

    it('picker excludes cloud credential types and allows several', () => {
      const p = mountForm().w.findComponent({ name: 'CredentialsPicker' })
      expect(p.props('omittedTypes')).toEqual(['aws', 'azure', 'oauth'])
      expect(p.props('multiple')).toBe(true)
    })

    it.each([
      ['ltr', false, 'right'],
      ['rtl', true, 'left'],
    ])('drawer is pinned to the %s edge', (_, rtl, side) => {
      h.rtl.value = rtl
      expect(drawer(mountForm().w).attributes('style')).toContain(`${side}: 0`)
    })

    it('a new credential is appended to the selection and the picker remounts', async () => {
      const { w, formData } = mountForm({ credentialIds: [1] })
      const before = pickerKey(w)
      drawer(w).vm.$emit('refresh', { id: 2 })
      await flushPromises()
      expect(formData.credentialIds).toEqual([1, 2])
      expect(pickerKey(w)).not.toBe(before)
    })

    it('starts a selection when none existed', async () => {
      const { w, formData } = mountForm({ credentialIds: undefined })
      drawer(w).vm.$emit('refresh', { id: 5 })
      await flushPromises()
      expect(formData.credentialIds).toEqual([5])
    })

    it('does not duplicate an already selected credential', async () => {
      const { w, formData } = mountForm({ credentialIds: [2] })
      drawer(w).vm.$emit('refresh', { id: 2 })
      await flushPromises()
      expect(formData.credentialIds).toEqual([2])
    })

    it.each([[undefined], [null], [{}]])(
      'ignores an empty refresh payload %j but still remounts the picker',
      async (payload) => {
        const { w, formData } = mountForm({ credentialIds: [1] })
        const before = pickerKey(w)
        drawer(w).vm.$emit('refresh', payload)
        await flushPromises()
        expect(formData.credentialIds).toEqual([1])
        expect(pickerKey(w)).not.toBe(before)
      }
    )
  })

  describe('basic validation', () => {
    it.each([
      ['name-input', 'required|short_text'],
      ['description-input', 'description'],
      ['credential-ids-picker', 'required'],
    ])('%s -> %s', (id, rules) => {
      expect(item(mountForm().w, id).props('rules')).toBe(rules)
    })
  })
})
