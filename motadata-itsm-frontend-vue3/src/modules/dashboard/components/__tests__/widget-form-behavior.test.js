import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest'
import { h, defineComponent } from 'vue'
import { flushPromises } from '@vue/test-utils'
import { mountWithPlugins } from '@tests/helpers/mount-helper'

const m = vi.hoisted(() => ({
  te: vi.fn(() => false),
  theme: null,
  licenseModules: { value: ['asset'] },
  assetTypes: { value: [{ id: 1 }] },
  ciTypes: { value: [{ id: 2 }] },
  initConditionGroup: vi.fn(),
  getSupportDataApi: vi.fn(),
  getAvailableQualificationsApi: vi.fn(),
  getUsersApi: vi.fn(),
  findValueObject: vi.fn(),
  findValuePathWithItems: vi.fn(),
}))

vi.mock('@/composables/useI18n', () => ({
  useI18n: () => ({
    t: (k) => k,
    tc: (k) => k,
    __t: (k) => k,
    __tc: (k) => k,
    te: m.te,
  }),
}))
vi.mock('@/composables/useInitConditionGroup', () => ({
  useInitConditionGroup: () => m.initConditionGroup,
}))
vi.mock('@/state/license/helpers', () => ({
  useLicenseComputed: () => ({ availableModules: m.licenseModules }),
}))
vi.mock('@/state/asset-type/helpers', () => ({
  useAssetTypeComputed: () => ({ assetTypes: m.assetTypes }),
}))
vi.mock('@/state/ci-type/helpers', () => ({
  useCiTypeComputed: () => ({ ciTypes: m.ciTypes }),
}))
vi.mock('@/state/preference/helpers', async () => {
  const { ref } = await import('vue')
  m.theme = ref('light_theme')
  return { usePreferenceComputed: () => ({ theme: m.theme }) }
})
vi.mock('../../composables/useDashboardApi', () => ({
  useDashboardApi: () => ({
    getSupportDataApi: m.getSupportDataApi,
    getAvailableQualificationsApi: m.getAvailableQualificationsApi,
  }),
}))
vi.mock('@/modules/users/users-api', () => ({ getUsersApi: m.getUsersApi }))
vi.mock('@/data/user', () => ({
  transformTechnicianPickerOptions: (u) => ({ ...u, picked: true }),
}))
vi.mock('@/data/recursive', () => ({
  findValuePathWithItems: m.findValuePathWithItems,
  findValueObject: m.findValueObject,
}))
vi.mock('@/modules/asset/helpers/asset-type', () => ({
  getAssetTypeSystemName: {
    computer: 'computer',
    software: 'software',
    server: 'server',
    desktops: 'desktops',
    laptops: 'laptops',
    asset_hardware: 'hardware',
  },
}))

import Constants from '@/constants'
import WidgetForm from '../widget-form.vue'

const slotted = (name, extra = {}, moreProps = []) =>
  defineComponent({
    name,
    inheritAttrs: false,
    props: ['modelValue', 'options', 'disabled', 'checked', 'id', 'label', 'value', ...moreProps],
    emits: ['update:modelValue', 'change', 'click', 'update:checked'],
    setup(props, { slots, attrs }) {
      return () =>
        h(
          'div',
          { 'data-stub': name, 'data-id': props.id ?? attrs.id, 'data-disabled': props.disabled },
          Object.entries(slots).map(([slot, fn]) =>
            h('div', { 'data-slot': slot }, fn(extra[slot] ?? {}))
          )
        )
    },
  })

const MultipleFormItemsStub = defineComponent({
  name: 'MultipleFormItems',
  props: ['modelValue', 'defaultData'],
  emits: ['update:modelValue'],
  setup(props, { slots }) {
    const add = vi.fn()
    const remove = vi.fn()
    const update = vi.fn()
    return () =>
      h('div', { 'data-stub': 'MultipleFormItems' }, [
        h('div', { 'data-slot': 'add-item' }, slots['add-item']?.({ add })),
        ...((props.modelValue || []).length
          ? props.modelValue.map((item) =>
              h(
                'div',
                { 'data-slot': 'row' },
                slots.default?.({ item: { guid: 'g', ...item }, remove, add, update })
              )
            )
          : []),
      ])
  },
})

const radioGroupStub = defineComponent({
  name: 'MRadioGroup',
  props: ['modelValue', 'options', 'disabled'],
  emits: ['update:modelValue'],
  setup(props, { slots, emit }) {
    return () =>
      h(
        'div',
        { 'data-stub': 'MRadioGroup' },
        (props.options || []).map((option) =>
          h('div', { 'data-option': option.value }, [
            h('button', {
              'data-pick': option.value,
              onClick: () => emit('update:modelValue', option.value),
            }),
            slots.option?.({ option }),
          ])
        )
      )
  },
})

const buttonStub = defineComponent({
  name: 'MButton',
  props: ['disabled'],
  emits: ['click'],
  setup(props, { slots, emit, attrs }) {
    return () =>
      h(
        'button',
        { disabled: props.disabled, class: attrs.class, onClick: () => emit('click') },
        slots.default?.()
      )
  },
})

const tooltipStub = defineComponent({
  name: 'MTooltip',
  setup(_, { slots }) {
    return () => h('span', [slots.trigger?.(), slots.default?.()])
  },
})

