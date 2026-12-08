import { describe, it, expect, vi, beforeEach } from 'vitest'
import { shallowMount } from '@vue/test-utils'
import { h as vh } from 'vue'

const h = vi.hoisted(() => ({ fields: [], path: [] }))

vi.mock('@/state/form/helpers', () => ({
  useFormComputed: () => ({ assetForm: { value: { fields: h.fields } } }),
}))

vi.mock('@/state/form/formStore', () => ({
  useFormStore: () => ({ isLoading: vi.fn(() => false) }),
}))

vi.mock('@/state/asset-type/helpers', () => ({
  useAssetTypeComputed: () => ({ assetTypes: { value: [] } }),
}))

vi.mock('@/state/ci-type/helpers', () => ({
  useCiTypeComputed: () => ({ ciTypes: { value: [] } }),
}))

vi.mock('@data/recursive', () => ({
  findValuePathWithItems: vi.fn(() => h.path),
}))

vi.mock('@modules/asset/helpers/asset-custom-fields', () => ({
  customFieldsForAllAssetType: vi.fn(() => []),
  customFieldAttributesTypePrefix: vi.fn(() => 'asset'),
  customFieldAttributesModuleName: vi.fn(() => 'asset'),
}))

vi.mock('@/constants', () => ({
  default: { ASSET: 'asset', CMDB: 'cmdb' },
}))

vi.mock('lodash/cloneDeep', () => ({
  default: (v) => JSON.parse(JSON.stringify(v)),
}))

import CustomFieldsSection from '../../components/property/custom-fields-section.vue'
import { customFieldsForAllAssetType } from '@modules/asset/helpers/asset-custom-fields'

const wrap = (overrides = {}) =>
  shallowMount(CustomFieldsSection, {
    props: {
      resource: { id: 1, assetTypeId: 1, fieldValueDetails: {} },
      moduleName: 'asset_hardware',
      updateApi: vi.fn().mockResolvedValue({}),
      ...overrides,
    },
  })

