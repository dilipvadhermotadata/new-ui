import { describe, it, expect, vi, beforeEach } from 'vitest'
import { mount, flushPromises } from '@vue/test-utils'
import { nextTick } from 'vue'

// Covers the copy-to-clipboard affordance, the requester field-mapping guards
// and the link-asset rule gating that change-service-split-view.test.js leaves.

const mockGetFormApi = vi.hoisted(() =>
  vi.fn().mockResolvedValue({ id: 555, fields: [{ id: 1, paramName: 'subject' }] })
)
const mockGetFieldMappingApi = vi.hoisted(() => vi.fn().mockResolvedValue({ mapping: [] }))
const linkState = vi.hoisted(() => ({ current: null }))

vi.mock('@/composables/useI18n', () => ({ useI18n: () => ({ t: (k) => k, tc: (k) => k }) }))
vi.mock('@/constants', () => ({
  default: { REQUEST: 'request', SERVICE_CATALOG: 'service_catalog', ASSET: 'asset', CMDB: 'cmdb' },
}))
vi.mock('@ui', () => ({ errorNotification: vi.fn() }))
vi.mock('@/modules/form/form-api', () => ({ getFormApi: mockGetFormApi }))
vi.mock('@/state/field-mapping/api', () => ({ getFieldMappingApi: mockGetFieldMappingApi }))
vi.mock('@/data/form', () => ({ flattenFields: (f) => f || [] }))
vi.mock('@/state/form', () => ({
  useFormComputed: () => ({
    requestForm: { value: { fields: [{ id: 10, paramName: 'subject' }] } },
  }),
}))
vi.mock('../../../components/action-menu-items/conversion/use-link-asset-ci', async () => {
  const { ref, computed } = await import('vue')
  linkState.current = {
    selectedAssets: ref([]),
    selectedCi: ref([]),
    showAssetLinkButton: ref(true),
    showCiLinkButton: ref(true),
  }
  linkState.current.assetLinkIds = computed(() =>
    linkState.current.selectedAssets.value.map((a) => `${a.id}:${a.model}`)
  )
  linkState.current.ciLinkIds = computed(() =>
    linkState.current.selectedCi.value.map((a) => `${a.id}:${a.model}`)
  )
  return { useLinkAssetCi: () => linkState.current }
})
vi.mock('@/modules/ticket/components/link-asset-drawer.vue', () => ({
  default: {
    name: 'LinkAssetDrawer',
    props: ['moduleName', 'defaultSelectedAssets', 'serviceCatalogId', 'isDisabled'],
    emits: ['change'],
    template: '<button class="link-drawer" :data-module="moduleName" />',
  },
}))
vi.mock('@/components/providers/form-rules-provider/form-rules-provider.vue', () => ({
  default: { name: 'FormRulesProvider', template: '<div><slot /></div>' },
}))
vi.mock('@/components/form-consumer.vue', () => ({
  default: {
    name: 'FormConsumer',
    props: ['modelValue', 'formFields', 'disabled', 'moduleName'],
    emits: ['update:modelValue'],
    data: () => ({ fieldRulesState: {} }),
    methods: { handleRequesterSelected: vi.fn() },
    template: '<div class="form-consumer" />',
  },
}))

import ChangeServiceSplitView from '../../../components/action-menu-items/conversion/change-service-split-view.vue'

const RESOURCE = { id: 1, subject: 'Test SR', serviceCatalogId: 100 }

const mountView = (props = {}) =>
  mount(ChangeServiceSplitView, {
    props: { value: {}, resource: RESOURCE, serviceCatalogId: 200, ...props },
    attachTo: document.body,
  })

const st = (w) => w.vm.$.setupState

beforeEach(() => {
  vi.clearAllMocks()
  mockGetFormApi.mockResolvedValue({ id: 555, fields: [{ id: 1, paramName: 'subject' }] })
  mockGetFieldMappingApi.mockResolvedValue({ mapping: [] })
  linkState.current.selectedAssets.value = []
  linkState.current.selectedCi.value = []
  linkState.current.showAssetLinkButton.value = true
  linkState.current.showCiLinkButton.value = true
  document.body.innerHTML = ''
})

describe('ChangeServiceSplitView — read-only side', () => {
  it('strips validation off the copied original fields', () => {
    const w = mountView()
    st(w).originalFormFields = [
      {
        id: 1,
        rules: 'required',
        required: true,
        children: [{ id: 2, rules: 'required', required: true }],
      },
    ]
    const [field] = st(w).readOnlyServiceFields
    expect(field).toMatchObject({ rules: '', required: false })
    expect(field.children[0]).toMatchObject({ rules: '', required: false })
  })

  it('strips validation off the original incident fields too', () => {
    const w = mountView()
    st(w).originalIncidentFields = [{ id: 1, rules: 'required', required: true }]
    expect(st(w).readOnlyIncidentFields[0]).toMatchObject({ rules: '', required: false })
  })

  it('tolerates an empty original form', () => {
    const w = mountView()
    st(w).originalFormFields = []
    expect(st(w).readOnlyServiceFields).toEqual([])
  })
})