const switchRowStub = defineComponent({
  name: 'SwitchRow',
  props: ['checked', 'disabled', 'id'],
  emits: ['change'],
  setup(props, { emit }) {
    return () =>
      h('button', {
        'data-stub': 'SwitchRow',
        'data-checked': String(props.checked),
        onClick: () => emit('change', !props.checked),
      })
  },
})

const stubs = {
  FlotoFormItem: slotted('FlotoFormItem'),
  FlotoModuleSelector: slotted('FlotoModuleSelector'),
  FlotoAssetTypePicker: slotted('FlotoAssetTypePicker'),
  FlotoCITypePicker: slotted('FlotoCITypePicker'),
  FlotoDropdownPicker: slotted('FlotoDropdownPicker'),
  ServiceCatalogPicker: slotted('ServiceCatalogPicker'),
  WidgetAccessLevel: slotted('WidgetAccessLevel'),
  QualificationList: slotted('QualificationList', {}, ['moduleName', 'subModuleName']),
  CoRelationFilter: slotted('CoRelationFilter'),
  ChartDetail: slotted('ChartDetail', {}, ['coRelatedSupportData', 'supportData']),
  CodeEditor: slotted('CodeEditor'),
  ColorPicker: slotted('ColorPicker'),
  FlotoAnchorLink: defineComponent({
    name: 'FlotoAnchorLink',
    emits: ['click'],
    setup(_, { slots, emit, attrs }) {
      return () =>
        h(
          'a',
          { 'data-link': attrs['aria-label'], onClick: () => emit('click') },
          slots.default?.()
        )
    },
  }),
  MultipleFormItems: MultipleFormItemsStub,
  MRadioGroup: radioGroupStub,
  MButton: buttonStub,
  MTooltip: tooltipStub,
  SwitchRow: switchRowStub,
  MSwitch: slotted('MSwitch'),
  MInput: slotted('MInput'),
  MIcon: defineComponent({
    name: 'MIcon',
    props: ['name'],
    setup(p) {
      return () => h('i', { 'data-icon': p.name })
    },
  }),
  MRow: slotted('MRow'),
  MCol: defineComponent({
    name: 'MCol',
    setup(_, { slots }) {
      return () => h('div', slots.default?.())
    },
  }),
}

const wrappers = []
const mountForm = (value, props = {}) => {
  const resetForm = vi.fn()
  const wrapper = mountWithPlugins(WidgetForm, {
    props: { value, resetForm, ...props },
    global: { stubs, provide: { dashboardContext: { availableModules: [] } } },
  })
  wrappers.push(wrapper)
  return { wrapper, resetForm }
}

const base = (o = {}) => ({ name: 'W', moduleName: 'request', ...o })
const html = (w) => w.html()
const stubIds = (w, name) => w.findAll(`[data-stub="${name}"]`).map((e) => e.attributes('data-id'))

beforeEach(() => {
  vi.clearAllMocks()
  m.te.mockReturnValue(false)
  m.theme.value = 'light_theme'
  m.licenseModules.value = ['asset']
  m.assetTypes.value = [{ id: 1 }]
  m.ciTypes.value = [{ id: 2 }]
  m.initConditionGroup.mockResolvedValue()
  m.getSupportDataApi.mockResolvedValue({ dateFilters: [{ value: 'today' }], widget: [{ c: 1 }] })
  m.getAvailableQualificationsApi.mockResolvedValue([{ q: 1 }])
  m.getUsersApi.mockResolvedValue({ items: [{ id: 7 }] })
  m.findValueObject.mockReturnValue(null)
  m.findValuePathWithItems.mockReturnValue([])
})

afterEach(() => {
  wrappers.splice(0).forEach((w) => w.unmount())
})

describe('WidgetForm per-module pickers', () => {
  it.each([
    ['asset', Constants.ASSET, true, 'asset-type-picker'],
    ['hardware', Constants.ASSET_HARDWARE, true, 'asset-type-picker'],
    ['non-it', Constants.ASSET_NON_IT, true, 'asset-type-picker'],
    ['consumable', Constants.ASSET_CONSUMABLE, true, 'asset-type-picker'],
    ['asset without licence', Constants.ASSET, false, null],
    ['cmdb', Constants.CMDB, true, 'ci-type-picker'],
    ['patch', Constants.PATCH, true, 'view-type-picker'],
    ['vuln', Constants.VULN, true, 'view-type-picker'],
    ['remote deployment', Constants.REMOTE_DEPLOYMENT, true, 'configuration-picker'],
    ['service catalog', Constants.SERVICE_CATALOG, true, 'service-catalog-picker'],
    ['request', 'request', true, null],
  ])('%s shows only its own picker', async (_n, moduleName, licensed, expectedId) => {
    m.licenseModules.value = licensed ? ['asset'] : []
    const { wrapper } = mountForm(base({ moduleName }))
    await flushPromises()
    const ids = stubIds(wrapper, 'FlotoFormItem')
    const pickers = [
      'asset-type-picker',
      'ci-type-picker',
      'view-type-picker',
      'configuration-picker',
      'service-catalog-picker',
    ]
    pickers.forEach((id) => expect(ids.includes(id)).toBe(id === expectedId))
  })

  it('locks every module picker when editing an existing widget', async () => {
    const { wrapper } = mountForm(base({ id: 5, moduleName: Constants.CMDB }))
    await flushPromises()
    expect(wrapper.find('[data-stub="FlotoModuleSelector"]').attributes('data-disabled')).toBe(
      'true'
    )
    expect(wrapper.find('[data-stub="FlotoCITypePicker"]').attributes('data-disabled')).toBe('true')
  })

  it('leaves the module selector enabled for a new widget', async () => {
    const { wrapper } = mountForm(base())
    await flushPromises()
    expect(wrapper.find('[data-stub="FlotoModuleSelector"]').attributes('data-disabled')).toBe(
      'false'
    )
  })
})

