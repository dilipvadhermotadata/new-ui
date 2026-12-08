import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest'
import { mount, flushPromises } from '@vue/test-utils'
import { ref, reactive } from 'vue'

vi.mock('@/composables/useI18n', () => ({
  useI18n: () => ({
    t: (k, vars) => (vars ? `${k}:${JSON.stringify(vars)}` : k),
    tc: (k) => k,
  }),
}))

const tenantPrefrencesRef = ref({ minAudienceSize: { value: 1 } })
vi.mock('@/state/preference/helpers', () => ({
  usePreferenceComputed: () => ({ tenantPrefrences: tenantPrefrencesRef }),
}))

const enableMspRef = ref(false)
vi.mock('@/state/msp-config/helpers', () => ({
  useMspConfigComputed: () => ({ enableMsp: enableMspRef }),
}))

vi.mock('@/components/data-picker/service-catalog-picker.vue', () => ({
  default: { name: 'ServiceCatalogPicker', template: '<div class="stub-ServiceCatalogPicker" />' },
}))

vi.mock('@/components/data-picker/company-picker.vue', () => ({
  default: { name: 'CompanyPicker', template: '<div class="stub-CompanyPicker" />' },
}))

vi.mock('@/components/import-csv/import-csv-container.vue', () => ({
  default: {
    name: 'ImportCsvContainer',
    emits: ['imported', 'file-uploaded', 'trigger'],
    setup(props, { emit }) {
      return { open: () => emit('trigger') }
    },
    template: '<div class="stub-ImportCsvContainer"><slot name="trigger" :open="open" /></div>',
  },
}))

const validateAudienceApi = vi.fn().mockResolvedValue({ audienceCount: 0 })
vi.mock('@/modules/user-survey/user-survey-api', () => ({
  validateAudienceApi: (...args) => validateAudienceApi(...args),
}))

import UserSurveyForm from '../user-survey-form.vue'

// validateAudience is debounced at 300ms; let it land without slowing the suite.
const flushAudienceDebounce = async () => {
  await flushPromises() // let the watcher fire before the debounce clock advances
  vi.advanceTimersByTime(300)
  await flushPromises()
}

const mountForm = (overrides = {}) =>
  mount(UserSurveyForm, {
    props: {
      formData: reactive({
        displayName: 'Survey 1',
        description: 'desc',
        surveyStartDate: 1700000000000,
        validityDays: 7,
        owner: 1,
        departmentId: 2,
        locationId: 3,
        tags: ['x'],
        requesterGroup: [10],
        externalEmails: [],
        totalAudience: 50,
        excludeTechnicians: false,
        surveyStatus: 'design',
      }),
      ...overrides,
    },
  })

