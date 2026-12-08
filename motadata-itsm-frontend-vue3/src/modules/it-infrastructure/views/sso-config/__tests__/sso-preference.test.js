import { describe, it, expect, vi, beforeEach } from 'vitest'

vi.mock('@/composables/useI18n', () => ({
  useI18n: () => ({ t: (k) => k, tc: (k) => k, __t: (k) => k }),
}))

vi.mock('@/composables/useModules', () => ({
  useModules: () => ({
    getModuleRoute: vi.fn(() => ({ name: 'admin' })),
  }),
}))

vi.mock('../../../api/sso-config-api', () => ({
  getSsoPreferenceApi: vi.fn(() => Promise.resolve({ enforceSsoLoginOnly: false })),
  updateSsoPreferenceApi: vi.fn(() => Promise.resolve({})),
}))

import { shallowMount } from '@vue/test-utils'
import { createPinia, setActivePinia } from 'pinia'
import { nextTick } from 'vue'
import SsoPreference from '../sso-preference.vue'
import { getSsoPreferenceApi, updateSsoPreferenceApi } from '../../../api/sso-config-api'

// src/tests/setup.js already registers slot-rendering stubs for every Floto*/M*
// component plus renderStubDefaultSlot, so no local stub map is needed.
const mountPreference = () => shallowMount(SsoPreference)

const sentPayloads = []

const mountLoaded = async () => {
  const wrapper = mountPreference()
  await nextTick()
  await nextTick()
  return wrapper
}