describe('WidgetForm grouped layout', () => {
  it.each([
    [false, 'visibility'],
    [true, 'visibility_and_sharing'],
  ])('visibility heading falls back when translation present=%s', async (hasKey, heading) => {
    m.te.mockReturnValue(hasKey)
    const { wrapper } = mountForm(base(), { grouped: true })
    await flushPromises()
    expect(html(wrapper)).toContain(heading)
    expect(html(wrapper)).toContain('basic_details')
  })

  it('ungrouped form shows the enable-query switch instead of the data-source radio', async () => {
    const { wrapper } = mountForm(base())
    await flushPromises()
    expect(wrapper.find('[data-stub="MSwitch"]').exists()).toBe(true)
    expect(wrapper.find('[data-stub="MRadioGroup"]').exists()).toBe(false)
    expect(html(wrapper)).not.toContain('basic_details')
  })

  it('data-source radio toggles to query mode via resetForm', async () => {
    const { wrapper, resetForm } = mountForm(base(), { grouped: true, widgetType: 'kpi' })
    await flushPromises()
    resetForm.mockClear()
    await wrapper.find('[data-pick="query"]').trigger('click')
    expect(resetForm).toHaveBeenCalledWith(expect.objectContaining({ enableCustomQuery: true }))
  })

  it('data-source radio toggles back to manual', async () => {
    const { wrapper, resetForm } = mountForm(base({ enableCustomQuery: true }), {
      grouped: true,
      widgetType: 'kpi',
    })
    await flushPromises()
    await wrapper.find('[data-pick="manual"]').trigger('click')
    expect(resetForm).toHaveBeenLastCalledWith(
      expect.objectContaining({ enableCustomQuery: false })
    )
  })

  it('locks the data-source radio on an existing widget', async () => {
    const { wrapper } = mountForm(base({ id: 3 }), { grouped: true, widgetType: 'kpi' })
    await flushPromises()
    expect(wrapper.findComponent({ name: 'MRadioGroup' }).props('disabled')).toBe(true)
  })
})

describe('WidgetForm chart type picker (grouped widget)', () => {
  it('lists the active group types and resets the form with the clicked visualization', async () => {
    const { wrapper, resetForm } = mountForm(base({ visulizationType: 'line' }), { grouped: true })
    await flushPromises()
    const icons = wrapper.findAll('button i[data-icon]').map((i) => i.attributes('data-icon'))
    expect(icons).toEqual(['widget-line', 'widget-bar', 'widget-column'])
    resetForm.mockClear()
    await wrapper.find('button i[data-icon="widget-bar"]').element.parentElement.click()
    expect(resetForm).toHaveBeenCalledWith(expect.objectContaining({ visulizationType: 'bar' }))
  })

  it('switching group swaps the offered types and disables unsupported ones', async () => {
    const { wrapper } = mountForm(base({ visulizationType: 'line' }), { grouped: true })
    await flushPromises()
    await wrapper.find('[data-pick="advanced"]').trigger('click')
    const buttons = wrapper
      .findAll('button')
      .filter((b) => b.find('i[data-icon^="widget-"]').exists())
    const byIcon = Object.fromEntries(
      buttons.map((b) => [b.find('i').attributes('data-icon'), b.element.disabled])
    )
    expect(byIcon).toMatchObject({
      'widget-gauge': true,
      'widget-histogram': true,
      'widget-heatmap': false,
      'widget-funnel': true,
    })
  })

  it('starts on the group that owns the current visualization', async () => {
    const { wrapper } = mountForm(base({ visulizationType: 'pie' }), { grouped: true })
    await flushPromises()
    const icons = wrapper.findAll('button i[data-icon]').map((i) => i.attributes('data-icon'))
    expect(icons).toEqual(['widget-pie', 'widget-donut'])
  })

  it('falls back to the first group for an unknown visualization', async () => {
    const { wrapper } = mountForm(base({ visulizationType: 'nope' }), { grouped: true })
    await flushPromises()
    expect(wrapper.find('button i[data-icon]').attributes('data-icon')).toBe('widget-line')
  })

  it('disables every type button when the form is disabled', async () => {
    const { wrapper } = mountForm(base({ visulizationType: 'line' }), {
      grouped: true,
      disabled: true,
    })
    await flushPromises()
    const buttons = wrapper
      .findAll('button')
      .filter((b) => b.find('i[data-icon^="widget-"]').exists())
    expect(buttons.every((b) => b.element.disabled)).toBe(true)
  })

  it('does not render the chart type section for a kpi', async () => {
    const { wrapper } = mountForm(base(), { grouped: true, widgetType: 'kpi' })
    await flushPromises()
    expect(html(wrapper)).not.toContain('chart_type_hint')
  })
})

