import { describe, it, expect, vi, beforeEach } from 'vitest'
import { mount, flushPromises } from '@vue/test-utils'

vi.mock('@/composables/useI18n', () => ({
  useI18n: () => ({ t: (k) => k, tc: (k) => k }),
}))

vi.mock('@constants', () => ({
  default: {
    USER_SURVEY: 'user_survey',
    USER_SURVEY_SCHEDULE: 'user_survey_schedule',
  },
}))

const { formMethods, getFormApi, getScheduleSurveyApi } = vi.hoisted(() => ({
  formMethods: {
    reset: vi.fn(),
    setCurrentModule: vi.fn(),
    init: vi.fn(() => Promise.resolve()),
    setParentResourceId: vi.fn(),
    setFormElements: vi.fn(),
    setLoading: vi.fn(),
    setInitialized: vi.fn(),
  },
  getFormApi: vi.fn(),
  getScheduleSurveyApi: vi.fn(),
}))

vi.mock('@/modules/form/state', () => ({
  methods: formMethods,
}))

vi.mock('@/modules/form/form-api', () => ({
  getFormApi: (...args) => getFormApi(...args),
}))

vi.mock('@/modules/user-survey/user-survey-api', () => ({
  getScheduleSurveyApi: (...args) => getScheduleSurveyApi(...args),
}))

vi.mock('@/modules/form/components/controls.vue', () => ({
  default: { name: 'Controls', template: '<div class="stub-Controls" />' },
}))

vi.mock('@/modules/form/components/preview.vue', () => ({
  default: { name: 'Preview', template: '<div class="stub-Preview" />' },
}))

import UserSurveyFormTab from '../user-survey-form-tab.vue'

const baseResource = {
  id: 7,
  surveyTitle: 'My Survey',
  surveySummary: 'Summary',
  minResponse: 50,
  allowComments: true,
}

const mountTab = (overrides = {}) =>
  mount(UserSurveyFormTab, {
    props: {
      resource: baseResource,
      updateApi: vi.fn().mockResolvedValue({}),
      moduleName: 'user_survey',
      ...overrides,
    },
  })

describe('UserSurveyFormTab', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    formMethods.init.mockReturnValue(Promise.resolve())
    getFormApi.mockReset().mockResolvedValue({ id: 100, fields: [] })
    getScheduleSurveyApi.mockReset().mockResolvedValue({
      id: 5,
      surveyTitle: 'T',
      surveySummary: 'S',
      minResponse: 50,
      allowComments: true,
    })
  })

  it('renders the basic_details heading + Controls + Preview', async () => {
    const wrapper = mountTab()
    expect(wrapper.text()).toContain('basic_details')
    expect(wrapper.findComponent({ name: 'Controls' }).exists()).toBe(true)
    expect(wrapper.findComponent({ name: 'Preview' }).exists()).toBe(true)
  })

  it('initializes form module via methods.reset + setCurrentModule + init', () => {
    mountTab()
    expect(formMethods.reset).toHaveBeenCalled()
    expect(formMethods.setCurrentModule).toHaveBeenCalledWith('user_survey')
    expect(formMethods.init).toHaveBeenCalled()
  })

  it('fetches form fields via getFormApi after init resolves', async () => {
    mountTab()
    await flushPromises()
    expect(getFormApi).toHaveBeenCalledWith('user_survey', 7)
  })

  it('after fetching, sets parent id + form elements + loading=false', async () => {
    getFormApi.mockResolvedValueOnce({
      id: 100,
      fields: [{ id: 'f1' }, { id: 'f2' }],
    })
    mountTab()
    await flushPromises()
    expect(formMethods.setParentResourceId).toHaveBeenCalledWith(100)
    expect(formMethods.setFormElements).toHaveBeenCalled()
    expect(formMethods.setLoading).toHaveBeenCalledWith(false)
    expect(formMethods.setInitialized).toHaveBeenCalledWith(true)
  })

  it('handleUpdate calls updateApi with picked fields', async () => {
    const updateApi = vi.fn().mockResolvedValue({})
    const wrapper = mountTab({ updateApi })
    await flushPromises()
    wrapper.vm.handleUpdate()
    expect(updateApi).toHaveBeenCalledWith(
      expect.objectContaining({
        id: 7,
        surveyTitle: 'My Survey',
        minResponse: 50,
      }),
      7
    )
  })

  it('SCHEDULE_SURVEY moduleName fetches via getScheduleSurveyApi when isDataLoaded=false', async () => {
    mountTab({ moduleName: 'user_survey_schedule', isDataLoaded: false })
    await flushPromises()
    expect(getScheduleSurveyApi).toHaveBeenCalledWith(7)
  })

  it('SCHEDULE_SURVEY moduleName SKIPS fetch when isDataLoaded=true', async () => {
    mountTab({ moduleName: 'user_survey_schedule', isDataLoaded: true })
    await flushPromises()
    expect(getScheduleSurveyApi).not.toHaveBeenCalled()
  })

  // Bug 43103 — Preview pins its canvas to h-full, so inside this fixed-height
  // row the questions overflowed the panel instead of scrolling: they painted
  // over adjacent UI and field labels came out clipped and unreadable.
  it('gives the preview column its own scrollbar so questions cannot overflow the panel', () => {
    const wrapper = mountTab()
    const previewCol = wrapper.find('.left-shadow-only')
    expect(previewCol.exists()).toBe(true)
    expect(previewCol.classes()).toContain('overflow-y-auto')
  })

  it('declares resource + updateApi as required', () => {
    expect(UserSurveyFormTab.props.resource.required).toBe(true)
    expect(UserSurveyFormTab.props.updateApi.required).toBe(true)
    expect(UserSurveyFormTab.props.disabled.default).toBe(false)
    expect(UserSurveyFormTab.props.isDataLoaded.default).toBe(false)
  })
})

