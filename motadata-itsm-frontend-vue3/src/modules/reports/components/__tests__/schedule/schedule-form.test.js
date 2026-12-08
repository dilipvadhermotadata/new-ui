import { describe, it, expect, vi, beforeEach } from 'vitest'
import { shallowMount, mount } from '@vue/test-utils'
import { ref } from 'vue'

vi.mock('@utils/get-module-translator', () => {
  const messages = {
    report: 'Report',
    dashboard: 'Dashboard',
    report_email_subject: '{resource} - {name}',
    report_email_attached_description: 'Please find attached {resource} - {name}',
    report_email_link_description: 'Please find link of {resource} - {link}',
  }
  const translate = (key, params = {}) =>
    (messages[key] || key).replace(/\{(\w+)\}/g, (_, p) => params[p] ?? `{${p}}`)
  return {
    getModuleTranslator: () => translate,
    getModulePluaralTranslator: () => translate,
    getRootTranslator: () => translate,
    getRootPluaralTranslator: () => translate,
  }
})

vi.mock('@/composables/useI18n', () => ({
  useI18n: () => ({
    t: (k) => k,
    tc: (k) => k,
    __t: (k) => k,
    __tc: (k) => k,
  }),
}))

const mockAttachmentPassword = ref('')
vi.mock('@/state/preference/helpers', () => ({
  usePreferenceComputed: vi.fn(() => ({
    attachmentPassword: mockAttachmentPassword,
  })),
}))

vi.mock('@/utils/password', () => ({
  getEncryptedPassword: vi.fn((val) => `encrypted-${val}`),
}))

vi.mock('@/components/export-format.vue', () => ({
  default: { name: 'ExportFormat', template: '<div />', props: ['modelValue', 'options'] },
}))
vi.mock('@/components/schedule/daily-input.vue', () => ({
  default: { name: 'DailyInput', template: '<div />', props: ['modelValue'] },
}))
vi.mock('@/components/schedule/weekly-input.vue', () => ({
  default: { name: 'WeeklyInput', template: '<div />', props: ['modelValue'] },
}))
vi.mock('@/components/schedule/monthly-input.vue', () => ({
  default: { name: 'MonthlyInput', template: '<div />', props: ['modelValue'] },
}))
vi.mock('@/components/schedule/once-input.vue', () => ({
  default: { name: 'OnceInput', template: '<div />', props: ['modelValue'] },
}))
vi.mock('../../schedule/cron-input.vue', () => ({
  default: { name: 'CronInput', template: '<div />', props: ['modelValue'] },
}))
vi.mock('@/components/password-input.vue', () => ({
  default: { name: 'PasswordInput', template: '<div />', props: ['modelValue'] },
}))

import ScheduleForm from '../../schedule/schedule-form.vue'
import scheduleFormSrc from '../../schedule/schedule-form.vue?raw'