describe('UserSurveyForm', () => {
  beforeEach(() => {
    vi.useFakeTimers()
    vi.clearAllMocks()
    enableMspRef.value = false
    validateAudienceApi.mockReset().mockResolvedValue({ audienceCount: 0 })
  })

  afterEach(() => {
    vi.useRealTimers()
  })

  it('calls validateAudienceApi on mount', async () => {
    mountForm()
    await flushPromises()
    expect(validateAudienceApi).toHaveBeenCalled()
  })

  it('updates formData.totalAudience after validateAudienceApi resolves', async () => {
    validateAudienceApi.mockResolvedValueOnce({ audienceCount: 99 })
    const wrapper = mountForm()
    await flushPromises()
    expect(wrapper.props('formData').totalAudience).toBe(99)
  })

  it('uses the server audience count as-is (emails already included)', async () => {
    const wrapper = mountForm()
    await flushPromises()
    validateAudienceApi.mockResolvedValueOnce({ audienceCount: 10 })
    wrapper.props('formData').externalEmails = ['a@x.com', 'b@x.com', 'c@x.com']
    await flushAudienceDebounce()
    expect(wrapper.props('formData').totalAudience).toBe(10)
  })

  it('renders displayName + description fields when no allowedFields filter', () => {
    const wrapper = mountForm()
    expect(wrapper.find('#name-input').exists()).toBe(true)
    expect(wrapper.find('#description-input').exists()).toBe(true)
  })

  it('respects allowedFields whitelist (only displayName)', () => {
    const wrapper = mountForm({ allowedFields: ['displayName'] })
    expect(wrapper.find('#name-input').exists()).toBe(true)
    expect(wrapper.find('#description-input').exists()).toBe(false)
    expect(wrapper.find('#owner-picker').exists()).toBe(false)
  })

  it('hides company picker when MSP is disabled', () => {
    enableMspRef.value = false
    const wrapper = mountForm()
    expect(wrapper.find('#company-picker').exists()).toBe(false)
  })

  it('renders company picker when MSP is enabled', () => {
    enableMspRef.value = true
    const wrapper = mountForm()
    expect(wrapper.find('#company-picker').exists()).toBe(true)
  })

  it('refetches audience when requesterGroup prop changes', async () => {
    const wrapper = mountForm()
    await flushPromises()
    validateAudienceApi.mockClear()
    wrapper.props('formData').requesterGroup = [42]
    await flushAudienceDebounce()
    expect(validateAudienceApi).toHaveBeenCalled()
  })

  it('refetches audience when excludeTechnicians flag changes', async () => {
    const wrapper = mountForm()
    await flushPromises()
    validateAudienceApi.mockClear()
    wrapper.props('formData').excludeTechnicians = true
    await flushAudienceDebounce()
    expect(validateAudienceApi).toHaveBeenCalled()
  })

  it('refetches audience when externalEmails change', async () => {
    const wrapper = mountForm()
    await flushPromises()
    validateAudienceApi.mockClear()
    wrapper.props('formData').externalEmails = ['a@x.com']
    await flushAudienceDebounce()
    expect(validateAudienceApi).toHaveBeenCalled()
  })

  it('coalesces a burst of audience edits into a single recount', async () => {
    const wrapper = mountForm()
    await flushPromises()
    validateAudienceApi.mockClear()

    wrapper.props('formData').externalEmails = ['a@x.com']
    await flushPromises()
    wrapper.props('formData').externalEmails = ['a@x.com', 'b@x.com']
    await flushPromises()
    wrapper.props('formData').requesterGroup = [42]
    await flushAudienceDebounce()

    expect(validateAudienceApi).toHaveBeenCalledTimes(1)
  })

  it('declares formData as required, copySurvey defaults to false', () => {
    expect(UserSurveyForm.props.formData.required).toBe(true)
    expect(UserSurveyForm.props.copySurvey.default).toBe(false)
  })

  it('renders the audience checkbox section', () => {
    const wrapper = mountForm()
    expect(wrapper.find('#exclude-technician').exists()).toBe(true)
  })

  describe('audience emails', () => {
    const importInto = async (wrapper, options) => {
      wrapper.findComponent({ name: 'ImportCsvContainer' }).vm.$emit('imported', { options })
      await flushPromises()
    }

    it('renders the emails picker and the import trigger alongside the group picker', () => {
      const wrapper = mountForm()
      expect(wrapper.find('#survey-audience-emails').exists()).toBe(true)
      expect(wrapper.find('#survey-audience-group').exists()).toBe(true)
      expect(wrapper.findComponent({ name: 'ImportCsvContainer' }).exists()).toBe(true)
    })

    it('collapses the email chips past 1 and caps manual adds at 500', () => {
      const wrapper = mountForm()
      const picker = wrapper
        .findAllComponents({ name: 'FlotoTagsInput' })
        .find((c) => c.attributes('id') === 'survey-audience-emails')
      expect(picker.vm.$attrs['max-visible']).toBe(1)
      expect(picker.vm.$attrs['max-items']).toBe(500)
    })

    it('asks the backend for an email sample CSV', () => {
      const wrapper = mountForm()
      const importer = wrapper.findComponent({ name: 'ImportCsvContainer' })
      // additionalParams is only ever used to build the sample-file download URL.
      expect(importer.vm.$attrs['additional-params']).toEqual({ fieldType: 'email' })
      expect(importer.vm.$attrs['module-name']).toBe('single_column')
    })

    it('hides the import trigger once the survey is launched', () => {
      const wrapper = mountForm({
        formData: reactive({
          id: 5,
          surveyStatus: 'live',
          requesterGroup: [7],
          externalEmails: [],
          totalAudience: 1,
        }),
      })
      expect(wrapper.findComponent({ name: 'ImportCsvContainer' }).exists()).toBe(false)
    })

    it('keeps the audience editable when editing a design survey', () => {
      const wrapper = mountForm({
        formData: reactive({
          id: 5,
          surveyStatus: 'design',
          requesterGroup: [7],
          externalEmails: [],
          totalAudience: 1,
        }),
      })
      expect(wrapper.findComponent({ name: 'ImportCsvContainer' }).exists()).toBe(true)
    })

    // FlotoFormItem is globally stubbed with no declared props, so its bindings land in $attrs.
    const audienceItemAttrs = (wrapper) =>
      wrapper
        .findAllComponents({ name: 'FlotoFormItem' })
        .find((c) => c.attributes('id') === 'survey-audience-picker').vm.$attrs

    it('satisfies the required audience rule from either channel alone', async () => {
      const wrapper = mountForm({
        formData: reactive({
          surveyStatus: 'design',
          requesterGroup: [],
          externalEmails: [],
          totalAudience: 0,
        }),
      })
      expect(audienceItemAttrs(wrapper).rules).toBe('required')
      expect(audienceItemAttrs(wrapper)['model-value']).toEqual([])

      wrapper.props('formData').externalEmails = ['a@x.com']
      await flushPromises()
      expect(audienceItemAttrs(wrapper)['model-value']).toEqual(['a@x.com'])

      wrapper.props('formData').externalEmails = []
      wrapper.props('formData').requesterGroup = [7]
      await flushPromises()
      expect(audienceItemAttrs(wrapper)['model-value']).toEqual([7])
    })

    it('keeps valid imported emails and drops malformed ones', async () => {
      const wrapper = mountForm()
      await importInto(wrapper, ['a@x.com', 'not-an-email', 'b@ext.com', 'c@'])
      expect(wrapper.props('formData').externalEmails).toEqual(['a@x.com', 'b@ext.com'])
    })

    it('de-duplicates imported emails against the ones already selected', async () => {
      const wrapper = mountForm()
      wrapper.props('formData').externalEmails = ['a@x.com']
      await importInto(wrapper, ['a@x.com', 'b@x.com', 'b@x.com'])
      expect(wrapper.props('formData').externalEmails).toEqual(['a@x.com', 'b@x.com'])
    })

    const emails = (count, prefix = 'user') =>
      Array.from({ length: count }, (_, i) => `${prefix}${i}@x.com`)
    const importAttr = (wrapper, name) =>
      wrapper.findComponent({ name: 'ImportCsvContainer' }).attributes(name)
    const importHint = (wrapper) => importAttr(wrapper, 'upload-hint')

    it('shows the plain limit hint when no emails exist yet', () => {
      expect(importHint(mountForm())).toBe('max_audience_email_limit:{"count":500}')
    })

    it('disables the import trigger once the email limit is reached', async () => {
      const wrapper = mountForm()
      const trigger = () => wrapper.find('#survey-audience-email-import')
      const importer = () => wrapper.findComponent({ name: 'ImportCsvContainer' })

      await trigger().trigger('click')
      expect(trigger().attributes('aria-disabled')).toBe('false')
      expect(importer().emitted('trigger')).toHaveLength(1)

      wrapper.props('formData').externalEmails = emails(500)
      await flushPromises()
      await trigger().trigger('click')
      expect(trigger().attributes('aria-disabled')).toBe('true')
      expect(trigger().classes()).toContain('opacity-50')
      expect(importer().emitted('trigger')).toHaveLength(1)
    })

    it('shows the remaining slots in the hint when emails already exist', async () => {
      const wrapper = mountForm()
      wrapper.props('formData').externalEmails = emails(3, 'old')
      await flushPromises()
      expect(importHint(wrapper)).toBe(
        'max_audience_email_limit_remaining:{"count":500,"added":3,"remaining":497}'
      )
    })

    it('appends within the cap without warning', async () => {
      const wrapper = mountForm()
      wrapper.props('formData').externalEmails = emails(100, 'old')
      await importInto(wrapper, emails(400))
      expect(wrapper.props('formData').externalEmails).toEqual([
        ...emails(100, 'old'),
        ...emails(400),
      ])
      expect(wrapper.text()).not.toContain('max_audience_email_import_skipped')
    })

    it('keeps existing emails and imports only up to the cap', async () => {
      const wrapper = mountForm()
      wrapper.props('formData').externalEmails = emails(3, 'old')
      await importInto(wrapper, emails(620))
      expect(wrapper.props('formData').externalEmails).toEqual([
        ...emails(3, 'old'),
        ...emails(497),
      ])
      expect(wrapper.text()).not.toContain('max_audience_email_import_skipped')
    })

    it('warns under the uploaded CSV when it exceeds the remaining slots', async () => {
      const wrapper = mountForm()
      wrapper.props('formData').externalEmails = emails(3, 'old')
      const csv = ['Email', ...emails(500)].join('\n')
      const file = { name: 'sample_emails.csv', text: () => Promise.resolve(csv) }
      wrapper.findComponent({ name: 'ImportCsvContainer' }).vm.$emit('file-uploaded', file)
      await flushPromises()
      expect(importAttr(wrapper, 'import-warning')).toBe(
        'max_audience_email_import_skipped:{"imported":497,"total":500,"skipped":3,"count":500}'
      )

      wrapper.findComponent({ name: 'ImportCsvContainer' }).vm.$emit('trigger')
      await flushPromises()
      expect(importAttr(wrapper, 'import-warning')).toBeUndefined()
    })

    it('does not warn on upload when the CSV fits', async () => {
      const wrapper = mountForm()
      const file = { name: 'a.csv', text: () => Promise.resolve('Email\na@x.com') }
      wrapper.findComponent({ name: 'ImportCsvContainer' }).vm.$emit('file-uploaded', file)
      await flushPromises()
      expect(importAttr(wrapper, 'import-warning')).toBeUndefined()
    })

    it('enables Exclude Technicians on an email-only audience', async () => {
      const wrapper = mountForm({
        formData: reactive({
          surveyStatus: 'design',
          requesterGroup: [],
          externalEmails: ['a@x.com'],
          totalAudience: 1,
          excludeTechnicians: false,
        }),
      })
      await flushPromises()
      expect(wrapper.find('#exclude-technician').attributes('disabled')).toBe('false')
    })

    it('disables Exclude Technicians when no audience is selected at all', async () => {
      const wrapper = mountForm({
        formData: reactive({
          surveyStatus: 'design',
          requesterGroup: [],
          externalEmails: [],
          totalAudience: 0,
          excludeTechnicians: false,
        }),
      })
      await flushPromises()
      expect(wrapper.find('#exclude-technician').attributes('disabled')).toBe('true')
    })
  })

  it('does not remount the form when an audience check runs, so other fields keep their DOM identity (TFS-46134)', async () => {
    const wrapper = mountForm()
    await flushPromises()
    const nameInputBefore = wrapper.find('#name-input').element

    wrapper.props('formData').requesterGroup = [42]
    await flushPromises()

    const nameInputAfter = wrapper.find('#name-input').element
    expect(nameInputAfter).toBe(nameInputBefore)
  })
})

