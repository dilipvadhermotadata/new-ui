import { describe, it, expect, vi, beforeEach } from 'vitest'
import { shallowMount } from '@vue/test-utils'

const h = vi.hoisted(() => ({
  osRefresh: vi.fn(),
  compRefresh: vi.fn(),
  leaf: (name) => ({ default: { name, template: '<i />' } }),
  schedule: (name) => ({
    default: { name, props: ['modelValue'], emits: ['update:modelValue'], template: '<i />' },
  }),
}))

vi.mock('@/composables/useI18n', () => ({
  useI18n: () => ({
    t: (k, p) => (p ? `t:${k}:${p.count}` : `t:${k}`),
    __t: (k) => `__t:${k}`,
    tc: (k) => `tc:${k}`,
    __tc: (k) => `__tc:${k}`,
  }),
}))
vi.mock('@utils/table', () => ({ calculateTableHeight: (n) => n * 10 + 5 }))

vi.mock('@components/data-picker/patch-category-picker.vue', () => h.leaf('PatchCategoryPicker'))
vi.mock('@components/data-picker/patch-severity-picker.vue', () => h.leaf('PatchSeverityPicker'))
vi.mock('@components/data-picker/osplatform-picker.vue', () => ({
  default: { name: 'OsPlatformPicker', props: ['disabled'], template: '<i />' },
}))
vi.mock('@components/data-picker/deployment-policy-picker.vue', () =>
  h.leaf('DeploymentPolicyPicker')
)
vi.mock(
  '@components/os-application-selection-component/os-application-selection-component.vue',
  () => ({
    default: {
      name: 'OsApplicationSelectionComponent',
      props: ['platformName'],
      methods: { refresh: (...a) => h.osRefresh(...a) },
      template: '<i />',
    },
  })
)
vi.mock('@components/computer-selection-component/computer-selection-component.vue', () => ({
  default: {
    name: 'ComputerSelectionComponent',
    props: ['platform'],
    methods: { refresh: (...a) => h.compRefresh(...a) },
    template: '<i />',
  },
}))
vi.mock('@components/deployment-target/deployment-target.vue', () =>
  h.leaf('DeploymentTargetComponent')
)
vi.mock('@components/schedule/once-input.vue', () => h.schedule('OnceInput'))
vi.mock('@components/schedule/daily-input.vue', () => h.schedule('DailyInput'))
vi.mock('@components/schedule/weekly-input.vue', () => h.schedule('WeeklyInput'))
vi.mock('@components/schedule/monthly-input.vue', () => h.schedule('MonthlyInput'))
vi.mock('@components/schedule/interval-input.vue', () => h.schedule('IntervalInput'))

import Form from '../automatic-patch-deployment-form.vue'

const mountForm = (formData = {}, resetForm = vi.fn()) => {
  const wrapper = shallowMount(Form, {
    props: {
      formData: { appSelectionType: 'all_application', platform: 'windows', ...formData },
      resetForm,
    },
    global: {
      stubs: {
        FlotoFormItem: {
          name: 'FlotoFormItem',
          props: ['id', 'rules'],
          template: '<div :data-id="id"><slot /></div>',
        },
        MCol: { template: '<div><slot /></div>' },
        MRow: { template: '<div><slot /></div>' },
        MRadioGroup: { name: 'MRadioGroup', props: ['options'], template: '<i />' },
        MSwitch: true,
        MInputGroup: true,
        MInputNumber: true,
        MDivider: true,
        OsApplicationSelectionComponent: {
          name: 'OsApplicationSelectionComponent',
          props: ['platformName'],
          methods: { refresh: (...a) => h.osRefresh(...a) },
          template: '<i />',
        },
        ComputerSelectionComponent: {
          name: 'ComputerSelectionComponent',
          props: ['platform'],
          methods: { refresh: (...a) => h.compRefresh(...a) },
          template: '<i />',
        },
        FlotoTechnicianPicker: true,
        FlotoEstimatedTimePicker: true,
        FlotoDropdownPicker: { name: 'FlotoDropdownPicker', props: ['options'], template: '<i />' },
      },
    },
  })
  return { wrapper, resetForm }
}
const item = (w, id) => w.findAll('[data-id]').find((n) => n.attributes('data-id') === id)
const formItem = (w, id) =>
  w.findAllComponents({ name: 'FlotoFormItem' }).find((c) => c.props('id') === id)