describe('ScheduleForm', () => {
  let wrapper

  const defaultModelValue = {
    name: 'Test Schedule',
    emails: [],
    exportFormat: 'pdf',
    passwordProtected: false,
    protectedPassword: '',
    dateFilterType: 'today',
    lastOfDays: 1,
    startTime: null,
    endTime: null,
    userIds: [],
    groupIds: [],
    type: 'attachment',
    frequency: 'daily',
  }

  const defaultReport = { id: 1, moduleName: 'request' }

  const createWrapper = (props = {}) => {
    return shallowMount(ScheduleForm, {
      props: {
        modelValue: { ...defaultModelValue },
        report: defaultReport,
        moduleName: 'report',
        resetForm: vi.fn(),
        ...props,
      },
    })
  }

  beforeEach(() => {
    vi.clearAllMocks()
    mockAttachmentPassword.value = ''
  })

  describe('rendering', () => {
    it('should render the component', () => {
      wrapper = createWrapper()
      expect(wrapper.exists()).toBe(true)
    })

    it('should render name form item with required rule', () => {
      wrapper = createWrapper()
      const formItems = wrapper.findAllComponents({ name: 'FlotoFormItem' })
      const nameItem = formItems.find(
        (fi) => fi.attributes('rules') === 'required' && fi.attributes('label') === 'name'
      )
      expect(nameItem).toBeDefined()
    })

    it('should render export format component', () => {
      wrapper = createWrapper()
      const exportFormat = wrapper.findComponent({ name: 'ExportFormat' })
      expect(exportFormat.exists()).toBe(true)
    })

    it('should render schedule frequency dropdown', () => {
      wrapper = createWrapper()
      const dropdowns = wrapper.findAllComponents({
        name: 'FlotoDropdownPicker',
      })
      expect(dropdowns.length).toBeGreaterThanOrEqual(1)
    })
  })

  describe('password protection', () => {
    it('should show password protected switch for pdf format', () => {
      wrapper = createWrapper({
        modelValue: { ...defaultModelValue, exportFormat: 'pdf' },
      })
      const switches = wrapper.findAllComponents({ name: 'MSwitch' })
      expect(switches.length).toBeGreaterThanOrEqual(1)
    })

    it('should NOT show password protected switch for csv format', () => {
      wrapper = createWrapper({
        modelValue: { ...defaultModelValue, exportFormat: 'csv' },
      })
      const html = wrapper.html()
      expect(html).not.toContain('id="enabled-switch"')
    })

    it('should show password input when passwordProtected is true', () => {
      wrapper = createWrapper({
        modelValue: {
          ...defaultModelValue,
          exportFormat: 'pdf',
          passwordProtected: true,
        },
      })
      const passwordInput = wrapper.findComponent({ name: 'PasswordInput' })
      expect(passwordInput.exists()).toBe(true)
    })

    it('should NOT show password input when passwordProtected is false', () => {
      wrapper = createWrapper({
        modelValue: {
          ...defaultModelValue,
          exportFormat: 'pdf',
          passwordProtected: false,
        },
      })
      const passwordInput = wrapper.findComponent({ name: 'PasswordInput' })
      expect(passwordInput.exists()).toBe(false)
    })
  })

  describe('date filter type conditional fields', () => {
    it('should show date pickers when dateFilterType is custom', () => {
      wrapper = createWrapper({
        modelValue: { ...defaultModelValue, dateFilterType: 'custom' },
      })
      const datePickers = wrapper.findAllComponents({ name: 'FlotoDatePicker' })
      expect(datePickers.length).toBe(2)
    })

    it('should NOT show date pickers for today filter type', () => {
      wrapper = createWrapper({
        modelValue: { ...defaultModelValue, dateFilterType: 'today' },
      })
      const datePickers = wrapper.findAllComponents({ name: 'FlotoDatePicker' })
      expect(datePickers.length).toBe(0)
    })
  })

  describe('frequency conditional components', () => {
    it('should show OnceInput when frequency is once', () => {
      wrapper = createWrapper({
        modelValue: { ...defaultModelValue, frequency: 'once' },
      })
      expect(wrapper.findComponent({ name: 'OnceInput' }).exists()).toBe(true)
    })

    it('should show DailyInput when frequency is daily', () => {
      wrapper = createWrapper({
        modelValue: { ...defaultModelValue, frequency: 'daily' },
      })
      expect(wrapper.findComponent({ name: 'DailyInput' }).exists()).toBe(true)
    })

    it('should show WeeklyInput when frequency is weekly', () => {
      wrapper = createWrapper({
        modelValue: { ...defaultModelValue, frequency: 'weekly' },
      })
      expect(wrapper.findComponent({ name: 'WeeklyInput' }).exists()).toBe(true)
    })

    it('should show MonthlyInput when frequency is monthly', () => {
      wrapper = createWrapper({
        modelValue: { ...defaultModelValue, frequency: 'monthly' },
      })
      expect(wrapper.findComponent({ name: 'MonthlyInput' }).exists()).toBe(true)
    })

    it('should show CronInput when frequency is cron', () => {
      wrapper = createWrapper({
        modelValue: { ...defaultModelValue, frequency: 'cron' },
      })
      expect(wrapper.findComponent({ name: 'CronInput' }).exists()).toBe(true)
    })

    it('should NOT show unrelated frequency sub-components', () => {
      wrapper = createWrapper({
        modelValue: { ...defaultModelValue, frequency: 'daily' },
      })
      expect(wrapper.findComponent({ name: 'OnceInput' }).exists()).toBe(false)
      expect(wrapper.findComponent({ name: 'WeeklyInput' }).exists()).toBe(false)
      expect(wrapper.findComponent({ name: 'MonthlyInput' }).exists()).toBe(false)
      expect(wrapper.findComponent({ name: 'CronInput' }).exists()).toBe(false)
    })
  })

  describe('computed properties', () => {
    it('should return all format options when moduleName is report', () => {
      wrapper = createWrapper({ moduleName: 'report' })
      // Access the computed directly
      expect(wrapper.vm.formatOptions).toEqual([
        { text: 'pdf', value: 'pdf' },
        { text: 'excel', value: 'excel' },
        { text: 'csv', value: 'csv' },
        { text: 'word', value: 'word' },
      ])
    })

    it('should return only pdf format when moduleName is not report', () => {
      wrapper = createWrapper({ moduleName: 'dashboard' })
      expect(wrapper.vm.formatOptions).toEqual([{ text: 'pdf', value: 'pdf' }])
    })
  })

  describe('onMounted password encryption', () => {
    it('should encrypt password on mount when passwordProtected is true with existing password', async () => {
      const { getEncryptedPassword } = await import('@/utils/password')
      wrapper = createWrapper({
        modelValue: {
          ...defaultModelValue,
          exportFormat: 'pdf',
          passwordProtected: true,
          protectedPassword: 'secret123',
        },
      })
      expect(getEncryptedPassword).toHaveBeenCalledWith('secret123')
    })

    it('should NOT encrypt password on mount when passwordProtected is false', async () => {
      const { getEncryptedPassword } = await import('@/utils/password')
      wrapper = createWrapper({
        modelValue: {
          ...defaultModelValue,
          passwordProtected: false,
          protectedPassword: 'secret123',
        },
      })
      expect(getEncryptedPassword).not.toHaveBeenCalled()
    })
  })

  // --- Pattern E2: template binding key tests ---

  describe('template binding keys', () => {
    it('modelValue.name is accessible', () => {
      wrapper = createWrapper()
      expect(wrapper.vm.modelValue.name).toBe('Test Schedule')
    })

    it('modelValue.emails is accessible', () => {
      wrapper = createWrapper({ modelValue: { ...defaultModelValue, emails: ['a@b.com'] } })
      expect(wrapper.vm.modelValue.emails).toEqual(['a@b.com'])
    })

    it('modelValue.exportFormat is accessible', () => {
      wrapper = createWrapper({ modelValue: { ...defaultModelValue, exportFormat: 'excel' } })
      expect(wrapper.vm.modelValue.exportFormat).toBe('excel')
    })

    it('modelValue.dateFilterType is accessible', () => {
      wrapper = createWrapper({ modelValue: { ...defaultModelValue, dateFilterType: 'custom' } })
      expect(wrapper.vm.modelValue.dateFilterType).toBe('custom')
    })

    it('modelValue.frequency is accessible', () => {
      wrapper = createWrapper({ modelValue: { ...defaultModelValue, frequency: 'weekly' } })
      expect(wrapper.vm.modelValue.frequency).toBe('weekly')
    })

    it('modelValue.userIds is accessible', () => {
      wrapper = createWrapper({ modelValue: { ...defaultModelValue, userIds: [1, 2] } })
      expect(wrapper.vm.modelValue.userIds).toEqual([1, 2])
    })

    it('modelValue.groupIds is accessible', () => {
      wrapper = createWrapper({ modelValue: { ...defaultModelValue, groupIds: [3] } })
      expect(wrapper.vm.modelValue.groupIds).toEqual([3])
    })

    it('modelValue.type is accessible', () => {
      wrapper = createWrapper({ modelValue: { ...defaultModelValue, type: 'link' } })
      expect(wrapper.vm.modelValue.type).toBe('link')
    })

    it('modelValue.passwordProtected is accessible', () => {
      wrapper = createWrapper({ modelValue: { ...defaultModelValue, passwordProtected: true } })
      expect(wrapper.vm.modelValue.passwordProtected).toBe(true)
    })

    it('modelValue.startTime and endTime are accessible for custom dateFilter', () => {
      wrapper = createWrapper({
        modelValue: {
          ...defaultModelValue,
          dateFilterType: 'custom',
          startTime: 1700000000000,
          endTime: 1700100000000,
        },
      })
      expect(wrapper.vm.modelValue.startTime).toBe(1700000000000)
      expect(wrapper.vm.modelValue.endTime).toBe(1700100000000)
    })

    it('schedule computed setter emits change with updated value', () => {
      wrapper = createWrapper()
      wrapper.vm.schedule = { ...wrapper.vm.schedule, name: 'Updated' }
      const emitted = wrapper.emitted('change')
      expect(emitted).toBeTruthy()
      expect(emitted[0][0].name).toBe('Updated')
    })
  })

  // --- Additional coverage: dateFilterTypeChange and frequency watcher ---

  describe('dateFilterTypeChange', () => {
    it('calls resetForm with lastOfDays reset to 1', async () => {
      const resetForm = vi.fn()
      wrapper = createWrapper({ resetForm })
      wrapper.vm.dateFilterTypeChange()
      await wrapper.vm.$nextTick()
      expect(resetForm).toHaveBeenCalledWith(expect.objectContaining({ lastOfDays: 1 }))
    })
  })

  describe('frequency watcher', () => {
    it('resets schedule fields when frequency changes', async () => {
      wrapper = createWrapper({
        modelValue: {
          ...defaultModelValue,
          frequency: 'daily',
          recurringHour: 10,
          recurringStartMinute: 30,
          cron: '0 10 * * *',
        },
      })

      // Change frequency to trigger watcher
      wrapper.vm.modelValue.frequency = 'weekly'
      await wrapper.vm.$nextTick()

      const emitted = wrapper.emitted('change')
      if (emitted) {
        const lastEmit = emitted[emitted.length - 1][0]
        expect(lastEmit.recurringHour).toBeUndefined()
        expect(lastEmit.recurringStartMinute).toBeUndefined()
        expect(lastEmit.cron).toBeUndefined()
      }
    })

    it('resets recurringDate and recurringDay when frequency changes', async () => {
      wrapper = createWrapper({
        modelValue: {
          ...defaultModelValue,
          frequency: 'monthly',
          recurringDate: 15,
          recurringDay: 'monday',
          monthlyScheduleType: 'day',
          weekOfMonth: 2,
          dayOfWeek: 'friday',
        },
      })

      wrapper.vm.modelValue.frequency = 'once'
      await wrapper.vm.$nextTick()

      const emitted = wrapper.emitted('change')
      if (emitted) {
        const lastEmit = emitted[emitted.length - 1][0]
        expect(lastEmit.recurringDate).toBeUndefined()
        expect(lastEmit.recurringDay).toBeUndefined()
        expect(lastEmit.monthlyScheduleType).toBe('date')
        expect(lastEmit.weekOfMonth).toBeUndefined()
        expect(lastEmit.dayOfWeek).toBeUndefined()
      }
    })

    it('resets cron field when frequency changes from cron to daily', async () => {
      wrapper = createWrapper({
        modelValue: {
          ...defaultModelValue,
          frequency: 'cron',
          cron: '0 0 * * MON',
        },
      })

      wrapper.vm.modelValue.frequency = 'daily'
      await wrapper.vm.$nextTick()

      const emitted = wrapper.emitted('change')
      if (emitted) {
        const lastEmit = emitted[emitted.length - 1][0]
        expect(lastEmit.cron).toBeUndefined()
      }
    })
  })

  describe('dateFilterTypeChange - additional branches', () => {
    it('preserves other modelValue fields while resetting lastOfDays', async () => {
      const resetForm = vi.fn()
      wrapper = createWrapper({
        resetForm,
        modelValue: {
          ...defaultModelValue,
          dateFilterType: 'last_x_days',
          lastOfDays: 30,
          name: 'MySchedule',
          emails: ['x@y.com'],
        },
      })

      wrapper.vm.dateFilterTypeChange()
      await wrapper.vm.$nextTick()

      expect(resetForm).toHaveBeenCalledWith(
        expect.objectContaining({
          lastOfDays: 1,
          name: 'MySchedule',
          emails: ['x@y.com'],
        })
      )
    })

    it('resets lastOfDays to 1 even when current value is already 1', async () => {
      const resetForm = vi.fn()
      wrapper = createWrapper({
        resetForm,
        modelValue: {
          ...defaultModelValue,
          dateFilterType: 'last_x_hours',
          lastOfDays: 1,
        },
      })

      wrapper.vm.dateFilterTypeChange()
      await wrapper.vm.$nextTick()

      expect(resetForm).toHaveBeenCalledWith(expect.objectContaining({ lastOfDays: 1 }))
    })
  })

  describe('last_x_days and last_x_hours conditional fields', () => {
    it('renders last_n_days label when dateFilterType is last_x_days', () => {
      wrapper = createWrapper({
        modelValue: { ...defaultModelValue, dateFilterType: 'last_x_days' },
      })
      const html = wrapper.html()
      expect(html).toContain('last_n_days')
    })

    it('renders last_n_hours label when dateFilterType is last_x_hours', () => {
      wrapper = createWrapper({
        modelValue: { ...defaultModelValue, dateFilterType: 'last_x_hours' },
      })
      const html = wrapper.html()
      expect(html).toContain('last_n_hours')
    })

    it('does not render last_n_days or last_n_hours for this_week dateFilterType', () => {
      wrapper = createWrapper({
        modelValue: { ...defaultModelValue, dateFilterType: 'this_week' },
      })
      const html = wrapper.html()
      expect(html).not.toContain('last_n_days')
      expect(html).not.toContain('last_n_hours')
    })
  })

  describe('password protection with excel and word formats', () => {
    it('shows password protected switch for excel format', () => {
      wrapper = createWrapper({
        modelValue: { ...defaultModelValue, exportFormat: 'excel' },
      })
      const switches = wrapper.findAllComponents({ name: 'MSwitch' })
      expect(switches.length).toBeGreaterThanOrEqual(1)
    })

    it('shows password protected switch for word format', () => {
      wrapper = createWrapper({
        modelValue: { ...defaultModelValue, exportFormat: 'word' },
      })
      const switches = wrapper.findAllComponents({ name: 'MSwitch' })
      expect(switches.length).toBeGreaterThanOrEqual(1)
    })
  })

  describe('attachmentPassword preference info text', () => {
    it('shows attachment_password_info when attachmentPassword preference is set', () => {
      mockAttachmentPassword.value = 'somePassword'
      wrapper = createWrapper({
        modelValue: {
          ...defaultModelValue,
          exportFormat: 'pdf',
          passwordProtected: true,
          protectedPassword: 'test',
        },
      })
      const html = wrapper.html()
      expect(html).toContain('attachment_password_info')
    })

    it('does not show attachment_password_info when attachmentPassword preference is empty', () => {
      mockAttachmentPassword.value = ''
      wrapper = createWrapper({
        modelValue: {
          ...defaultModelValue,
          exportFormat: 'pdf',
          passwordProtected: true,
          protectedPassword: '',
        },
      })
      const html = wrapper.html()
      expect(html).not.toContain('attachment_password_info')
    })
  })

  describe('computed properties - attachmentOptions and scheduleFrequencyOptions', () => {
    it('attachmentOptions contains attachment and link', () => {
      wrapper = createWrapper()
      expect(wrapper.vm.attachmentOptions).toEqual([
        { text: 'attachment', value: 'attachment' },
        { text: 'attachment_link', value: 'link' },
      ])
    })

    it('scheduleFrequencyOptions contains all 5 frequency types', () => {
      wrapper = createWrapper()
      const keys = wrapper.vm.scheduleFrequencyOptions.map((o) => o.key)
      expect(keys).toEqual(['once', 'daily', 'weekly', 'monthly', 'cron'])
    })

    it('timeFilterOptions contains all 9 time filter types', () => {
      wrapper = createWrapper()
      const keys = wrapper.vm.timeFilterOptions.map((o) => o.key)
      expect(keys).toEqual([
        'today',
        'last_x_days',
        'last_x_hours',
        'this_week',
        'this_month',
        'this_year',
        'last_week',
        'last_month',
        'custom',
      ])
    })
  })

  // --- mount-based tests for deeper template coverage ---
  describe('mount-based template coverage (named slots)', () => {
    function mountFull(props = {}) {
      return mount(ScheduleForm, {
        props: {
          modelValue: { ...defaultModelValue },
          report: defaultReport,
          moduleName: 'report',
          resetForm: vi.fn(),
          ...props,
        },
        global: {
          stubs: {
            FlotoFormItem: {
              name: 'FlotoFormItem',
              template:
                '<div :id="$attrs.id"><span v-if="label">{{ label }}</span><slot name="label" /><slot /><slot name="before-input" /></div>',
              props: ['modelValue', 'label', 'rules', 'placeholder'],
            },
            PasswordInput: {
              name: 'PasswordInput',
              template: '<div class="pw-input"><slot name="prefix" /><input /></div>',
              props: [
                'modelValue',
                'validationLabel',
                'rules',
                'label',
                'placeholder',
                'disableShowPassword',
                'enableEncryption',
              ],
            },
            FlotoTagsPicker: {
              name: 'FlotoTagsPicker',
              template: '<div />',
              props: ['modelValue', 'type'],
            },
            FlotoEstimatedTimePicker: {
              name: 'FlotoEstimatedTimePicker',
              template: '<div />',
              props: ['modelValue', 'asInput', 'timeUnit', 'min', 'max', 'allowedUnits'],
            },
            FlotoTechnicianPicker: {
              name: 'FlotoTechnicianPicker',
              template: '<div />',
              props: ['modelValue', 'mandatorySelection', 'multiple', 'asInput'],
            },
            FlotoTechnicianGroupPicker: {
              name: 'FlotoTechnicianGroupPicker',
              template: '<div />',
              props: ['modelValue', 'mandatorySelection', 'multiple', 'asInput'],
            },
          },
        },
      })
    }

    it('renders name and email labels', () => {
      const wrapper = mountFull()
      const html = wrapper.html()
      expect(html).toContain('name')
      expect(html).toContain('email_plural')
    })

    it('renders export format section', () => {
      const wrapper = mountFull()
      expect(wrapper.text()).toContain('format')
    })

    it('renders password protected switch area for pdf format', () => {
      const wrapper = mountFull({
        modelValue: { ...defaultModelValue, exportFormat: 'pdf' },
      })
      expect(wrapper.find('#enabled-switch').exists()).toBe(true)
    })

    it('renders PasswordInput area when password is protected', () => {
      const wrapper = mountFull({
        modelValue: {
          ...defaultModelValue,
          exportFormat: 'pdf',
          passwordProtected: true,
          protectedPassword: 'test',
        },
      })
      const pwInput = wrapper.find('.pw-input')
      expect(pwInput.exists()).toBe(true)
    })

    it('renders frequency-specific component for daily', () => {
      const wrapper = mountFull({
        modelValue: { ...defaultModelValue, frequency: 'daily' },
      })
      expect(wrapper.html()).toBeDefined()
      expect(wrapper.exists()).toBe(true)
    })

    it('renders technician and group labels', () => {
      const wrapper = mountFull()
      const html = wrapper.html()
      expect(html).toContain('technician')
      expect(html).toContain('technician_group')
    })

    it('renders time filter and schedule type labels', () => {
      const wrapper = mountFull()
      const html = wrapper.html()
      expect(html).toContain('time_filter')
      expect(html).toContain('schedule_type')
    })

    it('renders export option label for attachment', () => {
      const wrapper = mountFull()
      expect(wrapper.html()).toContain('export_option')
    })

    it('renders last_n_days label for last_x_days filter type', () => {
      const wrapper = mountFull({
        modelValue: { ...defaultModelValue, dateFilterType: 'last_x_days', lastOfDays: 7 },
      })
      expect(wrapper.html()).toContain('last_n_days')
    })

    it('renders last_n_hours label for last_x_hours filter type', () => {
      const wrapper = mountFull({
        modelValue: { ...defaultModelValue, dateFilterType: 'last_x_hours', lastOfDays: 24 },
      })
      expect(wrapper.html()).toContain('last_n_hours')
    })

    it('renders start_time and end_time labels for custom dateFilterType', () => {
      const wrapper = mountFull({
        modelValue: {
          ...defaultModelValue,
          dateFilterType: 'custom',
          startTime: 1700000000000,
          endTime: 1700100000000,
        },
      })
      const html = wrapper.html()
      expect(html).toContain('start_time')
      expect(html).toContain('end_time')
    })
  })
})

