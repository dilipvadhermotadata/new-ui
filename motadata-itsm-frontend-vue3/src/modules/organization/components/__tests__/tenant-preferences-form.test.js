import { describe, it, expect, vi, beforeEach } from 'vitest'
import { shallowMount, flushPromises } from '@vue/test-utils'
import { createPinia, setActivePinia } from 'pinia'

vi.mock('@/composables/useI18n', () => ({
  useI18n: () => ({ t: (k) => k, tc: (k) => k, __t: (k) => k, __tc: (k) => k }),
}))
vi.mock('@/composables/useModules', () => ({
  useModules: () => ({ getModuleRoute: vi.fn(() => '/admin') }),
}))
vi.mock('@constants', () => ({
  default: {
    ASSET: 'asset',
    CMDB: 'cmdb',
    REQUEST: 'request',
    PROBLEM: 'problem',
    CHANGE: 'change',
    RELEASE: 'release',
    PURCHASE: 'purchase',
  },
}))
vi.mock('@/state/license/helpers', async () => {
  const { ref } = await import('vue')
  return {
    useLicenseComputed: () => ({
      availableModules: ref(['asset', 'cmdb', 'request', 'problem']),
    }),
  }
})
vi.mock('@/state/preference/helpers', () => ({
  usePreferenceMethods: () => ({ fetchTenantPreferences: vi.fn() }),
}))
vi.mock('@components/data-picker/proxy-server-picker.vue', () => ({
  default: { template: '<div />', name: 'ProxyServerPicker' },
}))
vi.mock('@components/comfirm-switch.vue', () => ({
  default: { template: '<div />', name: 'ConfirmSwitch' },
}))
vi.mock('@/state/status/helpers', () => ({
  useStatusMethods: () => ({ fetchStatus: vi.fn() }),
}))

const mockGetTenantPrefrencesApi = vi
  .fn()
  .mockResolvedValue({ sendUserActivationMail: true, baseUrl: 'http://example.com' })
const mockUpdateTenantPrefrencesApi = vi.fn().mockResolvedValue({ sendUserActivationMail: true })

vi.mock('../../tenant-prefrences-api', () => ({
  getTenantPrefrencesApi: (...a) => mockGetTenantPrefrencesApi(...a),
  updateTenantPrefrencesApi: (...a) => mockUpdateTenantPrefrencesApi(...a),
}))

import TenantPrefrencesForm from '../tenant-preferences-form.vue'

function mount(props = {}) {
  return shallowMount(TenantPrefrencesForm, {
    props: {
      type: 'user_preference',
      availableFields: ['sendUserActivationMail'],
      ...props,
    },
  })
}

const allFields = [
  'sendUserActivationMail',
  'allowTechnicianToChangeDoNotDisturb',
  'autoAskForApproval',
  'ciAutoAskApproval',
  'baseUrl',
  'maxFileSizeAllowed',
  'enableApplicatonAccessibility',
  'enableMobilePushNotification',
  'saveRepliesConversationInDraft',
  'allowBiometricAuthentication',
  'excludeUsersFromIpRistriction',
  'enableEmailToRequestForGuestUser',
  'recipientTypeForRequestCcUser',
  'useReplyToEmailAddressToCreateRequester',
  'useOriginalSenderAsRequester',
  'allowUserToSelectFromEmail',
  'allowEmailToTicketWhenEmailIsAddedInCC',
  'allowEmailToTicketWhenEmailIsAddedInBCC',
  'closedRequestAction',
  'reopenRequestGracePeriodDays',
  'emailReplyPreference',
  'enableAssignmentRule',
  'thresholdLeaveBalance',
  'gdprCompliance',
  'fileExtensionAccessMode',
  'fileExtensionNames',
  'mimeTypeAccessMode',
  'mimeTypeNames',
  'enableFileXssValidation',
  'attachmentURLExpiryTimeInterval',
]