beforeEach(() => vi.clearAllMocks())

describe('automatic patch deployment form fields', () => {
  it('lists the three application selection modes and five schedule types', () => {
    const { wrapper } = mountForm()
    expect(
      wrapper
        .findComponent({ name: 'MRadioGroup' })
        .props('options')
        .map((o) => o.value)
    ).toEqual(['all_application', 'inclusion_app', 'exclusion_app'])
    expect(
      wrapper
        .findComponent({ name: 'FlotoDropdownPicker' })
        .props('options')
        .map((o) => o.key)
    ).toEqual(['once', 'daily', 'weekly', 'monthly', 'interval'])
  })

  it.each([
    ['all_application', false],
    ['inclusion_app', true],
    ['exclusion_app', true],
  ])('app selection %s -> application list visible=%s', (type, visible) => {
    const { wrapper } = mountForm({ appSelectionType: type, platform: 'linux' })
    const picker = wrapper.findComponent({ name: 'OsApplicationSelectionComponent' })
    expect(picker.exists()).toBe(visible)
    if (visible) expect(picker.props('platformName')).toBe('linux')
  })

  it.each([
    [{ id: 5 }, 5],
    [{}, undefined],
  ])('platform picker is locked for existing records %j', (extra, disabled) => {
    const { wrapper } = mountForm(extra)
    expect(wrapper.findComponent({ name: 'OsPlatformPicker' }).props('disabled')).toBe(disabled)
  })

  it('passes the platform to the endpoint selector', () => {
    expect(
      mountForm({ platform: 'mac' })
        .wrapper.findComponent({ name: 'ComputerSelectionComponent' })
        .props('platform')
    ).toBe('mac')
  })

  it.each([
    [true, true],
    [false, false],
    [undefined, false],
  ])('enableRetryForFail=%s -> retry count field=%s', (flag, shown) => {
    const { wrapper } = mountForm({ enableRetryForFail: flag })
    expect(!!item(wrapper, 'retry-count-input')).toBe(shown)
  })
})

describe('automatic patch deployment form schedule inputs', () => {
  it.each([
    ['once', 'OnceInput'],
    ['daily', 'DailyInput'],
    ['weekly', 'WeeklyInput'],
    ['monthly', 'MonthlyInput'],
    ['interval', 'IntervalInput'],
  ])('frequency %s renders only %s and re-emits its updates', (frequency, name) => {
    const { wrapper } = mountForm({ frequency })
    const all = ['OnceInput', 'DailyInput', 'WeeklyInput', 'MonthlyInput', 'IntervalInput']
    all.forEach((n) => expect(wrapper.findComponent({ name: n }).exists()).toBe(n === name))
    const input = wrapper.findComponent({ name })
    expect(input.props('modelValue')).toMatchObject({ frequency })
    input.vm.$emit('update:modelValue', { frequency, hour: 3 })
    expect(wrapper.emitted('update:formData')[0]).toEqual([{ frequency, hour: 3 }])
  })

  it('renders no schedule input without a frequency', () => {
    const { wrapper } = mountForm()
    expect(wrapper.findComponent({ name: 'OnceInput' }).exists()).toBe(false)
  })
})