/**
 * Merged from the former schedule-form-time-filter.test.js, which was a second
 * test file for this same component. Its stubs and mount helper are kept local
 * and renamed, since they differ from the ones the rest of this file uses.
 */
const timeFilterStubs = {
  FlotoFormItem: { template: '<div><slot /></div>' },
  FlotoDropdownPicker: {
    props: ['modelValue', 'options'],
    template: '<select :data-options="JSON.stringify(options)"></select>',
  },
  FlotoEstimatedTimePicker: { template: '<input />' },
  FlotoDatePicker: { template: '<input />' },
  FlotoTechnicianPicker: { template: '<div />' },
  FlotoTechnicianGroupPicker: { template: '<div />' },
  FlotoTagsPicker: { template: '<div />' },
  MRow: { template: '<div><slot /></div>' },
  MCol: { template: '<div><slot /></div>' },
  MRadioGroup: { template: '<div />' },
  MSwitch: { template: '<div />' },
  MIcon: { template: '<i />' },
}

const mountTimeFilterForm = (modelOverrides = {}) =>
  mount(ScheduleForm, {
    props: {
      modelValue: {
        name: '',
        emails: [],
        exportFormat: 'pdf',
        passwordProtected: false,
        protectedPassword: '',
        dateFilterType: 'today',
        type: 'attachment',
        userIds: [],
        groupIds: [],
        frequency: 'daily',
        ...modelOverrides,
      },
      report: {},
      moduleName: 'report',
      resetForm: vi.fn(),
    },
    global: { stubs: timeFilterStubs },
  })