describe('ChangeServiceSplitView — link selection sync', () => {
  it('pushes the chosen assets into the conversion payload', async () => {
    const w = mountView()
    linkState.current.selectedAssets.value = [{ id: 9, model: 'asset_hardware' }]
    await nextTick()
    await nextTick()
    const emitted = w.emitted('update:value')
    expect(emitted.at(-1)[0].linkAssetIds).toEqual(['9:asset_hardware'])
  })

  it('pushes the chosen CIs into the conversion payload', async () => {
    const w = mountView()
    linkState.current.selectedCi.value = [{ id: 4, model: 'cmdb' }]
    await nextTick()
    await nextTick()
    expect(w.emitted('update:value').at(-1)[0].linkCiIds).toEqual(['4:cmdb'])
  })

  it('stays quiet when neither link button is offered', async () => {
    linkState.current.showAssetLinkButton.value = false
    linkState.current.showCiLinkButton.value = false
    const w = mountView()
    linkState.current.selectedAssets.value = [{ id: 9, model: 'asset_hardware' }]
    await nextTick()
    await nextTick()
    expect(w.emitted('update:value')).toBeUndefined()
  })

  it('does not re-emit when the selection has not actually changed', async () => {
    const w = mountView({ value: { linkAssetIds: ['9:asset_hardware'], linkCiIds: [] } })
    linkState.current.selectedAssets.value = [{ id: 9, model: 'asset_hardware' }]
    await nextTick()
    await nextTick()
    expect(w.emitted('update:value')).toBeUndefined()
  })

  it('merges rather than replacing the existing payload', async () => {
    const w = mountView({ value: { subject: 'kept' } })
    linkState.current.selectedAssets.value = [{ id: 9, model: 'asset_hardware' }]
    await nextTick()
    await nextTick()
    expect(w.emitted('update:value').at(-1)[0].subject).toBe('kept')
  })
})

describe('ChangeServiceSplitView — link rules', () => {
  it('reads no rules before the form has loaded', () => {
    const w = mountView()
    expect(st(w).linkAssetRules).toEqual({})
    expect(st(w).linkCiRules).toEqual({})
  })
})

describe('ChangeServiceSplitView — requester field mapping', () => {
  it('applies the mapping once for the service form', () => {
    const w = mountView()
    const handleRequesterSelected = vi.fn()
    st(w).formRef = { handleRequesterSelected }
    st(w).onRequesterSelected({ id: 7 })
    st(w).onRequesterSelected({ id: 7 })
    expect(handleRequesterSelected).toHaveBeenCalledTimes(1)
  })

  it('ignores a requester with no id', () => {
    const w = mountView()
    const handleRequesterSelected = vi.fn()
    st(w).formRef = { handleRequesterSelected }
    st(w).onRequesterSelected(null)
    st(w).onRequesterSelected({})
    expect(handleRequesterSelected).not.toHaveBeenCalled()
    expect(st(w).fieldMappingApplied).toBe(false)
  })

  it('applies the mapping once for the incident form', () => {
    const w = mountView()
    const handleRequesterSelected = vi.fn()
    st(w).incidentFormRef = { handleRequesterSelected }
    st(w).onIncidentRequesterSelected({ id: 7 })
    st(w).onIncidentRequesterSelected({ id: 7 })
    expect(handleRequesterSelected).toHaveBeenCalledTimes(1)
  })

  it('ignores an incident requester with no id', () => {
    const w = mountView()
    const handleRequesterSelected = vi.fn()
    st(w).incidentFormRef = { handleRequesterSelected }
    st(w).onIncidentRequesterSelected(undefined)
    expect(handleRequesterSelected).not.toHaveBeenCalled()
  })

  it('does not throw when the form has not mounted yet', () => {
    const w = mountView()
    st(w).formRef = null
    st(w).incidentFormRef = null
    expect(() => st(w).onRequesterSelected({ id: 7 })).not.toThrow()
    expect(() => st(w).onIncidentRequesterSelected({ id: 7 })).not.toThrow()
  })
})

describe('ChangeServiceSplitView — copy to clipboard', () => {
  const writeText = vi.fn()

  beforeEach(() => {
    vi.useFakeTimers()
    Object.assign(navigator, { clipboard: { writeText } })
    writeText.mockClear()
  })

  const formItem = (text) => {
    const item = document.createElement('div')
    item.className = 'ant-form-item'
    const content = document.createElement('div')
    content.className = 'ant-form-item-control-input-content'
    content.textContent = text
    item.appendChild(content)
    document.body.appendChild(item)
    return { item, content }
  }

  it('copies the value of the field that was clicked', () => {
    const w = mountView()
    const { item, content } = formItem('  Printer down  ')
    st(w).onCopyClick({ target: content })
    expect(writeText).toHaveBeenCalledWith('Printer down')
    expect(item.classList.contains('is-copied')).toBe(true)
  })

  it('clears the copied marker after a moment', () => {
    const w = mountView()
    const { item, content } = formItem('Printer down')
    st(w).onCopyClick({ target: content })
    vi.advanceTimersByTime(1600)
    expect(item.classList.contains('is-copied')).toBe(false)
  })

  it('moves the marker to the most recent field', () => {
    const w = mountView()
    const first = formItem('one')
    const second = formItem('two')
    st(w).onCopyClick({ target: first.content })
    st(w).onCopyClick({ target: second.content })
    expect(first.item.classList.contains('is-copied')).toBe(false)
    expect(second.item.classList.contains('is-copied')).toBe(true)
  })

  it('ignores a click outside any field', () => {
    const w = mountView()
    const stray = document.createElement('div')
    document.body.appendChild(stray)
    st(w).onCopyClick({ target: stray })
    expect(writeText).not.toHaveBeenCalled()
  })

  it('copies nothing from an empty field', () => {
    const w = mountView()
    const { content } = formItem('   ')
    st(w).onCopyClick({ target: content })
    expect(writeText).not.toHaveBeenCalled()
  })
})

describe('ChangeServiceSplitView — exposed validation', () => {
  it('exposes the link asset/ci check to the parent drawer', async () => {
    const w = mountView()
    await flushPromises()
    expect(typeof w.vm.validateLinkAssetCi).toBe('function')
  })
})