describe('SsoPreference', () => {
  beforeEach(() => {
    setActivePinia(createPinia())
    vi.clearAllMocks()
    sentPayloads.length = 0
    getSsoPreferenceApi.mockResolvedValue({ enforceSsoLoginOnly: false })
    // updateSsoPreferenceApi receives the live reactive formData and the component
    // re-assigns it from the response, so snapshot the payload at call time.
    updateSsoPreferenceApi.mockImplementation((payload) => {
      sentPayloads.push({ ...payload })
      return Promise.resolve({})
    })
  })

  it('renders without errors', () => {
    const wrapper = mountPreference()
    expect(wrapper.exists()).toBe(true)
  })

  it('calls getSsoPreferenceApi on create', () => {
    mountPreference()
    expect(getSsoPreferenceApi).toHaveBeenCalledOnce()
  })

  it('loading is set to false after API resolves', async () => {
    const wrapper = await mountLoaded()
    expect(wrapper.vm.loading).toBe(false)
  })

  // ── defaults for an un-migrated backend ──────────────────────────────

  it('defaults ssoApplicationScope to all_users when the response omits it', async () => {
    const wrapper = await mountLoaded()
    expect(wrapper.vm.formData.ssoApplicationScope).toBe('all_users')
  })

  it('defaults excludedUsers to an empty array when the response omits it', async () => {
    const wrapper = await mountLoaded()
    expect(wrapper.vm.formData.excludedUsers).toEqual([])
  })

  it('keeps a scope supplied by the server', async () => {
    getSsoPreferenceApi.mockResolvedValue({
      enforceSsoLoginOnly: true,
      ssoApplicationScope: 'only_technicians',
      excludedUsers: [7],
    })
    const wrapper = await mountLoaded()
    expect(wrapper.vm.formData.ssoApplicationScope).toBe('only_technicians')
    expect(wrapper.vm.formData.excludedUsers).toEqual([7])
  })

  // ── scope radios visibility ──────────────────────────────────────────

  it('hides the scope radios when enforcement is off', async () => {
    const wrapper = await mountLoaded()
    expect(wrapper.vm.showScopeOptions).toBe(false)
  })

  it('shows the scope radios when enforcement is on', async () => {
    getSsoPreferenceApi.mockResolvedValue({ enforceSsoLoginOnly: true })
    const wrapper = await mountLoaded()
    expect(wrapper.vm.showScopeOptions).toBe(true)
  })

  it('offers exactly the three enforcement scopes as raw string values', async () => {
    const wrapper = await mountLoaded()
    expect(wrapper.vm.scopeOptions.map((o) => o.value)).toEqual([
      'all_users',
      'only_requesters',
      'only_technicians',
    ])
  })

  // ── exclusion picker ─────────────────────────────────────────────────

  it('hides the exclusion picker when enforcement is off', async () => {
    const wrapper = await mountLoaded()
    expect(wrapper.vm.showExcludePicker).toBe(false)
  })

  it('shows the exclusion picker when enforcement is on and a scope is set', async () => {
    getSsoPreferenceApi.mockResolvedValue({ enforceSsoLoginOnly: true })
    const wrapper = await mountLoaded()
    expect(wrapper.vm.showExcludePicker).toBe(true)
  })

  it('uses the requester picker for all_users, like 2FA', async () => {
    getSsoPreferenceApi.mockResolvedValue({
      enforceSsoLoginOnly: true,
      ssoApplicationScope: 'all_users',
    })
    const wrapper = await mountLoaded()
    expect(wrapper.vm.excludePickerComponent).toBe('FlotoRequesterPicker')
  })

  it('uses the requester picker for only_requesters', async () => {
    getSsoPreferenceApi.mockResolvedValue({
      enforceSsoLoginOnly: true,
      ssoApplicationScope: 'only_requesters',
    })
    const wrapper = await mountLoaded()
    expect(wrapper.vm.excludePickerComponent).toBe('FlotoRequesterPicker')
  })

  it('uses the technician picker for only_technicians', async () => {
    getSsoPreferenceApi.mockResolvedValue({
      enforceSsoLoginOnly: true,
      ssoApplicationScope: 'only_technicians',
    })
    const wrapper = await mountLoaded()
    expect(wrapper.vm.excludePickerComponent).toBe('FlotoTechnicianPicker')
  })

  it.each([
    ['all_users', undefined],
    ['only_requesters', { key: 'userType', value: 'requester' }],
    ['only_technicians', undefined],
  ])('filters the exclusion picker by user type per scope: %s', async (scope, filter) => {
    getSsoPreferenceApi.mockResolvedValue({
      enforceSsoLoginOnly: true,
      ssoApplicationScope: scope,
    })
    const wrapper = await mountLoaded()
    expect(wrapper.vm.excludePickerFilter).toEqual(filter)
  })

  it.each([
    ['all_users', 'exclude_user'],
    ['only_requesters', 'exclude_requester'],
    ['only_technicians', 'exclude_technician'],
  ])('labels the exclusion field per scope: %s', async (scope, key) => {
    getSsoPreferenceApi.mockResolvedValue({
      enforceSsoLoginOnly: true,
      ssoApplicationScope: scope,
    })
    const wrapper = await mountLoaded()
    expect(wrapper.vm.excludeLabelKey).toBe(key)
  })

  // ── scope change resets the selection ────────────────────────────────

  it('handleResetUsers clears the excluded users', async () => {
    getSsoPreferenceApi.mockResolvedValue({
      enforceSsoLoginOnly: true,
      ssoApplicationScope: 'only_technicians',
      excludedUsers: [1, 2, 3],
    })
    const wrapper = await mountLoaded()
    wrapper.vm.handleResetUsers()
    expect(wrapper.vm.formData.excludedUsers).toEqual([])
  })

  // ── submit payload ───────────────────────────────────────────────────

  it('handleSubmit sends ssoApplicationScope and excludedUsers', async () => {
    getSsoPreferenceApi.mockResolvedValue({
      enforceSsoLoginOnly: true,
      ssoApplicationScope: 'only_requesters',
      excludedUsers: [104, 288],
    })
    const wrapper = await mountLoaded()
    await wrapper.vm.handleSubmit()
    expect(sentPayloads[0].ssoApplicationScope).toBe('only_requesters')
    expect(sentPayloads[0].excludedUsers).toEqual([104, 288])
  })

  it('handleSubmit never sends the removed excludedTechnincians key', async () => {
    const wrapper = await mountLoaded()
    await wrapper.vm.handleSubmit()
    expect(sentPayloads[0]).not.toHaveProperty('excludedTechnincians')
  })

  it('turning enforcement off keeps the scope and exclusions in the payload', async () => {
    getSsoPreferenceApi.mockResolvedValue({
      enforceSsoLoginOnly: true,
      ssoApplicationScope: 'only_technicians',
      excludedUsers: [9],
    })
    const wrapper = await mountLoaded()
    wrapper.vm.formData.enforceSsoLoginOnly = false
    await nextTick()
    expect(wrapper.vm.formData.ssoApplicationScope).toBe('only_technicians')
    expect(wrapper.vm.formData.excludedUsers).toEqual([9])
  })

  it('a save response omitting the new fields does not blank them', async () => {
    getSsoPreferenceApi.mockResolvedValue({
      enforceSsoLoginOnly: true,
      ssoApplicationScope: 'only_technicians',
      excludedUsers: [9],
    })
    updateSsoPreferenceApi.mockImplementation(() => Promise.resolve({ enforceSsoLoginOnly: true }))
    const wrapper = await mountLoaded()
    await wrapper.vm.handleSubmit()
    await nextTick()
    expect(wrapper.vm.formData.ssoApplicationScope).toBe('only_technicians')
    expect(wrapper.vm.formData.excludedUsers).toEqual([9])
  })
})