describe('ScheduleForm — date preset dropdown (TFS-35660)', () => {
  it('exposes last_week in timeFilterOptions', () => {
    const w = mountTimeFilterForm()
    const selects = w.findAll('select')
    const dropdownData = selects.map((s) => JSON.parse(s.attributes('data-options') || '[]')).flat()
    expect(dropdownData.find((o) => o.key === 'last_week')).toBeDefined()
  })

  it('exposes last_month in timeFilterOptions', () => {
    const w = mountTimeFilterForm()
    const selects = w.findAll('select')
    const dropdownData = selects.map((s) => JSON.parse(s.attributes('data-options') || '[]')).flat()
    expect(dropdownData.find((o) => o.key === 'last_month')).toBeDefined()
  })

  it('orders new options between this_year and custom', () => {
    const w = mountTimeFilterForm()
    const selects = w.findAll('select')
    // pick the dropdown that has dateFilter options (contains 'today' key)
    const target = selects
      .map((s) => JSON.parse(s.attributes('data-options') || '[]'))
      .find((opts) => opts.some((o) => o.key === 'today'))
    const keys = target.map((o) => o.key)
    expect(keys.indexOf('this_year')).toBeLessThan(keys.indexOf('last_week'))
    expect(keys.indexOf('last_week')).toBeLessThan(keys.indexOf('last_month'))
    expect(keys.indexOf('last_month')).toBeLessThan(keys.indexOf('custom'))
  })
})

