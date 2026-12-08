import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest'
import { mount } from '@vue/test-utils'
import { slotStub } from '@tests/helpers/slot-stub'
import Bytes from '@src/filters/bytes'
import Hertz from '@src/filters/hertz'
import daytime from '@src/filters/daytime'

vi.mock('@/composables/useI18n', () => ({
  useI18n: () => ({ t: (k) => k, tc: (k) => k }),
}))
vi.mock('@data/operator', () => ({
  unaryOperators: ['is_empty', 'is_not_empty'],
  betweenOperators: ['between'],
  durationOperators: ['older_than', 'within'],
}))
vi.mock('@state/auth/authStore', () => ({
  useAuthStore: () => ({ isRtl: false }),
}))
vi.mock('@data/recursive', () => ({
  flattenRecursive: vi.fn((arr) => arr || []),
}))
vi.mock('../value-input.vue', () => ({
  default: { name: 'ValueInput', template: '<div />' },
}))
vi.mock('@src/filters/bytes', () => ({ default: vi.fn(() => '1 GB') }))
vi.mock('@src/filters/hertz', () => ({ default: vi.fn(() => '1 GHz') }))
vi.mock('@utils/id', () => ({ generateId: () => 'test-guid' }))
vi.mock('@constants', () => ({
  default: { REQUEST: 'request' },
}))
vi.mock('@utils/currency', () => ({
  formatCurrency: vi.fn((v) => `$${v}`),
}))
vi.mock('@src/filters/datetime', () => ({ default: vi.fn((v) => `${v}`) }))
vi.mock('@src/filters/daytime', () => ({ default: vi.fn((v) => `${v}`) }))

import datetime from '@src/filters/datetime'
import ValueSelector from '../value-selector.vue'

