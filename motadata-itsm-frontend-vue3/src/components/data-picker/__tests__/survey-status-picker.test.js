import { describe, it, expect, vi, beforeEach } from 'vitest'
import { shallowMount } from '@vue/test-utils'

vi.mock('@/constants', () => ({
  default: {
    USER_SURVEY: 'USER_SURVEY',
    USER_SURVEY_SCHEDULE: 'USER_SURVEY_SCHEDULE',
  },
}))

import SurveyStatusPicker from '../survey-status-picker.vue'

const DropdownStub = {
  name: 'FlotoDropdownPicker',
  props: ['options', 'disabled', 'multiple'],
  emits: ['change'],
  template: '<div class="stub-FlotoDropdownPicker" />',
}

const factory = (props = {}, attrs = {}) =>
  shallowMount(SurveyStatusPicker, {
    props,
    attrs,
    global: { stubs: { FlotoDropdownPicker: DropdownStub } },
  })

const dropdownOf = (w) => w.findComponent(DropdownStub)

describe('FlotoSurveyStatusPicker', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    // The component assigns to props.moduleName on setup, which Vue rejects as a
    // readonly write. Silenced so the warning does not drown the test output.
    vi.spyOn(console, 'warn').mockImplementation(() => {})
  })

  describe('rendering', () => {
    it('mounts without error', () => {
      expect(factory().exists()).toBe(true)
    })

    it('is named FlotoSurveyStatusPicker', () => {
      expect(SurveyStatusPicker.name).toBe('FlotoSurveyStatusPicker')
    })

    it('renders a dropdown picker', () => {
      expect(dropdownOf(factory()).exists()).toBe(true)
    })
  })

  describe('survey status options', () => {
    it('offers the six survey statuses by default', () => {
      expect(
        dropdownOf(factory())
          .props('options')
          .map((o) => o.key)
      ).toEqual(['design', 'readytolaunch', 'live', 'expired', 'closed', 'cancelled'])
    })

    it('gives every option a matching id and key', () => {
      dropdownOf(factory())
        .props('options')
        .forEach((o) => expect(o.id).toBe(o.key))
    })

    it('labels the options with translation keys', () => {
      expect(
        dropdownOf(factory())
          .props('options')
          .map((o) => o.text)
      ).toEqual(['design', 'ready_to_launch', 'live', 'expired', 'closed', 'cancelled'])
    })

    it('uses the survey statuses for an explicit USER_SURVEY module', () => {
      expect(dropdownOf(factory({ moduleName: 'USER_SURVEY' })).props('options')).toHaveLength(6)
    })

    it('falls back to the survey statuses for an unknown module', () => {
      expect(dropdownOf(factory({ moduleName: 'nonsense' })).props('options')).toHaveLength(6)
    })
  })

  describe('survey schedule status options', () => {
    it('offers only design and launched', () => {
      const options = dropdownOf(factory({ moduleName: 'USER_SURVEY_SCHEDULE' })).props('options')
      expect(options.map((o) => o.key)).toEqual(['design', 'launched'])
      expect(options.map((o) => o.text)).toEqual(['design', 'launched'])
    })

    it('swaps the option set when the module changes', async () => {
      const wrapper = factory({ moduleName: 'USER_SURVEY' })
      expect(dropdownOf(wrapper).props('options')).toHaveLength(6)
      await wrapper.setProps({ moduleName: 'USER_SURVEY_SCHEDULE' })
      expect(dropdownOf(wrapper).props('options')).toHaveLength(2)
    })
  })

  describe('option isolation', () => {
    it('hands out a deep clone so a consumer cannot mutate the source list', () => {
      const options = dropdownOf(factory()).props('options')
      options[0].text = 'mutated'
      expect(dropdownOf(factory()).props('options')[0].text).toBe('design')
    })
  })

  describe('attribute forwarding', () => {
    it('passes disabled and multiple down from attrs', () => {
      const d = dropdownOf(factory({}, { disabled: true, multiple: true }))
      expect(d.props('disabled')).toBe(true)
      expect(d.props('multiple')).toBe(true)
    })
  })

  describe('events', () => {
    it('re-emits change from the dropdown', async () => {
      const wrapper = factory()
      dropdownOf(wrapper).vm.$emit('change', 'live')
      await wrapper.vm.$nextTick()
      expect(wrapper.emitted('change')[0]).toEqual(['live'])
    })

    it('emits change exactly once, not twice via the listeners passthrough', async () => {
      const wrapper = factory()
      dropdownOf(wrapper).vm.$emit('change', 'live')
      await wrapper.vm.$nextTick()
      expect(wrapper.emitted('change')).toHaveLength(1)
    })
  })

  describe('the moduleName default', () => {
    // KNOWN SOURCE BUG: setup does `props.moduleName = constants.USER_SURVEY`
    // when moduleName is empty. Props are readonly in <script setup>, so Vue
    // refuses the write and the prop stays ''. The picker still shows the survey
    // statuses only because '' !== USER_SURVEY_SCHEDULE takes the same branch --
    // the assignment is dead code, not a working default.
    it('leaves moduleName empty rather than defaulting it, and still shows survey statuses', () => {
      const wrapper = factory()
      expect(wrapper.props('moduleName')).toBe('')
      expect(dropdownOf(wrapper).props('options')).toHaveLength(6)
    })
  })
})