describe('automatic patch deployment form target validation', () => {
  it.each([
    [{ endPointIds: [] }, { required: true }],
    [{ endPointIds: undefined }, { required: true }],
    [{ endPointIds: [1] }, {}],
  ])('remote office rules for %j', (data, rules) => {
    expect(formItem(mountForm(data).wrapper, 'computer-scope-rests-input').props('rules')).toEqual(
      rules
    )
  })

  it.each([
    [{ computerScopeRests: [] }, { required: true }],
    [{ computerScopeRests: undefined }, { required: true }],
    [{ computerScopeRests: [1] }, {}],
  ])('endpoint rules for %j', (data, rules) => {
    expect(formItem(mountForm(data).wrapper, 'agent-ids-input').props('rules')).toEqual(rules)
  })

  it.each([
    [
      { osApplicationIds: [1, 2], appSelectionType: 'inclusion_app' },
      'os-application-ids-input',
      25,
    ],
    [
      { osApplicationIds: undefined, appSelectionType: 'inclusion_app' },
      'os-application-ids-input',
      5,
    ],
    [{ endPointIds: [1, 2, 3] }, 'agent-ids-input', 35],
    [{}, 'agent-ids-input', 5],
    [{ computerScopeRests: [1] }, 'computer-scope-rests-input', 15],
    [{}, 'computer-scope-rests-input', 5],
  ])('table height for %j in %s is %s px', (data, id, height) => {
    const { wrapper } = mountForm(data)
    expect(item(wrapper, id).find('div').attributes('style')).toContain(`height: ${height}px`)
  })
})

describe('automatic patch deployment form expiry pill', () => {
  it.each([
    [10, 'days', 'expires_in_days_count', 10],
    [10.9, 'days', 'expires_in_days_count', 10],
    [12, 'hours', 'expires_in_days_count', 0],
    [49, 'hours', 'expires_in_days_count', 2],
  ])('expireAfter=%s %s shows %s', (value, unit, key, days) => {
    const { wrapper } = mountForm({ expireAfter: value, expireAfterTimeUnit: unit })
    const pill = wrapper.find('[data-testid="apd-auto-expire-pill"]')
    expect(pill.text()).toBe(`t:${key}:${days}`)
  })

  it.each([
    [0, 'days'],
    [-3, 'days'],
    ['abc', 'days'],
    [undefined, 'days'],
    [5, 'weeks'],
    [5, undefined],
  ])('hides the pill for %s %s', (value, unit) => {
    const { wrapper } = mountForm({ expireAfter: value, expireAfterTimeUnit: unit })
    expect(wrapper.find('[data-testid="apd-auto-expire-pill"]').exists()).toBe(false)
  })
})

describe('automatic patch deployment form resets', () => {
  it.each([
    ['platform', 'linux'],
    ['appSelectionType', 'inclusion_app'],
  ])('changing %s clears selections and refreshes selectors', async (key, value) => {
    const { wrapper, resetForm } = mountForm({
      appSelectionType: 'inclusion_app',
      osApplicationIds: [1],
      endPointIds: [2],
    })
    await wrapper.setProps({
      formData: {
        ...wrapper.props('formData'),
        [key]: value === 'inclusion_app' ? 'exclusion_app' : value,
      },
    })
    expect(resetForm).toHaveBeenCalledWith(
      expect.objectContaining({ osApplicationIds: [], endPointIds: [] })
    )
    expect(h.osRefresh).toHaveBeenCalledTimes(1)
    expect(h.compRefresh).toHaveBeenCalledTimes(1)
  })

  it('skips the application refresh when none were selected', async () => {
    const { wrapper, resetForm } = mountForm({
      appSelectionType: 'inclusion_app',
      osApplicationIds: [],
    })
    await wrapper.setProps({ formData: { ...wrapper.props('formData'), platform: 'linux' } })
    expect(resetForm).toHaveBeenCalled()
    expect(h.osRefresh).not.toHaveBeenCalled()
    expect(h.compRefresh).toHaveBeenCalledTimes(1)
  })

  it('does not reset when unrelated fields change', async () => {
    const { wrapper, resetForm } = mountForm()
    await wrapper.setProps({ formData: { ...wrapper.props('formData'), displayName: 'x' } })
    expect(resetForm).not.toHaveBeenCalled()
  })
})