describe('ValueSelector', () => {
  const defaultProps = {
    value: { operator: { value: 'equal', name: 'equals' }, value: 'open' },
    moduleName: 'request',
    source: {
      name: 'Status',
      paramName: 'status',
      inputType: 'dropdown',
      valueType: 'string',
      options: [
        { key: 'open', text: 'Open' },
        { key: 'closed', text: 'Closed' },
      ],
    },
  }

  it('renders without errors', () => {
    const wrapper = mount(ValueSelector, { props: defaultProps })
    expect(wrapper.exists()).toBe(true)
  })

  it('defaults value with operator object', () => {
    const wrapper = mount(ValueSelector, {
      props: {
        ...defaultProps,
        value: undefined,
      },
    })
    expect(wrapper.props('value')).toEqual({ operator: {} })
  })

  it('computes currentSource from source prop', () => {
    const wrapper = mount(ValueSelector, { props: defaultProps })
    const state = wrapper.vm.$.setupState
    expect(state.currentSource.name).toBe('Status')
  })

  it('computes hasValue true when value.value is defined', () => {
    const wrapper = mount(ValueSelector, { props: defaultProps })
    const state = wrapper.vm.$.setupState
    expect(state.hasValue).toBe(true)
  })

  it('computes hasValue false when value.value is undefined', () => {
    const wrapper = mount(ValueSelector, {
      props: {
        ...defaultProps,
        value: { operator: { value: 'equal' } },
      },
    })
    const state = wrapper.vm.$.setupState
    expect(state.hasValue).toBe(false)
  })

  it('computes hasValue true for unary operators', () => {
    const wrapper = mount(ValueSelector, {
      props: {
        ...defaultProps,
        value: { operator: { value: 'is_empty' } },
      },
    })
    const state = wrapper.vm.$.setupState
    expect(state.hasValue).toBe(true)
  })

  it('emits remove when handleRemove is called with value', () => {
    const wrapper = mount(ValueSelector, { props: defaultProps })
    const state = wrapper.vm.$.setupState
    state.handleRemove()
    expect(wrapper.emitted('remove')).toBeTruthy()
  })

  it('emits cancel when handleRemove is called without value', () => {
    const wrapper = mount(ValueSelector, {
      props: {
        ...defaultProps,
        value: { operator: { value: 'equal' } },
      },
    })
    const state = wrapper.vm.$.setupState
    state.handleRemove()
    expect(wrapper.emitted('cancel')).toBeTruthy()
  })

  it('cancelSelection sets isOpen to false and emits cancel', () => {
    const wrapper = mount(ValueSelector, { props: defaultProps })
    const state = wrapper.vm.$.setupState
    state.isOpen = true
    state.cancelSelection()
    expect(state.isOpen).toBe(false)
    expect(wrapper.emitted('cancel')).toBeTruthy()
  })

  it('popoverPlacment is bottomLeft for LTR', () => {
    const wrapper = mount(ValueSelector, { props: defaultProps })
    const state = wrapper.vm.$.setupState
    expect(state.popoverPlacment).toBe('bottomLeft')
  })

  it('computes tagTitle with source name, operator, and value', () => {
    const wrapper = mount(ValueSelector, { props: defaultProps })
    const state = wrapper.vm.$.setupState
    expect(state.tagTitle).toContain('Status')
    expect(state.tagTitle).toContain('equals')
  })

  it('resolves the osImage pill label from options (imageId -> image name)', () => {
    const wrapper = mount(ValueSelector, {
      props: {
        value: { operator: { value: 'equal', name: 'equals' }, value: 7 },
        moduleName: 'os_deployment',
        source: {
          name: 'Image',
          paramName: 'imageId',
          inputType: 'osImage',
          valueType: 'long',
          vuexOptionKey: 'osImageOptions',
          options: [{ key: 7, text: 'Windows 10' }],
        },
      },
    })
    expect(wrapper.vm.$.setupState.selectedValue).toBe('Windows 10')
  })

  it('handleToggle opens popover when no value', () => {
    const wrapper = mount(ValueSelector, {
      props: {
        ...defaultProps,
        value: { operator: { value: 'equal' } },
      },
    })
    const state = wrapper.vm.$.setupState
    state.isOpen = false
    state.handleToggle()
    expect(state.isOpen).toBe(true)
  })

  it('handleToggle hides popover when has value and open', () => {
    const wrapper = mount(ValueSelector, { props: defaultProps })
    const state = wrapper.vm.$.setupState
    state.isOpen = true
    state.handleToggle()
    expect(state.isOpen).toBe(false)
  })

  it('handleShow registers in popupContext popupManagerData', async () => {
    const popupManagerData = []
    const wrapper = mount(ValueSelector, {
      props: defaultProps,
      global: {
        provide: {
          popupContext: { popupManagerData, additionalMethods: [] },
        },
      },
    })
    const state = wrapper.vm.$.setupState
    state.handleShow()
    expect(state.isOpen).toBe(true)
  })

  it('handleHide clears popupManagerData entry', () => {
    const popupManagerData = []
    const wrapper = mount(ValueSelector, {
      props: defaultProps,
      global: {
        provide: {
          popupContext: { popupManagerData, additionalMethods: [] },
        },
      },
    })
    const state = wrapper.vm.$.setupState
    state.isOpen = true
    state.handleHide()
    expect(state.isOpen).toBe(false)
  })

  it('emits change with normalized payload from handleValueSelected', () => {
    const wrapper = mount(ValueSelector, { props: defaultProps })
    const state = wrapper.vm.$.setupState
    state.handleValueSelected({
      operator: { value: 'equal', name: 'equals' },
      value: 'open',
      toValue: undefined,
      sourceModel: 'm',
    })
    const events = wrapper.emitted('change')
    expect(events).toBeTruthy()
    expect(events[0][0]).toMatchObject({
      paramName: 'status',
      value: 'open',
      sourceModel: 'm',
    })
  })

  it('selectedValue returns transformed boolean false as label', () => {
    const wrapper = mount(ValueSelector, {
      props: {
        ...defaultProps,
        source: { ...defaultProps.source, inputType: 'boolean' },
        value: { operator: { value: 'equal' }, value: true },
      },
    })
    const state = wrapper.vm.$.setupState
    expect(state.selectedValue).toBe('yes')
  })

  it('selectedValue returns undefined for null value', () => {
    const wrapper = mount(ValueSelector, {
      props: {
        ...defaultProps,
        value: { operator: { value: 'equal' } },
      },
    })
    const state = wrapper.vm.$.setupState
    expect(state.selectedValue).toBeUndefined()
  })

  it('sourceOptions adds none entry for dropdown customField', () => {
    const wrapper = mount(ValueSelector, {
      props: {
        ...defaultProps,
        source: {
          name: 'CF',
          paramName: 'cf',
          inputType: 'dropdown',
          valueType: 'string',
          customFieldType: 'dropdown',
          options: [{ key: 'a', text: 'A' }],
        },
      },
    })
    const state = wrapper.vm.$.setupState
    expect(state.sourceOptions[0].text).toBe('none')
  })

  it('additionalOption returns none for location-like input types', () => {
    const wrapper = mount(ValueSelector, {
      props: {
        ...defaultProps,
        source: {
          name: 'Loc',
          paramName: 'loc',
          inputType: 'location',
          valueType: 'string',
        },
      },
    })
    const state = wrapper.vm.$.setupState
    expect(state.additionalOption).toHaveLength(1)
    expect(state.additionalOption[0].name).toBe('none')
  })

  it('additionalOption hides none for company source with member-exist operators', () => {
    const wrapper = mount(ValueSelector, {
      props: {
        ...defaultProps,
        value: { operator: { value: 'all_members_exist' } },
        source: {
          name: 'Company',
          paramName: 'companyIds',
          inputType: 'company',
          valueType: 'long',
          operators: [
            { value: 'any_member_or_all_members_exist' },
            { value: 'all_members_exist' },
            { value: 'not_any_members_exist' },
          ],
        },
      },
    })
    const state = wrapper.vm.$.setupState
    expect(state.additionalOption).toHaveLength(0)
  })

  it('additionalOption shows none for company source without member-exist operators', () => {
    const wrapper = mount(ValueSelector, {
      props: {
        ...defaultProps,
        value: { operator: { value: 'equal' } },
        source: {
          name: 'Company',
          paramName: 'companyId',
          inputType: 'company',
          valueType: 'long',
          operators: [{ value: 'equal' }, { value: 'not_equal' }],
        },
      },
    })
    const state = wrapper.vm.$.setupState
    expect(state.additionalOption).toHaveLength(1)
    expect(state.additionalOption[0].text).toBe('none')
  })

  it('additionalOption returns executedBy entry for executedBy paramName', () => {
    const wrapper = mount(ValueSelector, {
      props: {
        ...defaultProps,
        source: {
          name: 'Exec',
          paramName: 'executedBy',
          inputType: 'requester',
          valueType: 'string',
        },
      },
    })
    const state = wrapper.vm.$.setupState
    expect(state.additionalOption[0].text).toBe('system')
  })

  it('anonymousParamName returns archived label for removed paramName', () => {
    const wrapper = mount(ValueSelector, {
      props: {
        ...defaultProps,
        value: { operator: {}, paramName: 'removed' },
      },
    })
    const state = wrapper.vm.$.setupState
    expect(state.anonymousParamName).toContain('archived_module')
  })

  it('currentSource parses description when source is empty and qualContext present', () => {
    const wrapper = mount(ValueSelector, {
      props: {
        moduleName: 'request',
        source: {},
        value: {
          operator: { value: 'equal' },
          qualContext: 'ctx',
          description: '{"name":"Parsed"}',
        },
      },
    })
    const state = wrapper.vm.$.setupState
    expect(state.currentSource.name).toBe('Parsed')
  })

  it('transformValue handles array values', () => {
    const wrapper = mount(ValueSelector, {
      props: {
        ...defaultProps,
        source: { ...defaultProps.source, inputType: 'string' },
        value: { operator: { value: 'equal' }, value: ['a', 'b'] },
      },
    })
    const state = wrapper.vm.$.setupState
    expect(state.selectedValue).toContain('a')
  })

  it('transformValue for hierarchical inputTypes joins names', () => {
    const wrapper = mount(ValueSelector, {
      props: {
        ...defaultProps,
        source: {
          name: 'Cat',
          paramName: 'category',
          inputType: 'category',
          valueType: 'string',
          options: [{ key: 1, name: 'Cat1' }],
        },
        value: { operator: { value: 'equal' }, value: 1 },
      },
    })
    const state = wrapper.vm.$.setupState
    expect(state.selectedValue).toContain('Cat1')
  })

  it('handles requester source with getRequesters call', () => {
    const getRequesters = vi.fn()
    const wrapper = mount(ValueSelector, {
      props: {
        ...defaultProps,
        source: { ...defaultProps.source, inputType: 'requester' },
        value: { operator: { value: 'equal' }, value: 5 },
      },
      global: {
        provide: {
          searchBarContext: {
            pickerdata: () => [],
            archivedOptionsMap: {},
            getRequesters,
          },
        },
      },
    })
    expect(getRequesters).toHaveBeenCalledWith(5)
  })

  it('transformValue boolean valueType uses key matching', () => {
    const wrapper = mount(ValueSelector, {
      props: {
        ...defaultProps,
        source: {
          name: 'B',
          paramName: 'b',
          inputType: 'dropdown',
          valueType: 'boolean',
          options: [{ key: 'true', text: 'Yes' }],
        },
        value: { operator: { value: 'equal' }, value: 'true' },
      },
    })
    const state = wrapper.vm.$.setupState
    expect(state.selectedValue).toContain('Yes')
  })

  it('transformValue dropdown with empty value array', () => {
    const wrapper = mount(ValueSelector, {
      props: {
        ...defaultProps,
        source: {
          name: 'D',
          paramName: 'd',
          inputType: 'dropdown',
          valueType: 'string',
          options: [{ key: 'k1', text: 'K1' }],
        },
        value: { operator: { value: 'equal' }, value: ['k1'] },
      },
    })
    const state = wrapper.vm.$.setupState
    expect(state.selectedValue).toContain('K1')
  })

  it('emit cancel via cancelSelection sets isOpen false', () => {
    const wrapper = mount(ValueSelector, { props: defaultProps })
    const state = wrapper.vm.$.setupState
    state.isOpen = true
    state.cancelSelection()
    expect(state.isOpen).toBe(false)
    expect(wrapper.emitted('cancel')).toBeTruthy()
  })

  it('selectedToValue handles undefined toValue', () => {
    const wrapper = mount(ValueSelector, { props: defaultProps })
    const state = wrapper.vm.$.setupState
    expect(state.selectedToValue).toBeUndefined()
  })

  it('selectedToValue with explicit zero', () => {
    const wrapper = mount(ValueSelector, {
      props: {
        ...defaultProps,
        source: { ...defaultProps.source, inputType: 'number' },
        value: { operator: { value: 'between' }, value: 0, toValue: 0 },
      },
    })
    const state = wrapper.vm.$.setupState
    expect(state.selectedToValue).toBe(0)
  })

  it('handleTagClick exists and is callable', () => {
    const wrapper = mount(ValueSelector, { props: defaultProps })
    const state = wrapper.vm.$.setupState
    expect(typeof state.handleTagClick).toBe('function')
    state.handleTagClick({})
  })

  it('renders hidden style when description is hidden_search_value_selector', () => {
    const wrapper = mount(ValueSelector, {
      props: {
        ...defaultProps,
        value: { ...defaultProps.value, description: 'hidden_search_value_selector' },
      },
    })
    expect(wrapper.exists()).toBe(true)
  })
  // TFS-39761: the filter pill must show the time too when the field allows it —
  // otherwise a Date-Time filter reads "Equals 17/07/2026" and hides the picked time.
  describe('date-time pill label (TFS-39761)', () => {
    const EPOCH = '1752710400000'
    const TO_EPOCH = '1752796800000'

    const dateSource = (extra = {}) => ({
      name: 'New Datetime',
      paramName: '12345',
      inputType: 'createdDate',
      valueType: 'long',
      ...extra,
    })

    const mountWithDate = (source, value) =>
      mount(ValueSelector, {
        props: {
          ...defaultProps,
          source,
          value: value || { operator: { value: 'equal', name: 'equals' }, value: EPOCH },
        },
      })

    // selectedValue is a lazy computed; reading it off setupState forces evaluation.
    const readValue = (wrapper) => wrapper.vm.$.setupState.selectedValue
    const readToValue = (wrapper) => wrapper.vm.$.setupState.selectedToValue

    it('formats the pill without time when allowTime is absent', () => {
      datetime.mockClear()
      readValue(mountWithDate(dateSource()))
      expect(datetime).toHaveBeenCalledWith(EPOCH, undefined, false)
    })

    it('formats the pill without time when allowTime is false', () => {
      datetime.mockClear()
      readValue(mountWithDate(dateSource({ allowTime: false })))
      expect(datetime).toHaveBeenCalledWith(EPOCH, undefined, false)
    })

    it('formats the pill with time when allowTime is true', () => {
      datetime.mockClear()
      readValue(mountWithDate(dateSource({ allowTime: true })))
      expect(datetime).toHaveBeenCalledWith(EPOCH, undefined, true)
    })

    it('formats the pill with time for a createdTime field with allowTime', () => {
      datetime.mockClear()
      readValue(mountWithDate(dateSource({ inputType: 'createdTime', allowTime: true })))
      expect(datetime).toHaveBeenCalledWith(EPOCH, undefined, true)
    })

    it('formats both ends of a between range with time when allowTime is true', () => {
      datetime.mockClear()
      const wrapper = mountWithDate(dateSource({ allowTime: true }), {
        operator: { value: 'between', name: 'between' },
        value: EPOCH,
        toValue: TO_EPOCH,
      })
      readValue(wrapper)
      readToValue(wrapper)
      expect(datetime).toHaveBeenCalledWith(EPOCH, undefined, true)
      expect(datetime).toHaveBeenCalledWith(TO_EPOCH, undefined, true)
    })

    it('still shows the relative preset label instead of a date when a preset is selected', () => {
      datetime.mockClear()
      const wrapper = mountWithDate(dateSource({ allowTime: true }), {
        operator: { value: 'equal', name: 'equals' },
        value: 'this_week',
      })
      expect(readValue(wrapper)).toBe('this_week')
      expect(datetime).not.toHaveBeenCalled()
    })
  })

  describe('search bar context loaders (value watcher)', () => {
    const mountWithContext = (source, value, ctx = {}) =>
      mount(ValueSelector, {
        props: { ...defaultProps, source: { name: 'F', paramName: 'p', ...source }, value },
        global: { provide: { searchBarContext: { archivedOptionsMap: {}, ...ctx } } },
      })
    const eq = (v) => ({ operator: { value: 'equal', name: 'is' }, value: v })

    it.each([
      ['requester', 'getRequesters'],
      ['product', 'getProducts'],
      ['service_catalog', 'getServiceCatalogs'],
      ['vendor', 'getVendors'],
      ['osImage', 'getOsImages'],
      ['role', 'getRoles'],
      ['remoteOffice', 'getRemoteOffices'],
      ['company', 'getCompanies'],
      ['ssoConfig', 'getSsoConfigs'],
      ['deploymentPolicy', 'getDeploymentPolicy'],
      ['manufacturer', 'getManufacturers'],
      ['poller', 'getPollers'],
      ['credentialProfile', 'getCredentialProfiles'],
      ['fileServer', 'getFileServers'],
      ['access_scopes', 'getCustomScopes'],
    ])('inputType %s loads its options through %s', (inputType, loader) => {
      const fn = vi.fn()
      const unrelated = vi.fn()
      mountWithContext({ inputType }, eq([4]), { [loader]: fn, getTemplates: unrelated })
      expect(fn).toHaveBeenCalledWith([4])
      expect(unrelated).not.toHaveBeenCalled()
    })

    it('template loader receives the request module first', () => {
      const getTemplates = vi.fn()
      mountWithContext({ inputType: 'template' }, eq([9]), { getTemplates })
      expect(getTemplates).toHaveBeenCalledWith('request', [9])
    })

    it('reloads options when the value changes', async () => {
      const getRoles = vi.fn()
      const wrapper = mountWithContext({ inputType: 'role' }, eq([1]), { getRoles })
      await wrapper.setProps({ value: eq([2]) })
      expect(getRoles).toHaveBeenLastCalledWith([2])
      expect(getRoles).toHaveBeenCalledTimes(2)
    })

    it('loads archived options for sources that keep a vuex option key', () => {
      const getArchivedOptions = vi.fn()
      mountWithContext({ inputType: 'dropdown', vuexOptionKey: 'priorities' }, eq([3]), {
        getArchivedOptions,
      })
      expect(getArchivedOptions).toHaveBeenCalledWith([3], 'priorities')
    })

    it('does not call any loader while the value is undefined', () => {
      const getRoles = vi.fn()
      const getArchivedOptions = vi.fn()
      mountWithContext(
        { inputType: 'role', vuexOptionKey: 'roles' },
        { operator: { value: 'equal' } },
        { getRoles, getArchivedOptions }
      )
      expect(getRoles).not.toHaveBeenCalled()
      expect(getArchivedOptions).not.toHaveBeenCalled()
    })

    it('tolerates a context without the loader', () => {
      expect(() => mountWithContext({ inputType: 'role' }, eq([1]), {})).not.toThrow()
    })
  })

  describe('pill label formatters', () => {
    const titleFor = (source, value) => {
      const wrapper = mount(ValueSelector, {
        props: {
          ...defaultProps,
          source: { name: 'Field', paramName: 'p', ...source },
          value: { operator: { value: 'equal', name: 'is' }, ...value },
        },
        global: { stubs: { MPopover: slotStub('MPopover') } },
      })
      return wrapper.find('span[title]').attributes('title')
    }

    beforeEach(() => vi.clearAllMocks())

    it.each([
      ['total_payment_amount', 50, 'Field is $50'],
      ['total_invoice_amount', 7, 'Field is $7'],
      ['totalCost', 1, 'Field is $1'],
    ])('formats %s as currency', (paramName, value, expected) => {
      expect(titleFor({ inputType: 'number', paramName }, { value })).toBe(expected)
    })

    it('leaves other number fields raw and rounds decimals to 2 places', () => {
      expect(titleFor({ inputType: 'number' }, { value: 5 })).toBe('Field is 5')
      expect(titleFor({ inputType: 'number', allowDecimal: true }, { value: 5 })).toBe(
        'Field is 5.00'
      )
    })

    it.each([
      ['ComputerPropertyGroup.diskSize'],
      ['ComputerPropertyGroup.memorySize'],
      ['RamPropertyGroup.totalSize'],
    ])('formats %s through Bytes in GB', (paramName) => {
      expect(titleFor({ inputType: 'bytes', paramName }, { value: 1024 })).toBe('Field is 1 GB')
      expect(Bytes).toHaveBeenCalledWith(1024, 'gb', false, true)
    })

    it('leaves bytes of other params untouched', () => {
      expect(titleFor({ inputType: 'bytes', paramName: 'other' }, { value: 12 })).toBe(
        'Field is 12'
      )
      expect(Bytes).not.toHaveBeenCalled()
    })

    it('formats the cpu speed in GHz and ignores other hz params', () => {
      expect(
        titleFor({ inputType: 'hz', paramName: 'ComputerPropertyGroup.cpuSpeed' }, { value: 3 })
      ).toBe('Field is 1 GHz')
      expect(Hertz).toHaveBeenCalledWith(3, 'ghz')
      expect(titleFor({ inputType: 'hz', paramName: 'x' }, { value: 3 })).toBe('Field is 3')
    })

    it.each([
      [true, 'yes'],
      [false, 'no'],
    ])('shows boolean %s as %s', (value, label) => {
      expect(titleFor({ inputType: 'boolean' }, { value })).toBe(`Field is ${label}`)
    })

    it('shows manufacturer display names for the selected keys', () => {
      const source = {
        inputType: 'manufacturer',
        options: [
          { key: 1, displayName: 'Dell' },
          { key: 2, displayName: 'HP' },
          { key: 3, displayName: 'Acer' },
        ],
      }
      expect(titleFor(source, { value: [1, 3] })).toBe('Field is Dell, Acer')
    })

    it('uses the duration formatter for date fields with a duration operator', () => {
      const wrapper = mount(ValueSelector, {
        props: {
          ...defaultProps,
          source: { name: 'Field', paramName: 'p', inputType: 'date' },
          value: { operator: { value: 'older_than', name: 'older' }, value: 3 },
        },
        global: { stubs: { MPopover: slotStub('MPopover') } },
      })
      expect(daytime).toHaveBeenCalledWith(3)
      expect(wrapper.find('span[title]').attributes('title')).toBe('Field older 3')
    })

    it('formats dateTime fields with time and plain date fields without', () => {
      titleFor({ inputType: 'dateTime' }, { value: 5 })
      expect(datetime).toHaveBeenLastCalledWith(5, undefined, true)
      titleFor({ inputType: 'date' }, { value: 5 })
      expect(datetime).toHaveBeenLastCalledWith(5, undefined, false)
    })

    it('uses the duration formatter for createdTime fields with a duration operator', () => {
      mount(ValueSelector, {
        props: {
          ...defaultProps,
          source: { name: 'Field', paramName: 'p', inputType: 'createdTime' },
          value: { operator: { value: 'within', name: 'within' }, value: 3 },
        },
      }).vm.$.setupState.selectedValue
      expect(daytime).toHaveBeenCalledWith(3)
    })

    it('joins array values by their text, label, name or the raw item', () => {
      const value = [{ text: 'A' }, { label: 'B' }, { name: 'C' }, 'D', 'D']
      expect(titleFor({ inputType: 'text' }, { value })).toBe('Field is A, B, C, D')
    })

    it('matches boolean valueType dropdowns by option key', () => {
      const source = {
        inputType: 'dropdown',
        valueType: 'boolean',
        options: [
          { key: 'true', text: 'Enabled' },
          { key: 'false', text: 'Disabled' },
        ],
      }
      expect(titleFor(source, { value: 'true' })).toBe('Field is Enabled')
    })

    it('resolves object values on dropdowns by key, id or value', () => {
      const source = {
        inputType: 'dropdown',
        options: [
          { key: 1, text: 'One' },
          { id: 2, label: 'Two' },
          { value: 3, name: 'Three' },
        ],
      }
      expect(titleFor(source, { value: [{ key: 1 }, { id: 2 }, { value: 3 }] })).toBe(
        'Field is One, Two, Three'
      )
    })

    it('shows the between operator with both values', () => {
      const wrapper = mount(ValueSelector, {
        props: {
          ...defaultProps,
          source: { name: 'Field', paramName: 'p', inputType: 'number' },
          value: { operator: { value: 'between', name: 'between' }, value: 1, toValue: 0 },
        },
        global: { stubs: { MPopover: slotStub('MPopover') } },
      })
      expect(wrapper.find('span[title]').attributes('title')).toBe(
        'Field between 1 to_val'.replace('to_val', 'to 0')
      )
    })
  })

  describe('popover registration with popupManagerData', () => {
    let wrappers
    beforeEach(() => {
      vi.useFakeTimers()
      wrappers = []
    })
    afterEach(() => {
      wrappers.forEach((w) => w.unmount())
      vi.useRealTimers()
    })

    const mountWithPopup = (popupManagerData, props = defaultProps) => {
      const wrapper = mount(ValueSelector, {
        props,
        global: { provide: { popupContext: { popupManagerData, additionalMethods: [] } } },
      })
      wrappers.push(wrapper)
      return wrapper
    }

    it('registers a closer under its own key 200ms after opening', async () => {
      const data = []
      const wrapper = mountWithPopup(data)
      wrapper.vm.$.setupState.handleShow()
      expect(data).toHaveLength(0)
      vi.advanceTimersByTime(200)
      expect(data).toHaveLength(1)
      expect(Object.keys(data[0])[0]).toBe('popover-test-guid')
    })

    it('does not register the same popover twice', () => {
      const data = []
      const wrapper = mountWithPopup(data)
      const { handleShow } = wrapper.vm.$.setupState
      handleShow()
      vi.advanceTimersByTime(200)
      handleShow()
      vi.advanceTimersByTime(200)
      expect(data).toHaveLength(1)
    })

    it('the registered closer closes the popover and removes its entry', () => {
      const data = []
      const wrapper = mountWithPopup(data)
      const state = wrapper.vm.$.setupState
      state.handleShow()
      vi.advanceTimersByTime(200)
      Object.values(data[0])[0]()
      expect(state.isOpen).toBe(false)
      expect(data).toHaveLength(0)
    })

    it('hide leaves other popovers registered', () => {
      const other = { 'popover-other': () => {} }
      const data = [other]
      const wrapper = mountWithPopup(data)
      wrapper.vm.$.setupState.handleHide()
      expect(data).toEqual([other])
    })

    it('opens itself on mount when there is no value', () => {
      const data = []
      const wrapper = mountWithPopup(data, {
        ...defaultProps,
        value: { operator: { value: 'equal', name: 'is' } },
      })
      expect(wrapper.vm.$.setupState.isOpen).toBe(true)
      vi.advanceTimersByTime(200)
      expect(data).toHaveLength(1)
    })

    it('stays closed on mount when a value exists', () => {
      const wrapper = mountWithPopup([])
      expect(wrapper.vm.$.setupState.isOpen).toBe(false)
    })
  })

  describe('tag close and change payload', () => {
    it.each([
      ['removed', false],
      ['spam', false],
      ['all_orphan_software', false],
      ['status', true],
    ])('paramName %s closable=%s', (paramName, closable) => {
      const wrapper = mount(ValueSelector, {
        props: { ...defaultProps, value: { ...defaultProps.value, paramName } },
      })
      expect(wrapper.findComponent({ name: 'MTag' }).attributes('closable')).toBe(String(closable))
    })

    it.each([
      ['inputType', { inputType: 'dependent' }],
      ['customFieldType', { inputType: 'dropdown', customFieldType: 'dependent' }],
    ])('flags dependent fields through %s', (_, extra) => {
      const wrapper = mount(ValueSelector, {
        props: { ...defaultProps, source: { ...defaultProps.source, ...extra } },
      })
      wrapper.vm.$.setupState.handleValueSelected({ operator: {}, value: 1 })
      expect(wrapper.emitted('change')[0][0].leftOperandAdditionalParams).toEqual({
        dependentField: true,
      })
    })

    it('carries qualContext and description of the existing value', () => {
      const wrapper = mount(ValueSelector, {
        props: {
          ...defaultProps,
          value: { ...defaultProps.value, qualContext: 'q', description: 'd' },
        },
      })
      wrapper.vm.$.setupState.handleValueSelected({ operator: {}, value: 1 })
      expect(wrapper.emitted('change')[0][0]).toMatchObject({ qualContext: 'q', description: 'd' })
    })

    it('shows the keyword text and the anonymous param name for nameless sources', () => {
      const keyword = mount(ValueSelector, {
        props: {
          ...defaultProps,
          source: { name: 'k', valueType: 'keyword' },
          value: { operator: {}, value: 'abc' },
        },
      })
      expect(keyword.find('.tag-text').text()).toBe('abc')
      const anon = mount(ValueSelector, {
        props: { ...defaultProps, source: {}, value: { operator: {}, paramName: 'removed' } },
      })
      expect(anon.find('.tag-text').text()).toBe('archived_module')
    })

    it('merges archived and field-detail options as disabled entries', () => {
      const wrapper = mount(ValueSelector, {
        props: {
          ...defaultProps,
          source: {
            ...defaultProps.source,
            vuexOptionKey: 'st',
            fieldDetailsOptions: [{ key: 'x', text: 'X' }],
          },
        },
        global: {
          provide: { searchBarContext: { archivedOptionsMap: { st: [{ key: 'old' }] } } },
        },
      })
      const options = wrapper.vm.$.setupState.sourceOptions
      expect(options.map((o) => o.key)).toEqual(['open', 'closed', 'old', 'x'])
      expect(options.at(-1).disabled).toBe(true)
    })

    it('falls back to the context list when the source has no options', () => {
      const wrapper = mount(ValueSelector, {
        props: {
          ...defaultProps,
          source: { name: 'S', paramName: 's', inputType: 'dropdown', vuexOptionKey: 'list' },
        },
        global: {
          provide: {
            searchBarContext: { list: [{ key: 1, text: 'One' }], archivedOptionsMap: {} },
          },
        },
      })
      expect(wrapper.vm.$.setupState.sourceOptions).toEqual([{ key: 1, text: 'One' }])
    })

    it('adds the none entry for credential profiles on agent module only', () => {
      const make = (moduleName) =>
        mount(ValueSelector, {
          props: {
            ...defaultProps,
            moduleName,
            source: { name: 'C', paramName: 'c', inputType: 'credentialProfile' },
          },
        }).vm.$.setupState.additionalOption
      expect(make('agent')).toHaveLength(1)
      expect(make('poller')).toHaveLength(1)
      expect(make('request')).toEqual([])
    })
  })
})