describe('WidgetForm manual vs custom-query fields', () => {
  it('manual mode shows description, date filter, conditions and chart detail once support data loads', async () => {
    const { wrapper } = mountForm(base())
    expect(wrapper.find('[data-stub="QualificationList"]').exists()).toBe(false)
    await flushPromises()
    const ids = stubIds(wrapper, 'FlotoFormItem')
    expect(ids).toEqual(expect.arrayContaining(['description-input', 'date-filer-picker']))
    expect(wrapper.find('[data-stub="QualificationList"]').exists()).toBe(true)
    expect(wrapper.find('[data-stub="ChartDetail"]').exists()).toBe(true)
    expect(wrapper.find('[data-stub="CodeEditor"]').exists()).toBe(false)
  })

  it('maps asset sub-modules to the asset qualification module', async () => {
    const { wrapper } = mountForm(base({ moduleName: Constants.ASSET_HARDWARE, assetTypeId: 4 }))
    await flushPromises()
    const q = wrapper.findComponent({ name: 'QualificationList' })
    expect(q.props('moduleName')).toBe(Constants.ASSET)
    expect(q.props('subModuleName')).toBe(Constants.ASSET_HARDWARE)
  })

  it('passes the module name through for non-asset modules', async () => {
    const { wrapper } = mountForm(base())
    await flushPromises()
    expect(wrapper.findComponent({ name: 'QualificationList' }).props('moduleName')).toBe('request')
  })

  it('custom-query mode hides manual fields and shows the editor with grouped preview button', async () => {
    const { wrapper } = mountForm(base({ enableCustomQuery: true, customQuery: 'select 1' }), {
      grouped: true,
    })
    await flushPromises()
    expect(wrapper.find('[data-stub="CodeEditor"]').exists()).toBe(true)
    expect(stubIds(wrapper, 'FlotoFormItem')).not.toContain('description-input')
    expect(wrapper.find('[data-stub="QualificationList"]').exists()).toBe(false)
    const preview = wrapper.findAll('button').find((b) => b.text() === 'run_preview')
    await preview.trigger('click')
    expect(wrapper.emitted('preview')).toHaveLength(1)
  })

  it.each([
    ['empty query', { customQuery: '' }, false],
    ['form disabled', { customQuery: 'select 1' }, true],
  ])('preview button is disabled for %s', async (_n, extra, disabled) => {
    const { wrapper } = mountForm(base({ enableCustomQuery: true, ...extra }), {
      grouped: true,
      disabled,
    })
    await flushPromises()
    const preview = wrapper.findAll('button').find((b) => b.text() === 'run_preview')
    expect(preview.element.disabled).toBe(true)
  })

  it('ungrouped custom query has no preview button but offers supported chart types', async () => {
    const { wrapper, resetForm } = mountForm(
      base({ enableCustomQuery: true, visulizationType: 'line' })
    )
    await flushPromises()
    expect(wrapper.findAll('button').some((b) => b.text() === 'run_preview')).toBe(false)
    const radio = wrapper.findComponent({ name: 'MRadioGroup' })
    expect(radio.props('options').map((o) => o.value)).not.toContain(undefined)
    expect(radio.props('options')).toHaveLength(9)
    expect(resetForm).not.toHaveBeenCalled()
  })

  it('custom query in a kpi does not offer a chart type', async () => {
    const { wrapper } = mountForm(base({ enableCustomQuery: true }), { widgetType: 'kpi' })
    await flushPromises()
    expect(stubIds(wrapper, 'FlotoFormItem')).not.toContain('visualization-radio')
  })

  it('grouped query chart shows a standalone legend switch that merges showLegend into the form', async () => {
    const { wrapper, resetForm } = mountForm(
      base({ enableCustomQuery: true, showLegend: undefined }),
      { grouped: true }
    )
    await flushPromises()
    const sw = wrapper.find('[data-stub="SwitchRow"]')
    expect(sw.attributes('data-checked')).toBe('true')
    await sw.trigger('click')
    expect(resetForm).toHaveBeenLastCalledWith(expect.objectContaining({ showLegend: false }))
  })

  it('grouped manual chart renders the legend switch inside ChartDetail display-extra', async () => {
    const { wrapper } = mountForm(base({ showLegend: false }), { grouped: true })
    await flushPromises()
    const sw = wrapper.find('[data-slot="display-extra"] [data-stub="SwitchRow"]')
    expect(sw.attributes('data-checked')).toBe('false')
  })

  it('ungrouped manual chart has no display-extra legend switch', async () => {
    const { wrapper } = mountForm(base())
    await flushPromises()
    expect(wrapper.find('[data-stub="SwitchRow"]').exists()).toBe(false)
  })

  it('does not render ChartDetail for a kpi', async () => {
    const { wrapper } = mountForm(base(), { widgetType: 'kpi' })
    await flushPromises()
    expect(wrapper.find('[data-stub="ChartDetail"]').exists()).toBe(false)
  })

  it('shows the condition hint only when its translation exists', async () => {
    m.te.mockReturnValue(true)
    const { wrapper } = mountForm(base(), { grouped: true })
    await flushPromises()
    expect(html(wrapper)).toContain('widget_condition_hint')
  })

  it('omits the condition hint without a translation', async () => {
    const { wrapper } = mountForm(base(), { grouped: true })
    await flushPromises()
    expect(html(wrapper)).not.toContain('widget_condition_hint')
  })

  it('hides configuration/condition headings until support data has loaded', async () => {
    let release
    m.getSupportDataApi.mockReturnValue(new Promise((r) => (release = r)))
    const { wrapper } = mountForm(base(), { grouped: true })
    await flushPromises()
    expect(html(wrapper)).not.toContain('configuration')
    release({ dateFilters: [], widget: [] })
    await flushPromises()
    expect(html(wrapper)).toContain('configuration')
  })
})