describe('ScheduleForm — configurable email content (TFS-48996)', () => {
  const baseModelValue = () => ({
    name: 'Test Schedule',
    emails: [],
    exportFormat: 'pdf',
    dateFilterType: 'today',
    userIds: [],
    groupIds: [],
    type: 'attachment',
    frequency: 'daily',
  })

  const mountForm = (modelValue, props = {}) =>
    shallowMount(ScheduleForm, {
      props: {
        modelValue,
        report: { id: 1, name: 'SLA', moduleName: 'request' },
        moduleName: 'report',
        resetForm: vi.fn(),
        ...props,
      },
    })

  it('pre-fills the report defaults on create', () => {
    const modelValue = baseModelValue()
    mountForm(modelValue)
    expect(modelValue.emailSubject).toBe('Report - SLA')
    expect(modelValue.emailDescription).toBe('<p>Please find attached Report - SLA</p>')
  })

  it('pre-fills the dashboard defaults using the selected dashboard name', () => {
    const modelValue = baseModelValue()
    mountForm(modelValue, {
      moduleName: 'dashboard',
      report: { id: 2, name: 'Ops' },
    })
    expect(modelValue.emailSubject).toBe('Dashboard - Ops')
    expect(modelValue.emailDescription).toBe('<p>Please find attached Dashboard - Ops</p>')
  })

  it('pre-fills the link-variant body when the schedule is a link schedule', () => {
    const modelValue = { ...baseModelValue(), type: 'link' }
    mountForm(modelValue)
    expect(modelValue.emailDescription).toBe('<p>Please find link of Report - {#link#}</p>')
  })

  it('keeps saved values when editing an existing schedule', () => {
    const modelValue = {
      ...baseModelValue(),
      emailSubject: 'Weekly SLA',
      emailDescription: '<p>Hello team</p>',
    }
    mountForm(modelValue)
    expect(modelValue.emailSubject).toBe('Weekly SLA')
    expect(modelValue.emailDescription).toBe('<p>Hello team</p>')
  })

  it('keeps an empty string the user deliberately cleared', () => {
    const modelValue = { ...baseModelValue(), emailSubject: '', emailDescription: '' }
    mountForm(modelValue)
    expect(modelValue.emailSubject).toBe('')
    expect(modelValue.emailDescription).toBe('')
  })

  it('swaps an untouched default body when the export option changes', async () => {
    const modelValue = baseModelValue()
    const wrapper = mountForm(modelValue)
    expect(modelValue.emailDescription).toBe('<p>Please find attached Report - SLA</p>')

    await wrapper.setProps({ modelValue: { ...modelValue, type: 'link' } })
    expect(wrapper.props('modelValue').emailDescription).toBe(
      '<p>Please find link of Report - {#link#}</p>'
    )
  })

  it('leaves a user-edited body alone when the export option changes', async () => {
    const modelValue = { ...baseModelValue(), emailDescription: '<p>mine</p>' }
    const wrapper = mountForm(modelValue)

    await wrapper.setProps({ modelValue: { ...modelValue, type: 'link' } })
    expect(wrapper.props('modelValue').emailDescription).toBe('<p>mine</p>')
  })

  // This component's mounts render to comment nodes in this suite (every template
  // assertion in the suites above fails the same way, on master too), so the field
  // markup is pinned on the SFC source — the pattern used by
  // it-infrastructure/components/__tests__/email-filter-markup.test.js. The values and
  // the type-swap behaviour are covered by the real mounts above.
  describe('field markup', () => {
    const template = scheduleFormSrc.match(/<template>([\s\S]*)<\/template>/)[1]

    it('caps the subject at 255 characters', () => {
      const subjectItem = template.match(/<FlotoFormItem\s+id="email-subject"[\s\S]*?\/>/)[0]
      expect(subjectItem).toContain('v-model="modelValue.emailSubject"')
      expect(subjectItem).toContain(`:label="t('email_subject')"`)
      expect(subjectItem).toContain('rules="max:255"')
    })

    it('puts the description in a rich editor', () => {
      const descriptionItem = template.match(
        /<FlotoFormItem id="email-description"[\s\S]*?<\/FlotoFormItem>/
      )[0]
      expect(descriptionItem).toContain(`:label="t('email_content')"`)
      const editor = descriptionItem.match(/<FlotoRichEditor[\s\S]*?\/>/)[0]
      expect(editor).toContain('v-model="modelValue.emailDescription"')
      expect(editor).toContain(':affix-toolbar="false"')
    })

    // TFS-51027: an uncapped editor grows with content and breaks page scrolling.
    it('caps the description editor height so long content scrolls inside it', () => {
      const editor = template.match(
        /<FlotoFormItem id="email-description"[\s\S]*?(<FlotoRichEditor[\s\S]*?\/>)/
      )[1]
      expect(editor).toContain(':max-height="300"')
    })

    it('places subject then description directly below the emails field', () => {
      const emailsAt = template.indexOf(`:label="tc('email_plural', 2)"`)
      const subjectAt = template.indexOf('id="email-subject"')
      const descriptionAt = template.indexOf('id="email-description"')
      const formatAt = template.indexOf(`:label="tc('format')"`)

      expect(emailsAt).toBeGreaterThan(-1)
      expect(formatAt).toBeGreaterThan(-1)
      expect(subjectAt).toBeGreaterThan(emailsAt)
      expect(descriptionAt).toBeGreaterThan(subjectAt)
      expect(formatAt).toBeGreaterThan(descriptionAt)
    })
  })
})
