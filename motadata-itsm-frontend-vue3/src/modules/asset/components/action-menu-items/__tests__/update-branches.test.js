import { describe, it, expect, vi, beforeEach } from 'vitest'
import { shallowMount, flushPromises } from '@vue/test-utils'
import { h } from 'vue'

const { bulkUpdateApi, state, customFieldsAll, customFieldsType, flatten } = vi.hoisted(() => ({
  bulkUpdateApi: vi.fn(),
  state: {
    enableMsp: false,
    assetTypes: [{ id: 1, systemName: 'x' }],
    ciTypes: [],
    fields: [],
    rules: {},
  },
  customFieldsAll: vi.fn(),
  customFieldsType: vi.fn(),
  flatten: vi.fn(),
}))

vi.mock('@/composables/useI18n', () => ({
  useI18n: () => ({ t: (k) => k, tc: (k, n) => (n ? `${k}#${n}` : k) }),
}))
vi.mock('../../../asset-api', () => ({ bulkUpdateApi }))
vi.mock('@/state/asset-type/helpers', () => ({
  useAssetTypeComputed: () => ({
    assetTypes: {
      get value() {
        return state.assetTypes
      },
    },
  }),
}))
vi.mock('@/state/ci-type/helpers', () => ({
  useCiTypeComputed: () => ({
    ciTypes: {
      get value() {
        return state.ciTypes
      },
    },
  }),
}))
vi.mock('@/state/form/helpers', () => ({
  useFormComputed: () => ({
    assetForm: {
      get value() {
        return { fields: state.fields }
      },
    },
  }),
}))
vi.mock('@/state/msp-config/helpers', async () => {
  const { computed } = await import('vue')
  return { useMspConfigComputed: () => ({ enableMsp: computed(() => state.enableMsp) }) }
})
vi.mock('@/state/custom-rules/helpers', () => ({
  useCustomRulesComputed: () => new Proxy({}, { get: (_, k) => state.rules[k] }),
}))
vi.mock('@modules/asset/helpers/asset-custom-fields', () => ({
  customFieldsForAllAssetType: customFieldsAll,
  customFieldForAssetType: customFieldsType,
  customFieldAttributesTypePrefix: () => 'p',
}))
vi.mock('@data/form', () => ({ flattenFields: flatten }))

import Constants from '@/constants'
import Update from '../update.vue'

const pickerNames = [
  'FlotoCITypePicker',
  'FlotoAssetTypePicker',
  'FlotoImpactPicker',
  'FlotoStatusPicker',
  'FlotoDepartmentPicker',
  'FlotoLocationPicker',
  'FlotoBusinessServicePicker',
  'FlotoTechnicianGroupPicker',
  'FlotoTechnicianPicker',
  'FlotoRequesterPicker',
  'FlotoCategoryPicker',
  'FlotoDatePicker',
  'FlotoAttachment',
  'FlotoTagsPicker',
  'ProductPicker',
  'VendorPicker',
  'AssetGroupPicker',
  'SoftwareTypePicker',
  'AssetConditionPicker',
  'ManufacturerPicker',
  'CompanyPicker',
  'FormConsumer',
]
const stubs = Object.fromEntries(
  pickerNames.map((name) => [
    name,
    {
      name,
      props: ['modelValue', 'moduleName'],
      emits: ['update:modelValue'],
      render: () => h('i'),
    },
  ])
)
Object.assign(stubs, {
  FlotoDrawerForm: {
    name: 'FlotoDrawerForm',
    props: ['open'],
    emits: ['submit', 'cancel'],
    render() {
      return h('div', [
        h('header', this.$slots.header?.()),
        this.$slots.default?.(),
        h(
          'footer',
          this.$slots.actions?.({
            hide: () => this.$emit('cancel'),
            submit: () => this.$emit('submit'),
          })
        ),
      ])
    },
  },
  MRow: {
    render() {
      return h('div', this.$slots.default?.())
    },
  },
  MCol: {
    render() {
      return h('div', this.$slots.default?.())
    },
  },
  FlotoFormItem: {
    name: 'FlotoFormItem',
    props: ['label'],
    render() {
      return h('div', { class: 'fi', 'data-label': this.label }, this.$slots.default?.())
    },
  },
  MButton: {
    name: 'MButton',
    props: ['loading'],
    emits: ['click'],
    render() {
      return h('button', { onClick: () => this.$emit('click') }, this.$slots.default?.())
    },
  },
  MCheckbox: {
    name: 'MCheckbox',
    render() {
      return h('label', this.$slots.default?.())
    },
  },
  MDivider: { render: () => h('hr') },
})