describe('WidgetForm support data loading', () => {
  it('requests qualifications and columns for the module with its type ids', async () => {
    mountForm(
      base({
        moduleName: Constants.SERVICE_CATALOG,
        serviceCatalogId: 9,
        remoteDeploymentType: 'r',
      })
    )
    await flushPromises()
    expect(m.getAvailableQualificationsApi).toHaveBeenCalledWith(
      Constants.SERVICE_CATALOG,
      expect.objectContaining({ serviceCatalogId: 9, remoteDeploymentType: 'r' })
    )
    expect(m.getSupportDataApi).toHaveBeenCalledWith(
      Constants.SERVICE_CATALOG,
      expect.objectContaining({ serviceCatalogId: 9 })
    )
  })

  it('also loads co-related data and feeds it to the co-relation filter', async () => {
    m.getAvailableQualificationsApi.mockImplementation((_m, o) =>
      Promise.resolve([{ q: o.vulnType === 'x' ? 'co' : 'main' }])
    )
    m.getSupportDataApi.mockImplementation((_m, o) =>
      Promise.resolve({ widget: [o.vulnType === 'x' ? { co: 1 } : { c: 1 }] })
    )
    const { wrapper } = mountForm(
      base({ moduleName: Constants.VULN, vulnType: 'cve_view', coRelatedVulnType: 'x' })
    )
    await flushPromises()
    expect(m.getSupportDataApi).toHaveBeenCalledWith(
      Constants.VULN,
      expect.objectContaining({ vulnType: 'x' })
    )
    const cd = wrapper.findComponent({ name: 'ChartDetail' })
    expect(cd.props('coRelatedSupportData')).toEqual([{ co: 1 }])
    expect(wrapper.find('[data-stub="CoRelationFilter"]').exists()).toBe(true)
  })

  it('no co-relation filter for a plain module', async () => {
    const { wrapper } = mountForm(base())
    await flushPromises()
    expect(wrapper.find('[data-stub="CoRelationFilter"]').exists()).toBe(false)
  })

  it('co-relation setter updates the form', async () => {
    const { wrapper, resetForm } = mountForm(
      base({ moduleName: Constants.VULN, vulnType: 'cve_view' })
    )
    await flushPromises()
    wrapper.findComponent({ name: 'CoRelationFilter' }).vm.$emit('update:modelValue', { a: 1 })
    expect(resetForm).toHaveBeenCalledWith({ a: 1 })
  })

  it.each([
    [Constants.ASSET],
    [Constants.ASSET_HARDWARE],
    [Constants.ASSET_SOFTWARE],
    [Constants.ASSET_NON_IT],
    [Constants.PATCH],
  ])(
    'does not auto-load support data for %s on mount before a type is chosen',
    async (moduleName) => {
      mountForm(base({ moduleName }))
      await flushPromises()
      expect(m.getSupportDataApi).not.toHaveBeenCalled()
    }
  )

  it('loads support data once an asset type is present', async () => {
    mountForm(base({ moduleName: Constants.ASSET, assetTypeId: 5 }))
    await flushPromises()
    expect(m.getSupportDataApi).toHaveBeenCalledWith(
      Constants.ASSET,
      expect.objectContaining({ assetType: 5 })
    )
  })
})

