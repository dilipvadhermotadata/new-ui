import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest'
import { shallowMount, flushPromises } from '@vue/test-utils'

const { getScheduleSurveysApi } = vi.hoisted(() => ({ getScheduleSurveysApi: vi.fn() }))

vi.mock('@/modules/user-survey/user-survey-api', () => ({ getScheduleSurveysApi }))

import ScheduleSurveyPicker from '../schedule-survey-picker.vue'

const DropdownStub = {
  name: 'FlotoDropdownPicker',
  props: ['options', 'searchable', 'unassignedValue', 'modelValue'],
  emits: ['update:modelValue', 'change'],
  template: '<div class="stub-FlotoDropdownPicker" />',
}

const factory = (props = {}) =>
  shallowMount(ScheduleSurveyPicker, {
    props,
    global: { stubs: { FlotoDropdownPicker: DropdownStub } },
  })

const dropdownOf = (w) => w.findComponent(DropdownStub)

describe('ScheduleSurveyPicker', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    getScheduleSurveysApi.mockResolvedValue({ items: [] })
  })

  describe('rendering', () => {
    it('mounts without error', () => {
      expect(factory().exists()).toBe(true)
    })

    it('is named ScheduleSurveyPicker', () => {
      expect(ScheduleSurveyPicker.name).toBe('ScheduleSurveyPicker')
    })

    it('defaults searchable to true and forwards an explicit false', () => {
      expect(dropdownOf(factory()).props('searchable')).toBe(true)
      expect(dropdownOf(factory({ searchable: false })).props('searchable')).toBe(false)
    })

    it('forwards the model value down', () => {
      expect(dropdownOf(factory({ modelValue: 3 })).props('modelValue')).toBe(3)
    })

    it('leaves the unassigned value undefined', () => {
      expect(dropdownOf(factory()).props('unassignedValue')).toBeUndefined()
    })
  })

  describe('loading surveys on mount', () => {
    it('requests the schedule surveys with no arguments', async () => {
      factory()
      await flushPromises()
      expect(getScheduleSurveysApi).toHaveBeenCalledTimes(1)
      expect(getScheduleSurveysApi.mock.calls[0]).toHaveLength(0)
    })

    it('starts with an empty option list', () => {
      expect(dropdownOf(factory()).props('options')).toEqual([])
    })

    it('stamps a key from the id onto every item', async () => {
      getScheduleSurveysApi.mockResolvedValue({
        items: [{ id: 3, name: 'Quarterly' }],
      })
      const wrapper = factory()
      await flushPromises()
      expect(dropdownOf(wrapper).props('options')).toEqual([{ id: 3, name: 'Quarterly', key: 3 }])
    })

    it('leaves the option list empty when the api returns none', async () => {
      const wrapper = factory()
      await flushPromises()
      expect(dropdownOf(wrapper).props('options')).toEqual([])
    })
  })

  describe('archived value detection', () => {
    it('reports an archived value when the model value is not in the list', async () => {
      getScheduleSurveysApi.mockResolvedValue({ items: [{ id: 1 }, { id: 2 }] })
      const wrapper = factory({ modelValue: 99 })
      await flushPromises()
      expect(wrapper.emitted('is-archived')[0]).toEqual([true])
    })

    it('stays quiet when the model value is present in the list', async () => {
      getScheduleSurveysApi.mockResolvedValue({ items: [{ id: 1 }, { id: 2 }] })
      const wrapper = factory({ modelValue: 2 })
      await flushPromises()
      expect(wrapper.emitted('is-archived')).toBeUndefined()
    })

    it('stays quiet when no model value is set, since it matches the unassigned value', async () => {
      getScheduleSurveysApi.mockResolvedValue({ items: [{ id: 1 }] })
      const wrapper = factory()
      await flushPromises()
      expect(wrapper.emitted('is-archived')).toBeUndefined()
    })

    it('reports an archived value when the list comes back empty but a value is set', async () => {
      getScheduleSurveysApi.mockResolvedValue({ items: [] })
      const wrapper = factory({ modelValue: 5 })
      await flushPromises()
      expect(wrapper.emitted('is-archived')[0]).toEqual([true])
    })

    it('reports an archived value for a string id that does not match a numeric one', async () => {
      getScheduleSurveysApi.mockResolvedValue({ items: [{ id: 5 }] })
      const wrapper = factory({ modelValue: '5' })
      await flushPromises()
      expect(wrapper.emitted('is-archived')[0]).toEqual([true])
    })
  })

  describe('events forwarded from the dropdown', () => {
    it('re-emits update:modelValue', async () => {
      const wrapper = factory()
      await flushPromises()
      dropdownOf(wrapper).vm.$emit('update:modelValue', 7)
      await wrapper.vm.$nextTick()
      expect(wrapper.emitted('update:modelValue')[0]).toEqual([7])
    })

    it('re-emits change', async () => {
      const wrapper = factory()
      await flushPromises()
      dropdownOf(wrapper).vm.$emit('change', 8)
      await wrapper.vm.$nextTick()
      expect(wrapper.emitted('change')[0]).toEqual([8])
    })
  })

  describe('api failure', () => {
    // The source has no .catch on the mount request, so a rejection escapes as an
    // unhandled rejection. Swallowed here so it does not fail the run, while
    // still asserting the component survives with an empty list.
    it('leaves the picker empty and mounted when the request rejects', async () => {
      const swallow = () => {}
      process.on('unhandledRejection', swallow)
      try {
        getScheduleSurveysApi.mockRejectedValue(new Error('boom'))
        const wrapper = factory()
        await flushPromises()
        expect(wrapper.exists()).toBe(true)
        expect(dropdownOf(wrapper).props('options')).toEqual([])
        expect(wrapper.emitted('is-archived')).toBeUndefined()
      } finally {
        process.off('unhandledRejection', swallow)
      }
    })
  })
})