const mountUpdate = (moduleName = Constants.ASSET_HARDWARE, selectedIds = [1, 2]) =>
  shallowMount(Update, { props: { moduleName, selectedIds }, global: { stubs } })

const labels = (w) => w.findAll('.fi').map((n) => n.attributes('data-label'))
const pick = (w, name, i = 0) => w.findAllComponents({ name })[i]

beforeEach(() => {
  vi.clearAllMocks()
  Object.assign(state, {
    enableMsp: false,
    assetTypes: [{ id: 1, systemName: 'x' }],
    ciTypes: [],
    fields: [],
    rules: {},
  })
  bulkUpdateApi.mockResolvedValue({ failed: [] })
  customFieldsAll.mockReturnValue([])
  customFieldsType.mockReturnValue([])
  flatten.mockImplementation((f) => f)
})

describe('update.vue field visibility per module', () => {
  it.each([
    [
      Constants.ASSET_HARDWARE,
      {
        has: [
          'asset_type',
          'asset_group',
          'location',
          'used_by',
          'asset_condition',
          'category',
          'acquition_date',
          'assignment_date',
          'warranty_start_date',
          'warranty_expiration_date',
          'audit_date',
          'manufacturer',
        ],
        not: ['ci_type', 'ci_group', 'software_type', 'software_category'],
      },
    ],
    [
      Constants.ASSET_NON_IT,
      {
        has: ['warranty_start_date', 'audit_date', 'asset_condition', 'location'],
        not: ['manufacturer', 'software_type'],
      },
    ],
    [
      Constants.ASSET_SOFTWARE,
      {
        has: ['software_type', 'software_category', 'acquition_date', 'category'],
        not: [
          'location',
          'used_by',
          'asset_condition',
          'assignment_date',
          'warranty_start_date',
          'manufacturer',
        ],
      },
    ],
    [
      Constants.ASSET_CONSUMABLE,
      {
        has: ['location', 'used_by', 'category'],
        not: [
          'asset_condition',
          'acquition_date',
          'assignment_date',
          'warranty_start_date',
          'software_type',
        ],
      },
    ],
    [
      Constants.CMDB,
      {
        has: ['ci_type', 'ci_group', 'location', 'used_by'],
        not: [
          'asset_type',
          'asset_group',
          'category',
          'acquition_date',
          'asset_condition',
          'manufacturer',
        ],
      },
    ],
  ])('%s', (moduleName, { has, not }) => {
    const l = labels(mountUpdate(moduleName))
    has.forEach((k) => expect(l).toContain(k))
    not.forEach((k) => expect(l).not.toContain(k))
  })

  it.each([
    [true, 1],
    [false, 0],
  ])('company picker visible=%s when enableMsp', (msp, count) => {
    state.enableMsp = msp
    expect(mountUpdate().findAllComponents({ name: 'CompanyPicker' })).toHaveLength(count)
  })

  it('cmdb uses ci status field and asset uses status field', () => {
    expect(pick(mountUpdate(Constants.CMDB), 'FlotoStatusPicker').props('moduleName')).toBe(
      Constants.CMDB
    )
    expect(pick(mountUpdate(), 'FlotoStatusPicker').props('moduleName')).toBe(Constants.ASSET)
  })

  it.each([
    [1, 'edit asset_hardware'],
    [3, 'edit asset_hardware#2'],
  ])('header pluralises with %i selected', (n, text) => {
    const w = mountUpdate(
      Constants.ASSET_HARDWARE,
      Array.from({ length: n }, (_, i) => i)
    )
    expect(w.find('header').text().replace(/\s+/g, ' ').trim()).toBe(text)
  })
})