describe('CustomFieldsSection', () => {
  beforeEach(() => {
    customFieldsForAllAssetType.mockReturnValue([])
    h.fields.length = 0
    h.path.length = 0
  })

  it('renders nothing when the asset type has no custom fields', () => {
    const wrapper = wrap()
    expect(wrapper.findComponent({ name: 'CustomFieldTab' }).exists()).toBe(false)
    // The edit modal renders this under the system fields; an empty state there reads as an error.
    expect(wrapper.findComponent({ name: 'FlotoNoData' }).exists()).toBe(false)
    expect(wrapper.text()).toBe('')
  })

  it('renders CustomFieldTab once custom fields exist', () => {
    customFieldsForAllAssetType.mockReturnValue([{ id: 1 }])
    const wrapper = wrap()
    expect(wrapper.findComponent({ name: 'CustomFieldTab' }).exists()).toBe(true)
  })

  it('merges field edits into its own working copy, not the parent resource', () => {
    customFieldsForAllAssetType.mockReturnValue([{ id: 1 }])
    const resource = { id: 1, assetTypeId: 1, fieldValueDetails: {} }
    const wrapper = wrap({ resource })
    wrapper.vm.$.setupState.handleFieldValueChange({ newField: 'value' })
    expect(wrapper.vm.$.setupState.workingAsset.fieldValueDetails.newField).toBe('value')
    expect(resource.fieldValueDetails.newField).toBeUndefined()
  })

  it('re-clones the working copy when the resource is replaced by a save elsewhere', async () => {
    customFieldsForAllAssetType.mockReturnValue([{ id: 1 }])
    const wrapper = wrap()
    wrapper.vm.$.setupState.handleFieldValueChange({ stale: 'yes' })
    await wrapper.setProps({
      resource: { id: 1, assetTypeId: 1, fieldValueDetails: { committed: 'ok' } },
    })
    const details = wrapper.vm.$.setupState.workingAsset.fieldValueDetails
    expect(details.committed).toBe('ok')
    expect(details.stale).toBeUndefined()
  })

  it('re-emits edit-property-tab from CustomFieldTab', async () => {
    customFieldsForAllAssetType.mockReturnValue([{ id: 1 }])
    const wrapper = wrap()
    await wrapper.findComponent({ name: 'CustomFieldTab' }).vm.$emit('edit-property-tab')
    expect(wrapper.emitted('edit-property-tab')).toBeTruthy()
  })

  it('searches fields nested inside a section, not just the section title', async () => {
    customFieldsForAllAssetType.mockReturnValue([
      {
        id: 's1',
        title: 'Asset Other Info',
        type: 'section',
        fields: [
          { id: 'b', title: 'Used By', type: 'text' },
          { id: 'c', title: 'Note', type: 'textarea' },
        ],
      },
    ])
    const wrapper = wrap({ searchQuery: 'note' })
    const tab = wrapper.findComponent({ name: 'CustomFieldTab' })
    expect(tab.props('customFieldsForAll')[0].fields.map((f) => f.id)).toEqual(['c'])
    expect(wrapper.vm.visibleFieldCount).toBe(1)
    expect(wrapper.vm.totalFieldCount).toBe(2)
  })

  describe('dirty', () => {
    const tab = (wrapper) => wrapper.findComponent({ name: 'CustomFieldTab' })

    it('stays clean until a custom field value changes', async () => {
      customFieldsForAllAssetType.mockReturnValue([{ id: 7 }])
      const wrapper = wrap({ resource: { id: 1, assetTypeId: 1, fieldValueDetails: { 7: 'a' } } })
      expect(wrapper.vm.dirty).toBe(false)
      tab(wrapper).vm.$emit('change', { 7: 'b' })
      await wrapper.vm.$nextTick()
      expect(wrapper.vm.dirty).toBe(true)
    })

    // Asset change events also carry assetTypeId/id; a reverted edit is not a change.
    it('ignores the non-field keys asset change events carry', async () => {
      customFieldsForAllAssetType.mockReturnValue([{ id: 7 }])
      const wrapper = wrap({ resource: { id: 1, assetTypeId: 1, fieldValueDetails: { 7: 'a' } } })
      tab(wrapper).vm.$emit('change', { 7: 'a', assetTypeId: 1, id: 1 })
      await wrapper.vm.$nextTick()
      expect(wrapper.vm.dirty).toBe(false)
    })
  })

  describe('per-asset-type fields', () => {
    const typeField = (id, title) => ({
      id,
      title,
      type: 'text',
      attributes: { model: 'asset', assetTypeId: '1' },
    })
    const tab = (wrapper) => wrapper.findComponent({ name: 'CustomFieldTab' })

    it('passes the fields of each type in the asset type path, narrowed by the search', () => {
      h.fields.push(typeField('a', 'Warranty'), typeField('b', 'Colour'))
      h.path.push({ id: 1 })
      const wrapper = wrap({ searchQuery: 'colo' })
      expect(Object.keys(tab(wrapper).props('customFieldForAssetType'))).toEqual(['1'])
      expect(
        tab(wrapper)
          .props('customFieldForAssetType')[1]
          .map((f) => f.id)
      ).toEqual(['b'])
      expect(wrapper.vm.visibleFieldCount).toBe(1)
      expect(wrapper.vm.totalFieldCount).toBe(2)
    })
  })

  describe('form surface exposed to hosts', () => {
    const calls = { submit: vi.fn(() => 'submitted'), validate: vi.fn(() => 'valid') }
    const TabStub = {
      name: 'CustomFieldTab',
      setup(_, { expose }) {
        expose({ ...calls, updating: true })
        return () => vh('div')
      },
    }
    const mountWithTab = () => {
      customFieldsForAllAssetType.mockReturnValue([{ id: 1 }])
      return shallowMount(CustomFieldsSection, {
        props: {
          resource: { id: 1, assetTypeId: 1, fieldValueDetails: {} },
          moduleName: 'asset_hardware',
          updateApi: vi.fn(),
        },
        global: { stubs: { CustomFieldTab: TabStub } },
      })
    }

    it('delegates submit and validate to the tab', () => {
      const wrapper = mountWithTab()
      expect(wrapper.vm.submit()).toBe('submitted')
      expect(wrapper.vm.validate()).toBe('valid')
    })

    it('reports the tab as updating and the section as having fields', () => {
      const wrapper = mountWithTab()
      expect(wrapper.vm.updating).toBe(true)
      expect(wrapper.vm.hasFields).toBe(true)
    })

    it('is inert with no custom fields: nothing to submit, validate or update', () => {
      const wrapper = wrap()
      expect(wrapper.vm.submit()).toBeUndefined()
      expect(wrapper.vm.validate()).toBeUndefined()
      expect(wrapper.vm.updating).toBe(false)
      expect(wrapper.vm.hasFields).toBe(false)
    })
  })
})
