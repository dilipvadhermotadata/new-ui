/**
 * @testType Component
 * @covers src/modules/patch-management/components/patch-settings/installation-behaviour-drawer.vue
 * @description TFS-47564 - installation behaviour drawer: load + defaults, action/lead/interval/postpone
 * options, interval fit to the lead time, skip-or-postpone rule, save, cancel and open.
 */
import { describe, it, expect, vi, beforeEach } from 'vitest'
import { shallowMount, flushPromises } from '@vue/test-utils'

vi.mock('@/composables/useI18n', () => ({
  useI18n: () => ({
    t: (key, values) => (values ? `${key}:${values.count}` : key),
    tc: (key) => key,
  }),
}))

const SAVED = {
  inUseAction: 'prompt',
  allowSkip: false,
  allowPostpone: true,
  maxPostponeCount: 2,
  reminderLeadMinutes: 60,
  reminderIntervalMinutes: 15,
}

vi.mock('../../../patch-management-api', () => ({
  getThirdPartyApplicationSettingsApi: vi.fn(),
  updateThirdPartyApplicationSettingsApi: vi.fn(),
}))

import InstallationBehaviourDrawer from '../installation-behaviour-drawer.vue'
import {
  getThirdPartyApplicationSettingsApi,
  updateThirdPartyApplicationSettingsApi,
} from '../../../patch-management-api'

const DEFAULTS = {
  inUseAction: 'skip',
  allowSkip: true,
  allowPostpone: true,
  maxPostponeCount: 3,
  reminderLeadMinutes: 15,
  reminderIntervalMinutes: 5,
}

// The global stubs render only the default slot; the drawer's actions live in a scoped slot.
const DRAWER_STUBS = {
  FlotoDrawerForm: {
    template:
      '<div><slot name="header" /><div class="stub-subtitle"><slot name="subtitle" /></div><div class="stub-body"><slot /></div><slot name="actions" :submit="() => {}" :hide="() => {}" /></div>',
  },
}

// Settings load on open; load them directly so tests start with the drawer closed.
async function mountDrawer(options = {}) {
  const wrapper = shallowMount(InstallationBehaviourDrawer, options)
  await wrapper.vm.loadSettings()
  await flushPromises()
  return wrapper
}