describe('update.vue form data building', () => {
  it.each([
    ['FlotoStatusPicker', 'statusId', 5],
    ['FlotoAssetTypePicker', 'assetTypeId', 2],
    ['FlotoImpactPicker', 'impactId', 3],
    ['ProductPicker', 'productId', 4],
    ['FlotoTechnicianGroupPicker', 'managedByGroupId', 8],
    ['FlotoRequesterPicker', 'assignedUserIds', [1, 2]],
  ])('%s writes %s into the submitted payload', async (comp, key, value) => {
    const w = mountUpdate()
    pick(w, comp).vm.$emit('update:modelValue', value)
    await w.find('button').trigger('click')
    expect(bulkUpdateApi.mock.calls[0][2]).toMatchObject({ [key]: value })
  })

  it('falsy picker values are dropped, but 0/false kept via non-"|| undefined" fields', async () => {
    const w = mountUpdate()
    pick(w, 'FlotoStatusPicker').vm.$emit('update:modelValue', 5)
    pick(w, 'FlotoStatusPicker').vm.$emit('update:modelValue', null)
    pick(w, 'FlotoTechnicianPicker').vm.$emit('update:modelValue', 0)
    await w.find('button').trigger('click')
    const payload = bulkUpdateApi.mock.calls[0][2]
    expect('statusId' in payload).toBe(false)
    expect(payload.managedById).toBe(0)
  })

  it('empty attachments/tags arrays are omitted, non-empty kept', async () => {
    const w = mountUpdate()
    pick(w, 'FlotoAttachment').vm.$emit('update:modelValue', [])
    pick(w, 'FlotoTagsPicker').vm.$emit('update:modelValue', ['a'])
    await w.find('button').trigger('click')
    const payload = bulkUpdateApi.mock.calls[0][2]
    expect('fileAttachments' in payload).toBe(false)
    expect(payload.tags).toEqual(['a'])
  })

  it('cmdb picks write ciTypeId / ciGroupId / ciStatusId', async () => {
    const w = mountUpdate(Constants.CMDB)
    pick(w, 'FlotoCITypePicker').vm.$emit('update:modelValue', 1)
    pick(w, 'AssetGroupPicker').vm.$emit('update:modelValue', 2)
    pick(w, 'FlotoStatusPicker').vm.$emit('update:modelValue', 3)
    await w.find('button').trigger('click')
    expect(bulkUpdateApi.mock.calls[0][2]).toMatchObject({
      ciTypeId: 1,
      ciGroupId: 2,
      ciStatusId: 3,
    })
  })
})