describe('WidgetForm module / type change dependencies', () => {
  it('switching module clears chart config and seeds the patch view type', async () => {
    const { wrapper, resetForm } = mountForm(base({ visulizationType: 'pie', topType: 'asc' }))
    await flushPromises()
    resetForm.mockClear()
    await wrapper.setProps({ value: base({ moduleName: Constants.PATCH }) })
    await flushPromises()
    expect(resetForm).toHaveBeenCalledWith(
      expect.objectContaining({
        moduleName: Constants.PATCH,
        patchType: 'patch',
        vulnType: null,
        topType: 'none',
        visulizationType: 'line',
        dateFilter: null,
        qualifications: { groups: [], operators: [] },
      })
    )
  })

  it('switching to vuln seeds the cve view type', async () => {
    const { wrapper, resetForm } = mountForm(base())
    await flushPromises()
    resetForm.mockClear()
    await wrapper.setProps({ value: base({ moduleName: Constants.VULN }) })
    await flushPromises()
    expect(resetForm).toHaveBeenCalledWith(
      expect.objectContaining({ vulnType: 'cve_view', patchType: null })
    )
  })

  it('initialises condition groups for the new module without making it current', async () => {
    const { wrapper } = mountForm(base())
    await flushPromises()
    await wrapper.setProps({ value: base({ moduleName: 'change' }) })
    await flushPromises()
    expect(m.initConditionGroup).toHaveBeenLastCalledWith('change', false)
  })

  it('auto-selects the default asset type for the new module', async () => {
    m.assetTypes.value = [{ id: 1, systemName: 'hardware' }]
    m.findValueObject.mockReturnValue({ id: 42 })
    const { wrapper, resetForm } = mountForm(base())
    await flushPromises()
    const next = base({ moduleName: Constants.ASSET_HARDWARE })
    await wrapper.setProps({ value: next })
    await flushPromises()
    expect(resetForm).toHaveBeenLastCalledWith(expect.objectContaining({ assetTypeId: 42 }))
  })

  it('keeps an existing asset type instead of auto-selecting', async () => {
    m.findValueObject.mockReturnValue({ id: 42 })
    const { wrapper, resetForm } = mountForm(base())
    await flushPromises()
    resetForm.mockClear()
    await wrapper.setProps({
      value: base({ moduleName: Constants.ASSET_HARDWARE, assetTypeId: 8 }),
    })
    await flushPromises()
    expect(resetForm).not.toHaveBeenCalledWith(expect.objectContaining({ assetTypeId: 42 }))
  })

  it('does not reset when no default asset type is found', async () => {
    const { wrapper, resetForm } = mountForm(base())
    await flushPromises()
    resetForm.mockClear()
    await wrapper.setProps({ value: base({ moduleName: Constants.ASSET_HARDWARE }) })
    await flushPromises()
    // module-change reset only; no follow-up reset that fills an asset type
    expect(resetForm).toHaveBeenCalledTimes(1)
  })

  it('auto-selects the Base CI type for cmdb', async () => {
    m.findValueObject.mockReturnValue({ id: 77 })
    const { wrapper, resetForm } = mountForm(base())
    await flushPromises()
    await wrapper.setProps({ value: base({ moduleName: Constants.CMDB }) })
    await flushPromises()
    expect(m.findValueObject).toHaveBeenCalledWith(
      m.ciTypes.value,
      'Base CI',
      'children',
      'systemName'
    )
    expect(resetForm).toHaveBeenLastCalledWith(expect.objectContaining({ ciTypeId: 77 }))
  })

  it('logs and carries on when condition-group init fails', async () => {
    const err = vi.spyOn(console, 'error').mockImplementation(() => {})
    m.initConditionGroup.mockRejectedValue(new Error('boom'))
    const { wrapper } = mountForm(base())
    await flushPromises()
    await wrapper.setProps({ value: base({ moduleName: 'change' }) })
    await flushPromises()
    expect(err).toHaveBeenCalledWith(
      'Failed to initialize module data for condition groups:',
      expect.any(Error)
    )
    err.mockRestore()
  })

  it('a new widget changing asset type clears config including co-related module', async () => {
    const { wrapper, resetForm } = mountForm(
      base({ moduleName: Constants.ASSET, assetTypeId: 1, coRelatedModuleName: 'patch' })
    )
    await flushPromises()
    resetForm.mockClear()
    await wrapper.setProps({
      value: base({ moduleName: Constants.ASSET, assetTypeId: 2, coRelatedModuleName: 'patch' }),
    })
    await flushPromises()
    expect(resetForm).toHaveBeenCalledWith(
      expect.objectContaining({
        coRelatedModuleName: null,
        visulizationType: 'line',
        topType: 'none',
      })
    )
    expect(m.getSupportDataApi).toHaveBeenLastCalledWith(
      Constants.ASSET,
      expect.objectContaining({ assetType: 2 })
    )
  })

  it('an existing widget changing asset type reloads data but keeps its config', async () => {
    const { wrapper, resetForm } = mountForm(
      base({ id: 1, moduleName: Constants.ASSET, assetTypeId: 1 })
    )
    await flushPromises()
    resetForm.mockClear()
    m.getSupportDataApi.mockClear()
    await wrapper.setProps({ value: base({ id: 1, moduleName: Constants.ASSET, assetTypeId: 2 }) })
    await flushPromises()
    expect(resetForm).not.toHaveBeenCalled()
    expect(m.getSupportDataApi).toHaveBeenCalled()
  })

  it.each([
    ['serviceCatalogId', 1, 2],
    ['remoteDeploymentType', 'a', 'b'],
  ])('a new widget changing %s resets chart config and reloads', async (field, from, to) => {
    const moduleName =
      field === 'serviceCatalogId' ? Constants.SERVICE_CATALOG : Constants.REMOTE_DEPLOYMENT
    const { wrapper, resetForm } = mountForm(base({ moduleName, [field]: from }))
    await flushPromises()
    resetForm.mockClear()
    m.getSupportDataApi.mockClear()
    await wrapper.setProps({ value: base({ moduleName, [field]: to }) })
    await flushPromises()
    expect(resetForm).toHaveBeenCalledWith(
      expect.objectContaining({ topType: 'none', visulizationType: 'line', xAxisColumn: undefined })
    )
    expect(m.getSupportDataApi).toHaveBeenCalled()
  })

  it.each([
    ['serviceCatalogId', Constants.SERVICE_CATALOG],
    ['remoteDeploymentType', Constants.REMOTE_DEPLOYMENT],
  ])('an existing widget changing %s keeps config', async (field, moduleName) => {
    const { wrapper, resetForm } = mountForm(base({ id: 1, moduleName, [field]: 1 }))
    await flushPromises()
    resetForm.mockClear()
    await wrapper.setProps({ value: base({ id: 1, moduleName, [field]: 2 }) })
    await flushPromises()
    expect(resetForm).not.toHaveBeenCalled()
  })

  it('clearing the service catalog does not reload support data', async () => {
    const { wrapper } = mountForm(
      base({ id: 1, moduleName: Constants.SERVICE_CATALOG, serviceCatalogId: 1 })
    )
    await flushPromises()
    m.getSupportDataApi.mockClear()
    await wrapper.setProps({
      value: base({ id: 1, moduleName: Constants.SERVICE_CATALOG, serviceCatalogId: null }),
    })
    await flushPromises()
    expect(m.getSupportDataApi).not.toHaveBeenCalled()
  })

  it('changing the co-related asset type on a new widget clears co-related config', async () => {
    const { wrapper, resetForm } = mountForm(
      base({ moduleName: Constants.PATCH, coRelatedAssetTypeId: 1 })
    )
    await flushPromises()
    resetForm.mockClear()
    await wrapper.setProps({
      value: base({ moduleName: Constants.PATCH, coRelatedAssetTypeId: 2 }),
    })
    await flushPromises()
    expect(resetForm).toHaveBeenCalledWith(
      expect.objectContaining({ coRelatedQualifications: { groups: [], operators: [] } })
    )
  })

  it('an existing widget keeps its config when the co-related asset type changes', async () => {
    const { wrapper, resetForm } = mountForm(
      base({ id: 1, moduleName: Constants.PATCH, coRelatedAssetTypeId: 1 })
    )
    await flushPromises()
    resetForm.mockClear()
    await wrapper.setProps({
      value: base({ id: 1, moduleName: Constants.PATCH, coRelatedAssetTypeId: 2 }),
    })
    await flushPromises()
    expect(resetForm).not.toHaveBeenCalled()
  })

  it('changing the date filter drops the x-axis column', async () => {
    const { wrapper, resetForm } = mountForm(base({ dateFilter: 'today', xAxisColumn: 'a' }))
    await flushPromises()
    resetForm.mockClear()
    await wrapper.setProps({ value: base({ dateFilter: 'week', xAxisColumn: 'a' }) })
    expect(resetForm).toHaveBeenCalledWith(
      expect.objectContaining({ xAxisColumn: undefined, dateFilter: 'week' })
    )
  })

  it('clearing the co-related module resets its type fields', async () => {
    const { wrapper, resetForm } = mountForm(base({ coRelatedModuleName: 'patch' }))
    await flushPromises()
    resetForm.mockClear()
    await wrapper.setProps({ value: base({ coRelatedModuleName: null }) })
    expect(resetForm).toHaveBeenCalledWith(
      expect.objectContaining({
        coRelatedAssetTypeId: null,
        coRelatedPatchType: null,
        coRelatedVulnType: null,
      })
    )
  })
})