describe('InstallationBehaviourDrawer Component', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    getThirdPartyApplicationSettingsApi.mockResolvedValue({ ...SAVED })
    updateThirdPartyApplicationSettingsApi.mockImplementation((data) =>
      Promise.resolve({ ...data })
    )
  })

  describe('loading', () => {
    it('does not fetch on mount', async () => {
      shallowMount(InstallationBehaviourDrawer)
      await flushPromises()
      expect(getThirdPartyApplicationSettingsApi).not.toHaveBeenCalled()
    })

    it('fetches fresh settings every time the drawer opens', async () => {
      const wrapper = shallowMount(InstallationBehaviourDrawer)
      wrapper.vm.open()
      wrapper.vm.handleCancel()
      wrapper.vm.open()
      await flushPromises()
      expect(getThirdPartyApplicationSettingsApi).toHaveBeenCalledTimes(2)
    })

    it('loads every saved value', async () => {
      const wrapper = await mountDrawer()
      expect(getThirdPartyApplicationSettingsApi).toHaveBeenCalledTimes(1)
      expect({ ...wrapper.vm.formData }).toEqual(SAVED)
    })

    it('falls back to the server seed defaults when the server returns nothing', async () => {
      getThirdPartyApplicationSettingsApi.mockResolvedValue({})
      const wrapper = await mountDrawer()
      expect({ ...wrapper.vm.formData }).toEqual(DEFAULTS)
    })

    it('keeps a saved false instead of replacing it with the default true', async () => {
      getThirdPartyApplicationSettingsApi.mockResolvedValue({
        allowSkip: false,
        allowPostpone: false,
      })
      const wrapper = await mountDrawer()
      expect(wrapper.vm.formData.allowSkip).toBe(false)
      expect(wrapper.vm.formData.allowPostpone).toBe(false)
    })

    it('replaces null values with the defaults', async () => {
      getThirdPartyApplicationSettingsApi.mockResolvedValue({
        inUseAction: null,
        maxPostponeCount: null,
      })
      const wrapper = await mountDrawer()
      expect(wrapper.vm.formData.inUseAction).toBe('skip')
      expect(wrapper.vm.formData.maxPostponeCount).toBe(3)
    })

    it('blocks saving when the settings fail to load', async () => {
      getThirdPartyApplicationSettingsApi.mockRejectedValue(new Error('load failed'))
      const wrapper = await mountDrawer({ global: { stubs: DRAWER_STUBS } })

      expect(wrapper.vm.loadFailed).toBe(true)
      expect(wrapper.vm.loading).toBe(false)
      expect(wrapper.find('#installation-behaviour-update-btn').attributes('disabled')).toBe('true')
      expect(wrapper.vm.handleSubmit()).toBeUndefined()
      expect(updateThirdPartyApplicationSettingsApi).not.toHaveBeenCalled()
    })

    it('allows saving again once a reopen loads successfully', async () => {
      getThirdPartyApplicationSettingsApi.mockRejectedValueOnce(new Error('load failed'))
      const wrapper = await mountDrawer({ global: { stubs: DRAWER_STUBS } })
      expect(wrapper.vm.loadFailed).toBe(true)

      wrapper.vm.open()
      await flushPromises()

      expect(wrapper.vm.loadFailed).toBe(false)
      expect(wrapper.vm.formData).toEqual(SAVED)
      expect(wrapper.find('#installation-behaviour-update-btn').attributes('disabled')).toBe(
        'false'
      )
    })
  })

  describe('options', () => {
    it('offers the three behaviours in order with their label and description keys', async () => {
      const wrapper = await mountDrawer()
      expect(wrapper.vm.actionOptions).toEqual([
        {
          key: 'force',
          text: 'application_in_use_force_label',
          description: 'application_in_use_force_description',
        },
        {
          key: 'skip',
          text: 'application_in_use_skip_label',
          description: 'application_in_use_skip_description',
        },
        {
          key: 'prompt',
          text: 'application_in_use_prompt_label',
          description: 'application_in_use_prompt_description',
        },
      ])
    })

    it('offers 5/15/30 minutes and 1/4 hours as lead times', async () => {
      const wrapper = await mountDrawer()
      expect(wrapper.vm.leadOptions).toEqual([
        { key: 5, text: 'minutes_count:5' },
        { key: 15, text: 'minutes_count:15' },
        { key: 30, text: 'minutes_count:30' },
        { key: 60, text: 'hours_count:1' },
        { key: 240, text: 'hours_count:4' },
      ])
    })

    it('offers 1 to 5 postpones', async () => {
      const wrapper = await mountDrawer()
      expect(wrapper.vm.maxPostponeCountOptions.map((option) => option.key)).toEqual([
        1, 2, 3, 4, 5,
      ])
      expect(wrapper.vm.maxPostponeCountOptions[0].text).toBe('1')
    })

    it.each([
      [5, [5]],
      [15, [5, 10, 15]],
      [30, [5, 10, 15, 30]],
      [60, [5, 10, 15, 30]],
      [240, [5, 10, 15, 30]],
    ])('a %i minute lead time offers intervals %j', async (lead, intervals) => {
      const wrapper = await mountDrawer()
      wrapper.vm.formData.reminderLeadMinutes = lead
      await flushPromises()
      expect(wrapper.vm.intervalOptions.map((option) => option.key)).toEqual(intervals)
      expect(wrapper.vm.intervalOptions[0].text).toBe('minutes_count:5')
    })
  })

  describe('interval fit', () => {
    it.each([
      [30, 5, 5],
      [30, 15, 15],
      [10, 30, 10],
      [15, 15, 15],
    ])('interval %i with the lead set to %i becomes %i', async (interval, lead, expected) => {
      const wrapper = await mountDrawer()
      wrapper.vm.formData.reminderIntervalMinutes = interval
      await flushPromises()
      wrapper.vm.formData.reminderLeadMinutes = lead
      await flushPromises()
      expect(wrapper.vm.formData.reminderIntervalMinutes).toBe(expected)
    })
  })

  describe('skip or postpone rule', () => {
    it.each([
      ['prompt', false, false, true],
      ['prompt', true, false, false],
      ['prompt', false, true, false],
      ['prompt', true, true, false],
      ['force', false, false, false],
      ['skip', false, false, false],
    ])(
      '%s with skip=%s postpone=%s blocks the save: %s',
      async (action, skip, postpone, blocked) => {
        const wrapper = await mountDrawer()
        Object.assign(wrapper.vm.formData, {
          inUseAction: action,
          allowSkip: skip,
          allowPostpone: postpone,
        })
        await flushPromises()
        expect(wrapper.vm.hasNoUserResponse).toBe(blocked)
      }
    )

    it('does not save when the user would have no way to respond', async () => {
      const wrapper = await mountDrawer()
      wrapper.vm.formData.allowPostpone = false
      await flushPromises()
      expect(wrapper.vm.handleSubmit()).toBeUndefined()
      expect(updateThirdPartyApplicationSettingsApi).not.toHaveBeenCalled()
    })
  })

  describe('save', () => {
    it('sends the whole form, applies the response and closes the drawer', async () => {
      updateThirdPartyApplicationSettingsApi.mockResolvedValue({ ...SAVED, inUseAction: 'force' })
      const wrapper = await mountDrawer()
      wrapper.vm.isDrawerOpen = true
      wrapper.vm.formData.inUseAction = 'force'

      const pending = wrapper.vm.handleSubmit()
      expect(wrapper.vm.processing).toBe(true)
      await pending

      expect(updateThirdPartyApplicationSettingsApi).toHaveBeenCalledWith(
        expect.objectContaining({ ...SAVED, inUseAction: 'force' })
      )
      expect(wrapper.vm.formData.inUseAction).toBe('force')
      expect(wrapper.vm.isDrawerOpen).toBe(false)
      expect(wrapper.vm.processing).toBe(false)
    })

    it('keeps the drawer open and clears the spinner when the save fails', async () => {
      updateThirdPartyApplicationSettingsApi.mockRejectedValue(new Error('rejected'))
      const wrapper = await mountDrawer()
      wrapper.vm.isDrawerOpen = true

      await expect(wrapper.vm.handleSubmit()).rejects.toThrow('rejected')

      expect(wrapper.vm.isDrawerOpen).toBe(true)
      expect(wrapper.vm.processing).toBe(false)
    })

    it('cancel restores the last saved values after a successful save', async () => {
      updateThirdPartyApplicationSettingsApi.mockResolvedValue({ ...SAVED, maxPostponeCount: 5 })
      const wrapper = await mountDrawer()
      await wrapper.vm.handleSubmit()
      wrapper.vm.formData.maxPostponeCount = 1

      wrapper.vm.handleCancel()

      expect(wrapper.vm.formData.maxPostponeCount).toBe(5)
    })
  })

  describe('open and cancel', () => {
    // AIU_001: the drawer must open within 300 ms, so open() must not wait on a timer.
    it('opens the drawer straight away on click', async () => {
      const wrapper = await mountDrawer()
      wrapper.vm.open()
      expect(wrapper.vm.isDrawerOpen).toBe(true)
    })

    it('shows the loader while the settings are fetched', async () => {
      let resolve
      getThirdPartyApplicationSettingsApi.mockReturnValue(new Promise((r) => (resolve = r)))
      const wrapper = shallowMount(InstallationBehaviourDrawer)
      const pending = wrapper.vm.loadSettings()
      expect(wrapper.vm.loading).toBe(true)
      resolve({ ...SAVED })
      await pending
      expect(wrapper.vm.loading).toBe(false)
    })

    it('cancel closes the drawer and throws away unsaved edits', async () => {
      const wrapper = await mountDrawer()
      wrapper.vm.isDrawerOpen = true
      Object.assign(wrapper.vm.formData, {
        inUseAction: 'force',
        allowSkip: true,
        maxPostponeCount: 5,
      })

      wrapper.vm.handleCancel()

      expect(wrapper.vm.isDrawerOpen).toBe(false)
      expect({ ...wrapper.vm.formData }).toEqual(SAVED)
    })
  })

  describe('rendering', () => {
    it('shows the skip/postpone options and reminder timing only for prompt', async () => {
      const wrapper = await mountDrawer({ global: { stubs: DRAWER_STUBS } })
      expect(wrapper.find('#allow-skip-checkbox').exists()).toBe(true)
      expect(wrapper.find('#reminder-lead-picker').exists()).toBe(true)

      wrapper.vm.formData.inUseAction = 'skip'
      await flushPromises()

      expect(wrapper.find('#allow-skip-checkbox').exists()).toBe(false)
      expect(wrapper.find('#reminder-interval-picker').exists()).toBe(false)
    })

    it('updates the form from the checkboxes', async () => {
      const wrapper = await mountDrawer({ global: { stubs: DRAWER_STUBS } })
      const [skip, postpone] = wrapper.findAllComponents({ name: 'MCheckbox' })

      skip.vm.$emit('change', true)
      postpone.vm.$emit('change', false)

      expect(wrapper.vm.formData.allowSkip).toBe(true)
      expect(wrapper.vm.formData.allowPostpone).toBe(false)
    })

    it('disables the postpone count while postpone is off', async () => {
      const wrapper = await mountDrawer({ global: { stubs: DRAWER_STUBS } })
      expect(wrapper.find('#max-postpone-count-picker').attributes('disabled')).toBe('false')

      wrapper.vm.formData.allowPostpone = false
      await flushPromises()

      expect(wrapper.find('#max-postpone-count-picker').attributes('disabled')).toBe('true')
    })

    it('shows the error and disables Update when both skip and postpone are off', async () => {
      const wrapper = await mountDrawer({ global: { stubs: DRAWER_STUBS } })
      expect(wrapper.find('#no-user-response-error').exists()).toBe(false)
      expect(wrapper.find('#installation-behaviour-update-btn').attributes('disabled')).toBe(
        'false'
      )

      wrapper.vm.formData.allowPostpone = false
      await flushPromises()

      expect(wrapper.find('#no-user-response-error').exists()).toBe(true)
      expect(wrapper.find('#installation-behaviour-update-btn').attributes('disabled')).toBe('true')
    })

    it('renders the description as the subtitle and both drawer actions', async () => {
      const wrapper = await mountDrawer({ global: { stubs: DRAWER_STUBS } })
      expect(wrapper.find('#installation-behaviour-cancel-btn').exists()).toBe(true)
      expect(wrapper.find('#installation-behaviour-update-btn').exists()).toBe(true)
      expect(wrapper.find('.stub-subtitle').text()).toBe('installation_behaviour_description')
      expect(wrapper.find('.stub-body').text()).not.toContain('installation_behaviour_description')
    })
  })
})
