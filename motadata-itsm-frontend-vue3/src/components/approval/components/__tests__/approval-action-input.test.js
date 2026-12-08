import { describe, it, expect, vi, beforeEach } from 'vitest'
import { nextTick } from 'vue'
import { mount, flushPromises } from '@vue/test-utils'
import { slotStub } from '@tests/helpers/slot-stub'
import { emitModel } from '@tests/helpers/emit-model'

vi.mock('@/state/keyword/api', () => ({
  getKeywordsApi: vi.fn().mockResolvedValue([]),
  getServiceCatalogKeywordsApi: vi.fn().mockResolvedValue({ keywords: [] }),
}))
vi.mock('@/components/email-keywords/keyword-selector.vue', () => ({
  default: {
    name: 'KeywordSelector',
    template: '<div />',
    props: ['availableKeywords', 'moduleName', 'placement'],
  },
}))
vi.mock('@/data/approval', () => ({
  ApprovalTypeOptions: () => [
    { key: 'unanimous', text: 'Unanimous' },
    { key: 'majority', text: 'Majority' },
  ],
}))
vi.mock('@/utils/id', () => ({ generateId: () => 'test-guid' }))
vi.mock('@/constants', () => ({
  default: {
    ASSET: 'asset',
    ASSET_HARDWARE: 'asset_hardware',
    ASSET_NON_IT: 'asset_non_it',
    ASSET_CONSUMABLE: 'asset_consumable',
    ASSET_UPDATE: 'asset_update',
    CMDB: 'cmdb',
    REQUEST: 'request',
    SERVICE_CATALOG: 'service_catalog',
    PROBLEM: 'problem',
    CHANGE: 'change',
    RELEASE: 'release',
  },
}))
vi.mock('@/editor/rich-editor.vue', () => ({
  default: { name: 'FlotoRichEditor', template: '<div />', props: ['modelValue'] },
}))
vi.mock('@/state/user-group', () => ({
  useUserGroupStore: () => ({ init: vi.fn().mockResolvedValue({}) }),
}))

import { getKeywordsApi, getServiceCatalogKeywordsApi } from '@/state/keyword/api'
import ApprovalActionInput from '../approval-action-input.vue'