describe('WidgetForm co-related report eligibility', () => {
  const eligible = async (value, props = { widgetType: 'widget' }) => {
    const { wrapper } = mountForm(value, props)
    await flushPromises()
    return wrapper.vm.allowedCoRelatedReport
  }

  it.each([
    ['cmdb server ci', ['server'], true],
    ['cmdb desktops ci', ['desktops'], true],
    ['cmdb laptops ci', ['laptops'], true],
    ['cmdb with another ci', ['printer'], false],
  ])('%s', async (_n, systemNames, expected) => {
    m.findValuePathWithItems.mockReturnValue(systemNames.map((systemName) => ({ systemName })))
    expect(await eligible(base({ moduleName: Constants.CMDB, ciTypeId: 2 }))).toBe(expected)
  })

  it('cmdb without the asset licence is not eligible', async () => {
    m.licenseModules.value = []
    m.findValuePathWithItems.mockReturnValue([{ systemName: 'server' }])
    expect(await eligible(base({ moduleName: Constants.CMDB, ciTypeId: 2 }))).toBe(false)
  })

  it.each([
    ['computer asset', 'computer', true],
    ['software asset', 'software', true],
    ['other asset type', 'printer', false],
  ])('asset: %s', async (_n, systemName, expected) => {
    m.findValuePathWithItems.mockReturnValue([{ systemName }])
    expect(await eligible(base({ moduleName: Constants.ASSET, assetTypeId: 1 }))).toBe(expected)
  })

  it('looks up the type tree matching the module prefix', async () => {
    await eligible(base({ moduleName: Constants.CMDB, ciTypeId: 11 }))
    expect(m.findValuePathWithItems).toHaveBeenCalledWith(m.ciTypes.value, 11)
    m.findValuePathWithItems.mockClear()
    await eligible(base({ moduleName: Constants.ASSET, assetTypeId: 12 }))
    expect(m.findValuePathWithItems).toHaveBeenCalledWith(m.assetTypes.value, 12)
  })

  it('non-asset-like modules never look up a type tree', async () => {
    m.findValuePathWithItems.mockClear()
    await eligible(base({ moduleName: Constants.ASSET_NON_IT, assetTypeId: 1 }))
    expect(m.findValuePathWithItems).not.toHaveBeenCalled()
  })

  it.each([
    ['server', 'server'],
    ['desktops', 'desktops'],
    ['laptops', 'laptops'],
  ])('cmdb resolves system name %s', async (_n, systemName) => {
    m.findValuePathWithItems.mockReturnValue([{ systemName }])
    const { wrapper } = mountForm(base({ moduleName: Constants.CMDB, ciTypeId: 2 }))
    await flushPromises()
    expect(wrapper.vm.assetTypeSystemName).toBe(systemName)
  })

  it('cmdb with no recognised ci type has no system name', async () => {
    m.findValuePathWithItems.mockReturnValue([{ systemName: 'printer' }])
    const { wrapper } = mountForm(base({ moduleName: Constants.CMDB, ciTypeId: 2 }))
    await flushPromises()
    expect(wrapper.vm.assetTypeSystemName).toBeUndefined()
  })

  it.each([
    ['computer', 'computer'],
    ['software', 'software'],
    ['printer', undefined],
  ])('asset resolves %s to %s', async (systemName, expected) => {
    m.findValuePathWithItems.mockReturnValue([{ systemName }])
    const { wrapper } = mountForm(base({ moduleName: Constants.ASSET, assetTypeId: 1 }))
    await flushPromises()
    expect(wrapper.vm.assetTypeSystemName).toBe(expected)
  })

  it('other modules have no asset system name', async () => {
    const { wrapper } = mountForm(base())
    await flushPromises()
    expect(wrapper.vm.assetTypeSystemName).toBeUndefined()
  })
})