const slotStubs = {
  FlotoForm: {
    name: 'FlotoForm',
    template: '<form><slot /><slot name="submit" /></form>',
  },
  FlotoFormItem: {
    name: 'FlotoFormItem',
    template: '<div><slot name="label" /><slot /></div>',
  },
  MTooltip: {
    name: 'MTooltip',
    template: '<div><slot name="trigger" /><slot /></div>',
  },
  ConfirmSwitch: {
    name: 'ConfirmSwitch',
    template: '<div><slot name="icon" /></div>',
  },
}

const byId = (wrapper, name, id) =>
  wrapper.findAllComponents({ name }).find((c) => c.attributes('id') === id)

async function mountForm(availableFields, apiData) {
  if (apiData) {
    mockGetTenantPrefrencesApi.mockResolvedValueOnce(apiData)
  }
  const wrapper = shallowMount(TenantPrefrencesForm, {
    props: { type: 'user_preference', availableFields },
    global: { stubs: slotStubs },
  })
  await flushPromises()
  return wrapper
}

const fullApiData = {
  enableMobilePushNotification: true,
  closedRequestAction: 'reopen_and_add_replay_to_request',
  enableAssignmentRule: true,
  fileExtensionAccessMode: 'allow',
  mimeTypeAccessMode: 'block',
  gdprCompliance: false,
}

const mountFull = () => mountForm(allFields, fullApiData)

// What the form would send to the server: the observable view of its internal form state.
async function submitForm(wrapper, response = {}) {
  let sent
  mockUpdateTenantPrefrencesApi.mockImplementationOnce((data) => {
    sent = JSON.parse(JSON.stringify(data))
    return Promise.resolve(response)
  })
  wrapper.findComponent({ name: 'FlotoForm' }).vm.$emit('submit')
  await flushPromises()
  return sent
}