// The global FlotoFormItem / picker stubs emit nothing, so none of the v-model
// write-backs or the disabled conditions were exercised.
describe('UserSurveyForm — field bindings and disabled rules', () => {
  const fieldStub = (name, extra = {}) => ({
    name,
    props: {
      modelValue: { default: undefined },
      disabled: { type: Boolean, default: false },
      ...extra,
    },
    emits: ['update:modelValue'],
    template: `<div class="${name}" />`,
  })

  const stubs = {
    FlotoFormItem: {
      name: 'FlotoFormItem',
      props: {
        modelValue: { default: undefined },
        label: { type: String, default: undefined },
        placeholder: { type: String, default: undefined },
        rules: { default: undefined },
        type: { type: String, default: undefined },
        precision: { type: Number, default: undefined },
        validationLabel: { type: String, default: undefined },
        disabled: { default: false },
      },
      emits: ['update:modelValue'],
      template: '<div class="form-item"><slot /></div>',
    },
    FlotoRichEditor: fieldStub('FlotoRichEditor', {
      affixToolbar: { type: Boolean, default: true },
      placeholder: { type: String, default: undefined },
    }),
    FlotoDatePicker: fieldStub('FlotoDatePicker', { minDate: { default: undefined } }),
    FlotoTechnicianPicker: fieldStub('FlotoTechnicianPicker', {
      keepUnassigned: { type: Boolean, default: true },
    }),
    FlotoDepartmentPicker: fieldStub('FlotoDepartmentPicker'),
    FlotoLocationPicker: fieldStub('FlotoLocationPicker'),
    FlotoTagsPicker: fieldStub('FlotoTagsPicker'),
    FlotoRequesterGroupPicker: fieldStub('FlotoRequesterGroupPicker', {
      multiple: { type: Boolean, default: false },
    }),
    ServiceCatalogPicker: fieldStub('ServiceCatalogPicker'),
    CompanyPicker: fieldStub('CompanyPicker'),
    MCheckbox: {
      name: 'MCheckbox',
      props: {
        checked: { type: Boolean, default: false },
        disabled: { type: Boolean, default: false },
      },
      emits: ['update:checked'],
      template: '<label class="checkbox"><slot /></label>',
    },
    MRow: { name: 'MRow', template: '<div><slot /></div>' },
    MCol: { name: 'MCol', template: '<div><slot /></div>' },
  }

  const makeForm = (extra = {}) =>
    reactive({
      displayName: 'Survey 1',
      description: 'desc',
      surveyStartDate: 1700000000000,
      validityDays: 7,
      serviceCatalogId: 4,
      owner: 1,
      departmentId: 2,
      locationId: 3,
      companyId: 9,
      tags: ['x'],
      requesterGroup: [10],
      totalAudience: 50,
      excludeTechnicians: false,
      surveyStatus: 'design',
      ...extra,
    })

  const mountWithStubs = (formData = makeForm(), overrides = {}) =>
    mount(UserSurveyForm, {
      props: { formData, ...overrides },
      global: { stubs },
    })

  const itemById = (wrapper, id) =>
    wrapper.findAllComponents({ name: 'FlotoFormItem' }).find((c) => c.attributes('id') === id)

  beforeEach(() => {
    vi.clearAllMocks()
    validateAudienceApi.mockResolvedValue({ audienceCount: 0 })
    enableMspRef.value = false
  })

  describe('write-backs', () => {
    it('writes the display name back', async () => {
      const formData = makeForm()
      const wrapper = mountWithStubs(formData)
      await itemById(wrapper, 'name-input').vm.$emit('update:modelValue', 'Renamed')
      expect(formData.displayName).toBe('Renamed')
    })

    it('writes the description back from the rich editor', async () => {
      const formData = makeForm()
      const wrapper = mountWithStubs(formData)
      await wrapper
        .findComponent({ name: 'FlotoRichEditor' })
        .vm.$emit('update:modelValue', '<p>d</p>')
      expect(formData.description).toBe('<p>d</p>')
    })

    it('writes the start date back from both the item and the picker', async () => {
      const formData = makeForm()
      const wrapper = mountWithStubs(formData)
      await wrapper.findComponent({ name: 'FlotoDatePicker' }).vm.$emit('update:modelValue', 111)
      expect(formData.surveyStartDate).toBe(111)
      await itemById(wrapper, 'survey-start-date-picker').vm.$emit('update:modelValue', 222)
      expect(formData.surveyStartDate).toBe(222)
    })

    it('writes the validity days back', async () => {
      const formData = makeForm()
      const wrapper = mountWithStubs(formData)
      const item = itemById(wrapper, 'validity-days-input')
      expect(item.props('rules')).toBe('required|nonzero|min_value:1|max_value:30')
      expect(item.props('type')).toBe('number')
      expect(item.props('precision')).toBe(0)
      await item.vm.$emit('update:modelValue', 14)
      expect(formData.validityDays).toBe(14)
    })

    it.each([
      ['ServiceCatalogPicker', 'serviceCatalogId', 12],
      ['FlotoTechnicianPicker', 'owner', 13],
      ['FlotoDepartmentPicker', 'departmentId', 14],
      ['FlotoLocationPicker', 'locationId', 15],
      ['FlotoTagsPicker', 'tags', ['a', 'b']],
      ['FlotoRequesterGroupPicker', 'requesterGroup', [20]],
    ])('writes %s selections back to %s', async (pickerName, field, value) => {
      const formData = makeForm()
      const wrapper = mountWithStubs(formData)
      await wrapper.findComponent({ name: pickerName }).vm.$emit('update:modelValue', value)
      expect(formData[field]).toEqual(value)
    })

    // The wrapping item only validates "at least one audience" — groups are
    // written back by FlotoRequesterGroupPicker (covered above), emails by the tags input.
    it('feeds groups and emails together to the audience form item', () => {
      const formData = makeForm({ requesterGroup: [30], externalEmails: ['a@x.com'] })
      const wrapper = mountWithStubs(formData)
      expect(itemById(wrapper, 'survey-audience-picker').props('modelValue')).toEqual([
        30,
        'a@x.com',
      ])
    })

    it('labels the audience field with the running total', () => {
      const wrapper = mountWithStubs(makeForm({ totalAudience: 42 }))
      expect(itemById(wrapper, 'survey-audience-picker').props('label')).toBe(
        'survey_audience_total:{"total":42}'
      )
    })

    it('toggles the exclude-technicians checkbox', async () => {
      const formData = makeForm()
      const wrapper = mountWithStubs(formData)
      await wrapper.findComponent({ name: 'MCheckbox' }).vm.$emit('update:checked', true)
      expect(formData.excludeTechnicians).toBe(true)
    })

    it('writes the company back when MSP is enabled', async () => {
      enableMspRef.value = true
      const formData = makeForm()
      const wrapper = mountWithStubs(formData)
      await wrapper.findComponent({ name: 'CompanyPicker' }).vm.$emit('update:modelValue', 21)
      expect(formData.companyId).toBe(21)
    })

    it('hides the company field when MSP is disabled', () => {
      const wrapper = mountWithStubs()
      expect(wrapper.findComponent({ name: 'CompanyPicker' }).exists()).toBe(false)
    })
  })

  describe('start date and validity locking', () => {
    it('stays editable for a new survey', () => {
      const wrapper = mountWithStubs(makeForm({ id: undefined }))
      expect(wrapper.findComponent({ name: 'FlotoDatePicker' }).props('disabled')).toBe(false)
      expect(itemById(wrapper, 'validity-days-input').props('disabled')).toBe(false)
    })

    it.each(['design', 'readytolaunch'])(
      'stays editable for an existing survey still in %s',
      (surveyStatus) => {
        const wrapper = mountWithStubs(makeForm({ id: 5, surveyStatus }))
        expect(wrapper.findComponent({ name: 'FlotoDatePicker' }).props('disabled')).toBe(false)
      }
    )

    it('locks once an existing survey has moved past readytolaunch', () => {
      const wrapper = mountWithStubs(makeForm({ id: 5, surveyStatus: 'inprogress' }))
      expect(wrapper.findComponent({ name: 'FlotoDatePicker' }).props('disabled')).toBe(true)
      expect(itemById(wrapper, 'validity-days-input').props('disabled')).toBe(true)
    })

    it('stays editable while copying a survey regardless of status', () => {
      const wrapper = mountWithStubs(makeForm({ id: 5, surveyStatus: 'inprogress' }), {
        copySurvey: true,
      })
      expect(wrapper.findComponent({ name: 'FlotoDatePicker' }).props('disabled')).toBe(false)
    })
  })

  describe('exclude-technicians availability', () => {
    it('is enabled once an audience is chosen', () => {
      const wrapper = mountWithStubs(makeForm({ requesterGroup: [1] }))
      expect(wrapper.findComponent({ name: 'MCheckbox' }).props('disabled')).toBe(false)
    })

    it('is disabled when no audience is chosen', () => {
      const wrapper = mountWithStubs(makeForm({ requesterGroup: [] }))
      expect(wrapper.findComponent({ name: 'MCheckbox' }).props('disabled')).toBe(true)
    })

    it('is disabled when the audience field is absent entirely', () => {
      const wrapper = mountWithStubs(makeForm({ requesterGroup: undefined }))
      expect(wrapper.findComponent({ name: 'MCheckbox' }).props('disabled')).toBe(true)
    })
  })

  describe('allowedFields filtering', () => {
    it('renders every field when no allow-list is given', () => {
      const wrapper = mountWithStubs()
      expect(itemById(wrapper, 'name-input')).toBeDefined()
      expect(itemById(wrapper, 'description-input')).toBeDefined()
      expect(itemById(wrapper, 'owner-picker')).toBeDefined()
      expect(itemById(wrapper, 'tags-picker')).toBeDefined()
    })

    it('renders only the allow-listed fields', () => {
      const wrapper = mountWithStubs(makeForm(), { allowedFields: ['displayName'] })
      expect(itemById(wrapper, 'name-input')).toBeDefined()
      expect(itemById(wrapper, 'description-input')).toBeUndefined()
      expect(itemById(wrapper, 'survey-start-date-picker')).toBeUndefined()
      expect(itemById(wrapper, 'validity-days-input')).toBeUndefined()
      expect(itemById(wrapper, 'service-catalog-picker')).toBeUndefined()
      expect(itemById(wrapper, 'owner-picker')).toBeUndefined()
      expect(itemById(wrapper, 'department-picker')).toBeUndefined()
      expect(itemById(wrapper, 'location-picker')).toBeUndefined()
      expect(itemById(wrapper, 'tags-picker')).toBeUndefined()
      expect(itemById(wrapper, 'survey-audience-picker')).toBeUndefined()
    })
  })

  describe('audience validation', () => {
    beforeEach(() => {
      vi.useFakeTimers()
    })

    afterEach(() => {
      vi.useRealTimers()
    })

    it('recalculates the audience total on mount', async () => {
      validateAudienceApi.mockResolvedValue({ audienceCount: 120 })
      const formData = makeForm()
      mountWithStubs(formData)
      await flushPromises()
      expect(validateAudienceApi).toHaveBeenCalledWith(formData)
      expect(formData.totalAudience).toBe(120)
    })

    it('recalculates when the audience selection changes', async () => {
      const formData = makeForm()
      const wrapper = mountWithStubs(formData)
      await flushPromises()
      validateAudienceApi.mockClear().mockResolvedValue({ audienceCount: 7 })
      await wrapper
        .findComponent({ name: 'FlotoRequesterGroupPicker' })
        .vm.$emit('update:modelValue', [99])
      await flushAudienceDebounce()
      expect(validateAudienceApi).toHaveBeenCalledTimes(1)
      expect(formData.totalAudience).toBe(7)
    })

    it('recalculates when the exclude-technicians toggle changes', async () => {
      const formData = makeForm()
      const wrapper = mountWithStubs(formData)
      await flushPromises()
      validateAudienceApi.mockClear().mockResolvedValue({ audienceCount: 3 })
      await wrapper.findComponent({ name: 'MCheckbox' }).vm.$emit('update:checked', true)
      await flushAudienceDebounce()
      expect(validateAudienceApi).toHaveBeenCalledTimes(1)
      expect(formData.totalAudience).toBe(3)
    })
  })
})