describe('WidgetForm cxo users', () => {
  it('loads cxo technicians once and emits the transformed options', async () => {
    const { wrapper } = mountForm(base())
    await flushPromises()
    expect(m.getUsersApi).toHaveBeenCalledWith(
      'technician',
      { onlyCxoUser: true },
      {},
      undefined,
      undefined
    )
    expect(wrapper.emitted('cxoUsers')[0][0]).toEqual([{ id: 7, picked: true }])
    expect(wrapper.findComponent({ name: 'WidgetAccessLevel' }).props('cxoUsers')).toBeUndefined()
  })

  it('tolerates a response without items', async () => {
    m.getUsersApi.mockResolvedValue({})
    const { wrapper } = mountForm(base())
    await flushPromises()
    expect(wrapper.emitted('cxoUsers')[0][0]).toEqual([])
  })
})

describe('WidgetForm kpi highlights', () => {
  it('initialises a missing colorConfig on mount', async () => {
    const { resetForm } = mountForm(base(), { widgetType: 'kpi' })
    await flushPromises()
    expect(resetForm).toHaveBeenCalledWith(expect.objectContaining({ colorConfig: [] }))
  })

  it('does not touch an existing colorConfig or a non-kpi form', async () => {
    const { resetForm: r1 } = mountForm(base({ colorConfig: [] }), { widgetType: 'kpi' })
    const { resetForm: r2 } = mountForm(base(), { widgetType: 'widget' })
    await flushPromises()
    expect(r1).not.toHaveBeenCalledWith(expect.objectContaining({ colorConfig: [] }))
    expect(r2).not.toHaveBeenCalledWith(expect.objectContaining({ colorConfig: [] }))
  })

  it.each([
    ['light_theme', '#364658'],
    ['dark_theme', '#ffffff'],
  ])('default highlight colour follows the %s theme', async (theme, color) => {
    m.theme.value = theme
    const { wrapper } = mountForm(base({ colorConfig: [] }), { widgetType: 'kpi' })
    await flushPromises()
    expect(wrapper.findComponent({ name: 'MultipleFormItems' }).props('defaultData')).toEqual({
      color,
      thresholdValue: 0,
      label: '',
    })
  })

  it('new highlight uses the add link', async () => {
    const { wrapper } = mountForm(base({ colorConfig: [] }), { widgetType: 'kpi' })
    await flushPromises()
    expect(wrapper.find('[data-link="add_highlight"]').exists()).toBe(true)
  })

  it('editing the highlight list writes it back through resetForm', async () => {
    const { wrapper, resetForm } = mountForm(base({ colorConfig: [] }), { widgetType: 'kpi' })
    await flushPromises()
    const list = [{ color: '#000', thresholdValue: 3, label: 'x' }]
    wrapper.findComponent({ name: 'MultipleFormItems' }).vm.$emit('update:modelValue', list)
    expect(resetForm).toHaveBeenLastCalledWith(expect.objectContaining({ colorConfig: list }))
  })

  it('renders a removable row per highlight when the widget is editable', async () => {
    const { wrapper } = mountForm(
      base({ canDelete: true, colorConfig: [{ color: '#111', thresholdValue: 1, label: 'a' }] }),
      { widgetType: 'kpi' }
    )
    await flushPromises()
    expect(wrapper.findAll('[data-slot="row"]')).toHaveLength(1)
    expect(wrapper.find('[data-link="delete"]').exists()).toBe(true)
  })

  it('hides the delete link on a read-only widget that cannot be deleted', async () => {
    const { wrapper } = mountForm(
      base({ canDelete: true, colorConfig: [{ color: '#111', thresholdValue: 1, label: 'a' }] }),
      { widgetType: 'kpi', disabled: true }
    )
    await flushPromises()
    expect(wrapper.find('[data-link="delete"]').exists()).toBe(false)
  })

  it('shows a static add-highlight placeholder when disabled and deletable', async () => {
    const { wrapper } = mountForm(base({ canDelete: true, colorConfig: [] }), {
      widgetType: 'kpi',
      disabled: true,
    })
    await flushPromises()
    expect(wrapper.find('[data-stub="MultipleFormItems"]').exists()).toBe(false)
    expect(wrapper.find('a[disabled]').exists()).toBe(true)
  })

  it('allows editing highlights when canDelete is false even if disabled', async () => {
    const { wrapper } = mountForm(base({ canDelete: false, colorConfig: [] }), {
      widgetType: 'kpi',
      disabled: true,
    })
    await flushPromises()
    expect(wrapper.find('[data-stub="MultipleFormItems"]').exists()).toBe(true)
  })

  it('grouped kpi shows the highlights heading, widget does not', async () => {
    const { wrapper: kpi } = mountForm(base({ colorConfig: [] }), {
      widgetType: 'kpi',
      grouped: true,
    })
    const { wrapper: widget } = mountForm(base(), { widgetType: 'widget', grouped: true })
    await flushPromises()
    expect(html(kpi)).toContain('highlight')
    expect(html(widget)).not.toContain('add_highlight')
  })
})