describe('update.vue submit', () => {
  it('calls bulkUpdateApi with ids, type and asset defaults, then emits results and closes', async () => {
    bulkUpdateApi.mockResolvedValue({ failed: [{ id: 2 }] })
    const w = mountUpdate(Constants.ASSET_HARDWARE, [1, 2])
    w.vm.open()
    await w.vm.$nextTick()
    expect(w.findComponent({ name: 'FlotoDrawerForm' }).props('open')).toBe(true)
    await w.find('button').trigger('click')
    const args = bulkUpdateApi.mock.calls[0]
    expect(args[0]).toBe(Constants.ASSET_HARDWARE)
    expect(args[1]).toEqual([1, 2])
    expect(args[2]).toMatchObject({ append: true })
    expect(args[3]).toBeUndefined()
    expect(args[5]).toBeUndefined()
    await flushPromises()
    expect(w.emitted('bulk-update-error')[0]).toEqual([[{ id: 2 }]])
    expect(w.emitted('done')).toHaveLength(1)
    expect(w.findComponent({ name: 'FlotoDrawerForm' }).props('open')).toBe(false)
  })

  it('treats a missing failed list as empty', async () => {
    bulkUpdateApi.mockResolvedValue({})
    const w = mountUpdate()
    await w.find('button').trigger('click')
    await flushPromises()
    expect(w.emitted('bulk-update-error')[0]).toEqual([[]])
  })

  it('cmdb submit passes the "ci" kind', async () => {
    const w = mountUpdate(Constants.CMDB)
    await w.find('button').trigger('click')
    expect(bulkUpdateApi.mock.calls[0][3]).toBe('ci')
  })

  it.each([
    [true, 'your_request_is_submitted_for_approval'],
    [false, undefined],
  ])('approval rule=%s -> message %s', async (flag, message) => {
    state.rules = { [`${Constants.ASSET_HARDWARE}AskForApproval`]: { value: flag } }
    const w = mountUpdate()
    await w.find('button').trigger('click')
    expect(bulkUpdateApi.mock.calls[0][5]).toBe(message)
  })

  it('failure resets processing and does not emit done', async () => {
    let reject
    bulkUpdateApi.mockReturnValue(new Promise((_, r) => (reject = r)))
    const w = mountUpdate()
    await w.find('button').trigger('click')
    expect(w.findComponent({ name: 'MButton' }).props('loading')).toBe(true)
    reject(new Error('x'))
    await flushPromises()
    expect(w.findComponent({ name: 'MButton' }).props('loading')).toBe(false)
    expect(w.emitted('done')).toBeUndefined()
  })

  it('clears falsy custom field values before sending', async () => {
    state.fields = [{ type: 'text', attributes: { model: Constants.ASSET } }]
    customFieldsAll.mockReturnValue([{ key: 'cf' }])
    const w = mountUpdate()
    pick(w, 'FormConsumer').vm.$emit('update:modelValue', { a: 'keep', b: '', c: 0 })
    await w.find('button').trigger('click')
    const fv = bulkUpdateApi.mock.calls[0][2].fieldValueDetails
    expect(fv).toEqual({ a: 'keep', b: undefined, c: undefined })
  })

  it('triggerAction emits trigger and opens the form after 400ms', async () => {
    vi.useFakeTimers()
    const w = mountUpdate()
    w.vm.triggerAction()
    expect(w.emitted('trigger')).toHaveLength(1)
    vi.advanceTimersByTime(399)
    await w.vm.$nextTick()
    expect(w.findComponent({ name: 'FlotoDrawerForm' }).props('open')).toBe(false)
    vi.advanceTimersByTime(1)
    await w.vm.$nextTick()
    expect(w.findComponent({ name: 'FlotoDrawerForm' }).props('open')).toBe(true)
    vi.useRealTimers()
  })

  it('cancel closes the drawer', async () => {
    const w = mountUpdate()
    w.vm.open()
    await w.vm.$nextTick()
    w.findComponent({ name: 'FlotoDrawerForm' }).vm.$emit('cancel')
    await w.vm.$nextTick()
    expect(w.findComponent({ name: 'FlotoDrawerForm' }).props('open')).toBe(false)
  })
})

describe('update.vue custom fields', () => {
  const field = (type, model, extra = {}) => ({ type, attributes: { model, ...extra } })

  it('only supported field types of the matching model, excluding system-managed, are offered and made optional', () => {
    state.fields = [
      field('text', Constants.ASSET),
      field('text', Constants.CMDB),
      field('checkbox', Constants.ASSET),
      field('number', Constants.ASSET, { systemManagedField: true }),
    ]
    customFieldsAll.mockImplementation((f) => f.map((x) => ({ ...x, required: true })))
    const w = mountUpdate()
    expect(customFieldsAll.mock.calls[0][0]).toHaveLength(1)
    expect(customFieldsAll.mock.calls[0][1]).toBe(Constants.ASSET_HARDWARE)
    expect(w.findComponent({ name: 'FormConsumer' }).exists()).toBe(true)
    expect(w.find('h5').text()).toBe('Custom Fields')
  })

  it('cmdb reads cmdb-model fields and ci types', () => {
    state.fields = [field('dropdown', Constants.CMDB), field('dropdown', Constants.ASSET)]
    state.ciTypes = [{ id: 9, systemName: 'cmdb' }]
    customFieldsType.mockReturnValue([])
    customFieldsAll.mockReturnValue([])
    mountUpdate(Constants.CMDB)
    expect(customFieldsAll.mock.calls[0][0]).toHaveLength(1)
    expect(customFieldsType.mock.calls[0][0]).toBe(Constants.CMDB)
  })

  it('resolves the asset type id for type-specific fields', () => {
    state.assetTypes = [
      { id: 1, systemName: 'other', children: [] },
      { id: 42, systemName: Constants.ASSET_HARDWARE },
    ]
    mountUpdate()
    expect(customFieldsType.mock.calls[0][2]).toBeDefined()
  })

  it('no custom fields hides the section', () => {
    const w = mountUpdate()
    expect(w.findComponent({ name: 'FormConsumer' }).exists()).toBe(false)
    expect(w.find('h5').exists()).toBe(false)
  })
})