describe('ApprovalActionInput', () => {
  const defaultProps = {
    modelValue: { approvalType: 'unanimous', subject: 'Test' },
    moduleName: 'request',
  }

  it('renders without errors', () => {
    const wrapper = mount(ApprovalActionInput, { props: defaultProps })
    expect(wrapper.exists()).toBe(true)
  })

  it('has correct default prop values', () => {
    const wrapper = mount(ApprovalActionInput, { props: defaultProps })
    expect(wrapper.props('actionInputIndex')).toBe(-1)
    expect(wrapper.props('useFromValue')).toBe(false)
    expect(wrapper.props('useAction')).toBe(false)
    expect(wrapper.props('useBg')).toBe(false)
  })

  it('emits update:modelValue when approvalType changes', async () => {
    const wrapper = mount(ApprovalActionInput, { props: defaultProps })
    const state = wrapper.vm.$.setupState
    state.approvalType = 'majority'
    await wrapper.vm.$nextTick()
    expect(wrapper.emitted('update:modelValue')).toBeTruthy()
  })

  it('emits remove when the remove trigger is clicked', async () => {
    const wrapper = mount(ApprovalActionInput, {
      props: { ...defaultProps, useAction: true, actionInputIndex: 1 },
      global: { stubs: { MTooltip: slotStub('MTooltip') } },
    })
    await wrapper.find('a.remove-action').trigger('click')
    expect(wrapper.emitted('remove')).toHaveLength(1)
  })

  it.each([
    ['first row', { useAction: true, actionInputIndex: 0 }],
    ['useAction off', { useAction: false, actionInputIndex: 2 }],
  ])('hides the remove trigger for %s', (_, extra) => {
    const wrapper = mount(ApprovalActionInput, {
      props: { ...defaultProps, ...extra },
      global: { stubs: { MTooltip: slotStub('MTooltip') } },
    })
    expect(wrapper.find('a.remove-action').exists()).toBe(false)
  })

  it('applies the background classes only with useBg', () => {
    const on = mount(ApprovalActionInput, { props: { ...defaultProps, useBg: true } })
    const off = mount(ApprovalActionInput, { props: defaultProps })
    expect(on.classes()).toContain('bg-gradient')
    expect(off.classes()).not.toContain('bg-gradient')
  })

  describe('v-model setters', () => {
    const mountWith = (props = {}) =>
      mount(ApprovalActionInput, {
        props: {
          modelValue: { approvalType: 'unanimous', subject: 'Keep' },
          moduleName: 'request',
          useFromValue: true,
          actionOption: {
            fieldDetailsMap: {
              fromRequesterGroup: [{ key: 1 }],
              fromTechnicianGroup: [{ key: 2 }],
              fromUsers: [{ key: 3 }],
            },
          },
          ...props,
        },
      })

    it.each([
      ['approvalType', 'MRadioGroup', 0, 'update:modelValue', 'majority'],
      ['requesterGroups', 'FlotoRequesterGroupPicker', 0, 'update:modelValue', [1, 2]],
      ['technicianGroups', 'FlotoTechnicianGroupPicker', 0, 'update:modelValue', [3]],
      ['groupId', 'FlotoTechnicianGroupPicker', 1, 'update:modelValue', 7],
      ['technicianId', 'FlotoTechnicianPicker', 0, 'update:modelValue', 9],
      ['users', 'FlotoRequesterPicker', 0, 'update:modelValue', [5]],
      ['fromRequesterGroup', 'FlotoDropdownPicker', 0, 'update:modelValue', [1]],
      ['fromTechnicianGroup', 'FlotoDropdownPicker', 1, 'update:modelValue', [2]],
      ['fromUsers', 'FlotoDropdownPicker', 2, 'update:modelValue', [3]],
    ])('%s merges into modelValue', async (name, child, index, event, value) => {
      const wrapper = mountWith()
      await emitModel(wrapper, child, value, { index, event })
      expect(wrapper.emitted('update:modelValue').at(-1)[0]).toEqual({
        approvalType: 'unanimous',
        subject: 'Keep',
        [name]: value,
      })
    })

    it('subject form item writes the subject', async () => {
      const wrapper = mountWith()
      const item = wrapper
        .findAllComponents({ name: 'FlotoFormItem' })
        .find((c) => c.attributes('id') === 'subject')
      item.vm.$emit('update:modelValue', 'New subject')
      await nextTick()
      expect(wrapper.emitted('update:modelValue').at(-1)[0].subject).toBe('New subject')
    })

    it('description editor writes the description', async () => {
      const wrapper = mountWith()
      await emitModel(wrapper, 'FlotoRichEditor', '<p>hi</p>')
      expect(wrapper.emitted('update:modelValue').at(-1)[0].description).toBe('<p>hi</p>')
    })

    it.each([
      ['asset', 'includeAssetUser', 0],
      ['cmdb', 'includeAssetUser', 0],
      ['request', 'includeManagerUser', 0],
      ['request', 'includeAssigneeManagerUser', 1],
      ['request', 'includeDepartmetHead', 2],
    ])('%s checkbox %s #%i emits checked value', async (moduleName, key, index) => {
      const wrapper = mountWith({ moduleName })
      await emitModel(wrapper, 'MCheckbox', true, { index, event: 'change' })
      expect(wrapper.emitted('update:modelValue').at(-1)[0][key]).toBe(true)
    })

    it.each([
      ['approvalType', 'MRadioGroup', 0],
      ['requesterGroups', 'FlotoRequesterGroupPicker', 0],
      ['technicianGroups', 'FlotoTechnicianGroupPicker', 0],
      ['groupId', 'FlotoTechnicianGroupPicker', 1],
      ['technicianId', 'FlotoTechnicianPicker', 0],
      ['fromRequesterGroup', 'FlotoDropdownPicker', 0],
      ['fromTechnicianGroup', 'FlotoDropdownPicker', 1],
      ['fromUsers', 'FlotoDropdownPicker', 2],
      ['includeAssetUser', 'MCheckbox', 0],
    ])('%s setter starts from an empty object without modelValue', async (name, child, index) => {
      const wrapper = mountWith({
        modelValue: undefined,
        moduleName: name === 'includeAssetUser' ? 'asset' : 'request',
      })
      await emitModel(wrapper, child, 'v', {
        index,
        event: child === 'MCheckbox' ? 'change' : 'update:modelValue',
      })
      expect(wrapper.emitted('update:modelValue').at(-1)[0]).toEqual({ [name]: 'v' })
    })

    it('setters work when modelValue is undefined', async () => {
      const wrapper = mountWith({ modelValue: undefined })
      await emitModel(wrapper, 'FlotoRequesterPicker', [1])
      expect(wrapper.emitted('update:modelValue').at(-1)[0]).toEqual({ users: [1] })
    })
  })

  describe('visibility by module and useFromValue', () => {
    const idsOf = (wrapper) =>
      wrapper.findAllComponents({ name: 'FlotoFormItem' }).map((c) => c.attributes('id'))

    it.each([
      ['asset', ['include-asset-user'], ['include-ci-user', 'include-manager-user']],
      ['asset_hardware', ['include-asset-user'], ['include-ci-user']],
      ['asset_non_it', ['include-asset-user'], ['include-ci-user']],
      ['asset_consumable', ['include-asset-user'], ['include-ci-user']],
      ['cmdb', ['include-ci-user'], ['include-asset-user', 'include-manager-user']],
      [
        'change',
        ['include-manager-user', 'include-assignee-manager-user', 'include-department-head'],
        ['include-asset-user', 'include-ci-user'],
      ],
      ['unknown', [], ['include-asset-user', 'include-ci-user', 'include-manager-user']],
    ])('%s module shows %j', (moduleName, shown, hidden) => {
      const ids = idsOf(mount(ApprovalActionInput, { props: { ...defaultProps, moduleName } }))
      shown.forEach((id) => expect(ids).toContain(id))
      hidden.forEach((id) => expect(ids).not.toContain(id))
    })

    it.each([
      ['request', true],
      ['problem', true],
      ['release', true],
      ['service_catalog', true],
      ['asset', false],
      ['cmdb', false],
    ])('%s module stage-activation pickers shown=%s', (moduleName, shown) => {
      const wrapper = mount(ApprovalActionInput, { props: { ...defaultProps, moduleName } })
      expect(wrapper.findComponent({ name: 'FlotoTechnicianPicker' }).exists()).toBe(shown)
    })

    it('shows the "from" pickers only when useFromValue and options exist', () => {
      const actionOption = { fieldDetailsMap: { fromUsers: [{ key: 1 }] } }
      const on = mount(ApprovalActionInput, {
        props: { ...defaultProps, useFromValue: true, actionOption },
      })
      const off = mount(ApprovalActionInput, {
        props: { ...defaultProps, useFromValue: false, actionOption },
      })
      expect(on.findAllComponents({ name: 'FlotoDropdownPicker' })).toHaveLength(1)
      expect(off.findAllComponents({ name: 'FlotoDropdownPicker' })).toHaveLength(0)
    })
  })

  describe('keywords', () => {
    beforeEach(() => vi.clearAllMocks())

    it('loads service catalog keywords when serviceCatalogId is set', async () => {
      getServiceCatalogKeywordsApi.mockResolvedValue({ keywords: ['k1'] })
      mount(ApprovalActionInput, { props: { ...defaultProps, serviceCatalogId: 12 } })
      await flushPromises()
      expect(getServiceCatalogKeywordsApi).toHaveBeenCalledWith(12, { isApprovalTemplate: true })
      expect(getKeywordsApi).not.toHaveBeenCalled()
    })

    it.each([
      ['asset', 'laptop', 'laptop'],
      ['asset_update', 'laptop', 'laptop'],
      ['asset', undefined, 'asset'],
      ['request', 'laptop', 'request'],
    ])(
      'module %s with sub-module %s requests keywords for %s',
      async (moduleName, sub, expected) => {
        mount(ApprovalActionInput, {
          props: { ...defaultProps, moduleName, subModuleName: sub },
        })
        await flushPromises()
        expect(getKeywordsApi).toHaveBeenCalledWith(expected, undefined, {
          definedPropertyType: 'email_template_type',
          isApprovalTemplate: true,
        })
      }
    )

    it('passes loaded keywords to the keyword selector', async () => {
      getKeywordsApi.mockResolvedValue([{ keyword: 'a' }])
      const wrapper = mount(ApprovalActionInput, { props: defaultProps })
      await flushPromises()
      expect(wrapper.findComponent({ name: 'KeywordSelector' }).props('availableKeywords')).toEqual(
        [{ keyword: 'a' }]
      )
    })

    it('inserts a selected keyword into the editor and refocuses on hide', async () => {
      const addContent = vi.fn()
      const focus = vi.fn()
      const wrapper = mount(ApprovalActionInput, { props: defaultProps })
      const editor = wrapper.vm.$.setupState
      editor.templateFormat = { addContentAtCurrentPosition: addContent, focus }
      const selector = wrapper.findComponent({ name: 'KeywordSelector' })
      selector.vm.$emit('selected', { keyword: '{{x}}' })
      selector.vm.$emit('hide')
      expect(addContent).toHaveBeenCalledWith(' {{x}} ')
      expect(focus).toHaveBeenCalled()
    })
  })
})