// The global FlotoForm stub drops the #submit slot and FlotoFormItem/MCheckbox emit
// nothing, so the basic-details fields and the submit button go unexercised.
describe('UserSurveyFormTab — basic details form', () => {
  const submitSpy = vi.fn()

  const stubs = {
    FlotoForm: {
      name: 'FlotoForm',
      emits: ['submit'],
      setup(_, { emit }) {
        return { doSubmit: () => emit('submit') }
      },
      template:
        '<form><slot /><div class="submit-slot"><slot name="submit" :submit="doSubmit" /></div></form>',
    },
    FlotoFormItem: {
      name: 'FlotoFormItem',
      props: {
        modelValue: { default: undefined },
        label: { type: String, default: undefined },
        placeholder: { type: String, default: undefined },
        rules: { type: String, default: undefined },
        type: { type: String, default: undefined },
        validationLabel: { type: String, default: undefined },
        disabled: { type: Boolean, default: false },
      },
      emits: ['update:modelValue'],
      template: '<div class="form-item"><slot /></div>',
    },
    MCheckbox: {
      name: 'MCheckbox',
      props: {
        checked: { type: Boolean, default: false },
        disabled: { type: Boolean, default: false },
      },
      emits: ['update:checked'],
      template: '<label class="checkbox"><slot /></label>',
    },
    MButton: {
      name: 'MButton',
      props: { disabled: { type: Boolean, default: false } },
      template: '<button :disabled="disabled"><slot /></button>',
    },
    MRow: { name: 'MRow', template: '<div><slot /></div>' },
    MCol: { name: 'MCol', template: '<div><slot /></div>' },
    MDivider: { name: 'MDivider', template: '<hr />' },
    Controls: {
      name: 'Controls',
      props: {
        controlsTitle: { type: String, default: undefined },
        excluded: { type: Array, default: () => [] },
        disabled: { type: Boolean, default: false },
      },
      template: '<div class="stub-Controls" />',
    },
    Preview: {
      name: 'Preview',
      props: {
        disabled: { type: Boolean, default: false },
        allowSplitField: { type: Boolean, default: true },
        moduleName: { type: String, default: undefined },
        previewTitle: { type: String, default: undefined },
        hideAction: { type: Boolean, default: false },
      },
      template: '<div class="stub-Preview" />',
    },
  }

  const mountForm = (overrides = {}) =>
    mount(UserSurveyFormTab, {
      props: {
        resource: baseResource,
        updateApi: vi.fn().mockResolvedValue({}),
        moduleName: 'user_survey',
        ...overrides,
      },
      global: { stubs },
    })

  const stateOf = (wrapper) => wrapper.vm.$.setupState
  const itemFor = (wrapper, label) =>
    wrapper.findAllComponents({ name: 'FlotoFormItem' }).find((c) => c.props('label') === label)

  beforeEach(() => {
    vi.clearAllMocks()
    getFormApi.mockResolvedValue({ id: 1, fields: [] })
    getScheduleSurveyApi.mockResolvedValue({})
    formMethods.init.mockImplementation(() => Promise.resolve())
    submitSpy.mockClear()
  })

  it('seeds the form from the survey resource', () => {
    const wrapper = mountForm()
    expect(stateOf(wrapper).formData).toEqual(baseResource)
  })

  describe('field bindings', () => {
    it('requires a subject-validated survey title and writes it back', async () => {
      const wrapper = mountForm()
      const item = itemFor(wrapper, 'survey_title')
      expect(item.props('rules')).toBe('required|subject')
      expect(item.props('placeholder')).toBe('survey_title')
      expect(item.props('modelValue')).toBe('My Survey')
      await item.vm.$emit('update:modelValue', 'Renamed')
      expect(stateOf(wrapper).formData.surveyTitle).toBe('Renamed')
    })

    it('bounds the minimum response between 20 and 100 and writes it back', async () => {
      const wrapper = mountForm()
      const item = itemFor(wrapper, 'minimum_response (%)')
      expect(item.props('rules')).toBe('required|numeric|min_value:20|max_value:100')
      await item.vm.$emit('update:modelValue', '75')
      expect(stateOf(wrapper).formData.minResponse).toBe('75')
    })

    it('renders the summary as a description-validated textarea and writes it back', async () => {
      const wrapper = mountForm()
      const item = itemFor(wrapper, 'survey_summary')
      expect(item.props('rules')).toBe('description')
      expect(item.props('type')).toBe('textarea')
      await item.vm.$emit('update:modelValue', 'New summary')
      expect(stateOf(wrapper).formData.surveySummary).toBe('New summary')
    })

    it('toggles the additional-comments checkbox', async () => {
      const wrapper = mountForm()
      const checkbox = wrapper.findComponent({ name: 'MCheckbox' })
      expect(checkbox.props('checked')).toBe(true)
      expect(checkbox.text()).toContain('additional_comment')
      await checkbox.vm.$emit('update:checked', false)
      expect(stateOf(wrapper).formData.allowComments).toBe(false)
    })

    it('disables every field when the tab is disabled', () => {
      const wrapper = mountForm({ disabled: true })
      expect(itemFor(wrapper, 'survey_title').props('disabled')).toBe(true)
      expect(itemFor(wrapper, 'minimum_response (%)').props('disabled')).toBe(true)
      expect(itemFor(wrapper, 'survey_summary').props('disabled')).toBe(true)
      expect(wrapper.findComponent({ name: 'MCheckbox' }).props('disabled')).toBe(true)
    })
  })

  describe('submit slot', () => {
    it('renders an enabled submit button', () => {
      const wrapper = mountForm()
      const btn = wrapper.find('.submit-slot button')
      expect(btn.text()).toBe('submit')
      expect(btn.attributes('disabled')).toBeUndefined()
    })

    it('disables the submit button when the tab is disabled', () => {
      const wrapper = mountForm({ disabled: true })
      expect(wrapper.find('.submit-slot button').attributes('disabled')).toBeDefined()
    })

    it('submits only the persisted fields with a numeric minimum response', async () => {
      const updateApi = vi.fn().mockResolvedValue({})
      const wrapper = mountForm({ updateApi })
      await itemFor(wrapper, 'minimum_response (%)').vm.$emit('update:modelValue', '80')
      await wrapper.find('.submit-slot button').trigger('click')
      expect(updateApi).toHaveBeenCalledWith(
        {
          id: 7,
          surveyTitle: 'My Survey',
          surveySummary: 'Summary',
          minResponse: 80,
          allowComments: true,
        },
        7
      )
    })

    it('drops any field that is not part of the persisted set', async () => {
      const updateApi = vi.fn().mockResolvedValue({})
      const wrapper = mountForm({
        updateApi,
        resource: { ...baseResource, extraneous: 'drop me' },
      })
      await wrapper.find('.submit-slot button').trigger('click')
      expect(updateApi.mock.calls[0][0]).not.toHaveProperty('extraneous')
    })
  })

  describe('designer panes', () => {
    it('excludes the non-survey control types', () => {
      const wrapper = mountForm()
      const controls = wrapper.findComponent({ name: 'Controls' })
      expect(controls.props('controlsTitle')).toBe('question_type')
      expect(controls.props('excluded')).toEqual([
        'text',
        'number',
        'url',
        'currency',
        'textarea',
        'datetime',
        'checkbox',
        'upload',
        'section',
        'dependent',
        'api',
        'dynamic',
        'richtextarea',
      ])
    })

    it('configures the preview pane for survey questions', () => {
      const wrapper = mountForm()
      const preview = wrapper.findComponent({ name: 'Preview' })
      expect(preview.props('moduleName')).toBe('user_survey')
      expect(preview.props('previewTitle')).toBe('question')
      expect(preview.props('allowSplitField')).toBe(false)
      expect(preview.props('hideAction')).toBe(false)
    })

    it('hides preview actions and disables both panes when disabled', () => {
      const wrapper = mountForm({ disabled: true })
      expect(wrapper.findComponent({ name: 'Preview' }).props('hideAction')).toBe(true)
      expect(wrapper.findComponent({ name: 'Preview' }).props('disabled')).toBe(true)
      expect(wrapper.findComponent({ name: 'Controls' }).props('disabled')).toBe(true)
    })
  })

  describe('form store bootstrap', () => {
    it('seeds the form designer with an empty element list', async () => {
      let seeded
      formMethods.init.mockImplementation((cb) => {
        seeded = cb()
        return Promise.resolve()
      })
      mountForm()
      await flushPromises()
      expect(formMethods.init).toHaveBeenCalledTimes(1)
      await expect(seeded).resolves.toEqual([])
    })
  })
})