describe('TenantPrefrencesForm component', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    setActivePinia(createPinia())
  })

  describe('enableEmailToRequest removal', () => {
    it('renders nothing for the removed enableEmailToRequest field', () => {
      const wrapper = mount({ availableFields: ['enableEmailToRequest'] })
      expect(wrapper.find('#enable-email-to-ticket').exists()).toBe(false)
    })

    it('guest switch renders enabled without a master switch', () => {
      const wrapper = mount({ availableFields: ['enableEmailToRequestForGuestUser'] })
      const item = wrapper.find('#enable-email-to-ticket')
      expect(item.exists()).toBe(true)
      expect(item.findComponent({ name: 'MSwitch' }).attributes()).not.toHaveProperty('disabled')
    })
  })

  it('renders without errors', () => {
    expect(mount().exists()).toBe(true)
  })

  it('calls getTenantPrefrencesApi on setup', async () => {
    mount()
    await new Promise((r) => setTimeout(r, 0))
    expect(mockGetTenantPrefrencesApi).toHaveBeenCalled()
  })

  it('stops showing the loader once data is loaded', async () => {
    const wrapper = mount()
    const loader = () => wrapper.findComponent({ name: 'FlotoContentLoader' })
    expect(loader().vm.$attrs.loading).toBe(true)
    await flushPromises()
    expect(loader().vm.$attrs.loading).toBe(false)
  })

  it('submitting the form calls updateTenantPrefrencesApi', async () => {
    const wrapper = await mountForm(['sendUserActivationMail'])
    await submitForm(wrapper)
    expect(mockUpdateTenantPrefrencesApi).toHaveBeenCalledWith(
      expect.any(Object),
      'user_preference'
    )
  })

  it.each([
    ['asset', ['autoAskForApproval'], '#auto-ask-approval'],
    ['cmdb', ['ciAutoAskApproval'], '#ci-auto-ask-approval'],
    ['supported', ['saveRepliesConversationInDraft'], '#save-replies-conversation-in-draft'],
    [
      'request',
      ['recipientTypeForRequestCcUser'],
      '#recipient_type_considered_as_cc_user_for_requests',
    ],
  ])('shows the %s-module fields when the module is licensed', async (_name, fields, selector) => {
    const wrapper = await mountForm(fields)
    expect(wrapper.find(selector).exists()).toBe(true)
  })

  it('offers three closed-request actions', async () => {
    const wrapper = await mountFull()
    const opts = wrapper.find('#closed-request-rction').findComponent({ name: 'MRadioGroup' }).vm
      .$attrs.options
    expect(opts).toHaveLength(3)
    expect(opts[0]).toHaveProperty('value')
    expect(opts[0]).toHaveProperty('text')
  })

  it('offers two email reply preferences', async () => {
    const wrapper = await mountFull()
    const opts = wrapper.find('#email-reply-preference').findComponent({ name: 'MRadioGroup' }).vm
      .$attrs.options
    expect(opts).toHaveLength(2)
    expect(opts[0]).toHaveProperty('value')
  })

  it.each([
    ['days', 30],
    ['hours', 12],
  ])('limits the attachment expiry interval for unit %s to %i', async (unit, max) => {
    const wrapper = await mountFull()
    const picker = wrapper.findComponent({ name: 'FlotoEstimatedTimePicker' })
    picker.vm.$emit('update:timeUnit', unit)
    await wrapper.vm.$nextTick()
    expect(picker.vm.$attrs.max).toBe(max)
  })

  it('lowercases saved file extensions', async () => {
    const wrapper = await mountForm(allFields, {
      ...fullApiData,
      fileExtensionNames: ['PDF', 'DOC', 'TXT'],
    })
    const pickers = wrapper.findAllComponents({ name: 'FlotoTagsPicker' })
    expect(pickers[0].vm.$attrs.modelValue).toEqual(['pdf', 'doc', 'txt'])
  })

  it('lowercases entered file extensions', async () => {
    const wrapper = await mountFull()
    wrapper
      .findAllComponents({ name: 'FlotoTagsPicker' })[0]
      .vm.$emit('update:modelValue', ['JPG', 'PNG'])
    expect((await submitForm(wrapper)).fileExtensionNames).toEqual(['jpg', 'png'])
  })

  it.each([[undefined], [null]])('shows no file extensions when saved as %s', async (saved) => {
    const wrapper = await mountForm(allFields, { ...fullApiData, fileExtensionNames: saved })
    expect(wrapper.findAllComponents({ name: 'FlotoTagsPicker' })[0].vm.$attrs.modelValue).toEqual(
      []
    )
  })

  it('lowercases saved mime types', async () => {
    const wrapper = await mountForm(allFields, {
      ...fullApiData,
      mimeTypeNames: ['Application/PDF'],
    })
    const pickers = wrapper.findAllComponents({ name: 'FlotoTagsPicker' })
    expect(pickers[1].vm.$attrs.modelValue).toEqual(['application/pdf'])
  })

  it('lowercases entered mime types', async () => {
    const wrapper = await mountFull()
    wrapper
      .findAllComponents({ name: 'FlotoTagsPicker' })[1]
      .vm.$emit('update:modelValue', ['IMAGE/JPEG'])
    expect((await submitForm(wrapper)).mimeTypeNames).toEqual(['image/jpeg'])
  })

  it('shows no mime types when none are saved', async () => {
    const wrapper = await mountFull()
    expect(wrapper.findAllComponents({ name: 'FlotoTagsPicker' })[1].vm.$attrs.modelValue).toEqual(
      []
    )
  })

  it('changing the extension access mode resets the extension list', async () => {
    const wrapper = await mountForm(allFields, { ...fullApiData, fileExtensionNames: ['pdf'] })
    wrapper.find('#file-extension').findComponent({ name: 'MRadioGroup' }).vm.$emit('change')
    expect((await submitForm(wrapper)).fileExtensionNames).toEqual([])
  })

  it('changing the mime access mode resets the mime type list', async () => {
    const wrapper = await mountForm(allFields, {
      ...fullApiData,
      mimeTypeNames: ['application/pdf'],
    })
    wrapper.find('#mime-type-access-mode').findComponent({ name: 'MRadioGroup' }).vm.$emit('change')
    expect((await submitForm(wrapper)).mimeTypeNames).toEqual([])
  })

  it('shows the update button as loading while a submit is in progress', async () => {
    const wrapper = await mountFull()
    let finish
    mockUpdateTenantPrefrencesApi.mockImplementationOnce(
      () => new Promise((resolve) => (finish = resolve))
    )
    wrapper.findComponent({ name: 'FlotoForm' }).vm.$emit('submit')
    await wrapper.vm.$nextTick()
    expect(wrapper.find('#update-btn').attributes('loading')).toBe('true')
    finish({})
    await flushPromises()
    expect(wrapper.find('#update-btn').attributes('loading')).toBe('false')
  })

  it('reloads the preferences when the update fails', async () => {
    mockUpdateTenantPrefrencesApi.mockRejectedValueOnce(new Error('fail'))
    const wrapper = await mountForm(['sendUserActivationMail'])
    const callsBefore = mockGetTenantPrefrencesApi.mock.calls.length
    wrapper.findComponent({ name: 'FlotoForm' }).vm.$emit('submit')
    await flushPromises()
    expect(mockGetTenantPrefrencesApi.mock.calls.length).toBeGreaterThan(callsBefore)
  })

  it('initializes the form with data from the API', async () => {
    const wrapper = await mountForm(['sendUserActivationMail', 'baseUrl'])
    expect(await submitForm(wrapper)).toMatchObject({
      sendUserActivationMail: true,
      baseUrl: 'http://example.com',
    })
  })

  it('renders with broad availableFields list', async () => {
    const wrapper = mount({
      availableFields: [
        'allowBiometricAuthentication',
        'allowEmailToTicketWhenEmailIsAddedInBCC',
        'allowEmailToTicketWhenEmailIsAddedInCC',
        'allowTechnicianToChangeDoNotDisturb',
        'allowUserToSelectFromEmail',
        'attachmentURLExpiryTimeInterval',
        'autoAskForApproval',
        'baseUrl',
        'ciAutoAskApproval',
        'closedRequestAction',
        'emailReplyPreference',
        'enableApplicatonAccessibility',
        'enableAssignmentRule',
        'enableEmailToRequestForGuestUser',
        'enableFileXssValidation',
        'enableMobilePushNotification',
        'excludeUsersFromIpRistriction',
        'fileExtensionAccessMode',
        'fileExtensionNames',
        'gdprCompliance',
        'maxFileSizeAllowed',
        'mimeTypeAccessMode',
        'mimeTypeNames',
        'recipientTypeForRequestCcUser',
        'reopenRequestGracePeriodDays',
        'saveRepliesConversationInDraft',
        'sendUserActivationMail',
        'thresholdLeaveBalance',
        'useOriginalSenderAsRequester',
        'useReplyToEmailAddressToCreateRequester',
      ],
    })
    await new Promise((r) => setTimeout(r, 0))
    expect(wrapper.exists()).toBe(true)
  })

  it('locks the gdpr switch once the saved preferences have it on', async () => {
    const wrapper = await mountForm(allFields, { ...fullApiData, gdprCompliance: true })
    expect(wrapper.findComponent({ name: 'ConfirmSwitch' }).vm.$attrs.disabled).toBe(true)
  })

  describe('full field rendering and interactions', () => {
    it.each([
      ['#send-mail-to-guest-users', 'sendUserActivationMail'],
      ['#allow-do-not-disturb', 'allowTechnicianToChangeDoNotDisturb'],
      ['#auto-ask-approval', 'autoAskForApproval'],
      ['#ci-auto-ask-approval', 'ciAutoAskApproval'],
      ['#enable-applcation-accessibility', 'enableApplicatonAccessibility'],
      ['#enable-mobile-push-notification', 'enableMobilePushNotification'],
      ['#save-replies-conversation-in-draft', 'saveRepliesConversationInDraft'],
      ['#allow-biometric-authentication', 'allowBiometricAuthentication'],
      ['#use-reply-to-address-to-create-user', 'useReplyToEmailAddressToCreateRequester'],
      [
        '#for-forwarded-emails-by-technicians-consider-original-sender-as-requester',
        'useOriginalSenderAsRequester',
      ],
      ['#allow-user-to-select-form-email', 'allowUserToSelectFromEmail'],
      [
        '#allow-email-to-ticket-when-incoming-address-is-added-in-cc',
        'allowEmailToTicketWhenEmailIsAddedInCC',
      ],
      [
        '#allow-email-to-ticket-when-incoming-address-is-added-in-bcc',
        'allowEmailToTicketWhenEmailIsAddedInBCC',
      ],
      ['#enable-assignment-rule', 'enableAssignmentRule'],
      ['#enable-xss-file-validation', 'enableFileXssValidation'],
    ])('switch in %s writes %s into formData', async (selector, field) => {
      const wrapper = await mountFull()
      const sw = wrapper.find(selector).findComponent({ name: 'MSwitch' })
      expect(sw.exists()).toBe(true)
      sw.vm.$emit('change', false)
      expect((await submitForm(wrapper))[field]).toBe(false)
      sw.vm.$emit('change', true)
      expect((await submitForm(wrapper))[field]).toBe(true)
    })

    it('hides approval and request-only switches when modules are unavailable', async () => {
      const wrapper = await mountForm(['enableMobilePushNotification'])
      expect(wrapper.find('#auto-ask-approval').exists()).toBe(false)
      expect(wrapper.find('#enable-mobile-push-notification').exists()).toBe(true)
    })

    it('shows the proxy server picker only when mobile push is enabled and binds it', async () => {
      const wrapper = await mountFull()
      const picker = wrapper
        .find('#proxy-server-picker')
        .findComponent({ name: 'ProxyServerPicker' })
      expect(picker.exists()).toBe(true)
      picker.vm.$emit('update:modelValue', 42)
      expect((await submitForm(wrapper)).mobilePushNotificationProxyConfigId).toBe(42)
      wrapper
        .find('#enable-mobile-push-notification')
        .findComponent({ name: 'MSwitch' })
        .vm.$emit('change', false)
      await wrapper.vm.$nextTick()
      expect(wrapper.find('#proxy-server-picker').exists()).toBe(false)
    })

    it('updates form data from text, number and picker children', async () => {
      const wrapper = await mountFull()
      byId(wrapper, 'FlotoFormItem', 'base-url-input').vm.$emit('update:modelValue', 'https://x.io')
      byId(wrapper, 'FlotoFormItem', 'max-size-allowed-input').vm.$emit('update:modelValue', 20)
      wrapper
        .find('#exclude-users-from-ip-address-restriction')
        .findComponent({ name: 'FlotoRequesterPicker' })
        .vm.$emit('update:modelValue', [1, 2])
      wrapper
        .find('#recipient_type_considered_as_cc_user_for_requests')
        .findComponent({ name: 'FlotoDropdownPicker' })
        .vm.$emit('update:modelValue', ['To User'])
      wrapper
        .find('#closed-request-rction')
        .findComponent({ name: 'MRadioGroup' })
        .vm.$emit('update:modelValue', 'create_new_request')
      wrapper
        .find('#email-reply-preference')
        .findComponent({ name: 'MRadioGroup' })
        .vm.$emit('update:modelValue', 'add_reply_mail_as_reply')
      expect(await submitForm(wrapper)).toMatchObject({
        baseUrl: 'https://x.io',
        maxFileSizeAllowed: 20,
        excludeUsersFromIpRistriction: [1, 2],
        recipientTypeForRequestCcUser: ['To User'],
        closedRequestAction: 'create_new_request',
        emailReplyPreference: 'add_reply_mail_as_reply',
      })
    })

    it('shows grace period only while closedRequestAction reopens, and binds it', async () => {
      const wrapper = await mountFull()
      expect(wrapper.find('#grace-period-input').exists()).toBe(true)
      wrapper.findComponent({ name: 'MInputNumber' }).vm.$emit('update:modelValue', 7)
      expect((await submitForm(wrapper)).reopenRequestGracePeriodDays).toBe(7)
      wrapper
        .find('#closed-request-rction')
        .findComponent({ name: 'MRadioGroup' })
        .vm.$emit('update:modelValue', 'create_new_request')
      await wrapper.vm.$nextTick()
      expect(wrapper.find('#grace-period-input').exists()).toBe(false)
    })

    it('binds the leave threshold and gdpr switch and renders their slots', async () => {
      const wrapper = await mountFull()
      byId(wrapper, 'MInputNumber', 'thresbold-leave-balance-input').vm.$emit(
        'update:modelValue',
        5
      )
      expect(wrapper.html()).toContain('threshold_leave_balance_info')
      wrapper.findComponent({ name: 'ConfirmSwitch' }).vm.$emit('update:modelValue', true)
      expect(await submitForm(wrapper)).toMatchObject({
        thresholdLeaveBalance: 5,
        gdprCompliance: true,
      })
    })

    it('radio change for extension and mime modes clears the matching name list', async () => {
      const wrapper = await mountForm(allFields, {
        ...fullApiData,
        fileExtensionNames: ['pdf'],
        mimeTypeNames: ['image/png'],
      })
      wrapper.find('#file-extension').findComponent({ name: 'MRadioGroup' }).vm.$emit('change')
      expect(await submitForm(wrapper)).toMatchObject({
        fileExtensionNames: [],
        mimeTypeNames: ['image/png'],
      })
      wrapper
        .find('#mime-type-access-mode')
        .findComponent({ name: 'MRadioGroup' })
        .vm.$emit('change')
      expect((await submitForm(wrapper)).mimeTypeNames).toEqual([])
    })

    it('tag pickers lowercase and store the entered values', async () => {
      const wrapper = await mountFull()
      const pickers = wrapper.findAllComponents({ name: 'FlotoTagsPicker' })
      expect(pickers).toHaveLength(2)
      pickers[0].vm.$emit('update:modelValue', ['EXE'])
      pickers[1].vm.$emit('update:modelValue', ['Text/HTML'])
      expect(await submitForm(wrapper)).toMatchObject({
        fileExtensionNames: ['exe'],
        mimeTypeNames: ['text/html'],
      })
    })

    it('binds the attachment expiry interval and unit, adjusting the max', async () => {
      const wrapper = await mountFull()
      const picker = wrapper.findComponent({ name: 'FlotoEstimatedTimePicker' })
      picker.vm.$emit('update:modelValue', 3)
      picker.vm.$emit('update:timeUnit', 'days')
      await wrapper.vm.$nextTick()
      expect(picker.vm.$attrs.max).toBe(30)
      expect(await submitForm(wrapper)).toMatchObject({
        attachmentURLExpiryTimeInterval: 3,
        attachmentURLExpiryTimeUnit: 'days',
      })
    })

    it('submit event from the form calls the update api and refreshes state', async () => {
      const wrapper = await mountFull()
      await submitForm(wrapper, { baseUrl: 'saved', gdprCompliance: true })
      expect(mockUpdateTenantPrefrencesApi).toHaveBeenCalledWith(
        expect.objectContaining({ enableAssignmentRule: true }),
        'user_preference'
      )
      expect(wrapper.findComponent({ name: 'ConfirmSwitch' }).vm.$attrs.disabled).toBe(true)
      expect((await submitForm(wrapper)).baseUrl).toBe('saved')
    })

    it('renders the submit slot with update and cancel controls', async () => {
      const wrapper = await mountFull()
      expect(wrapper.find('#update-btn').exists()).toBe(true)
      expect(wrapper.find('#cancel-btn').exists()).toBe(true)
    })
  })
})
