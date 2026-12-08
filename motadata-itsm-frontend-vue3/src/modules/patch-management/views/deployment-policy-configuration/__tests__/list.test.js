/**
 * @testType Component
 * @covers src/modules/patch-management/views/deployment-policy-configuration/list.vue
 * @description Tests the DeploymentPolicyConfiguration list view including CRUD slot rendering,
 * inline policy name editing, form header/actions, and create/update/delete API calls.
 */
import { describe, it, expect, vi, beforeEach } from 'vitest'
import { shallowMount, mount } from '@vue/test-utils'
import { h } from 'vue'

const CrudStub = {
  name: 'FlotoCrudContainer',
  props: ['fetchFn', 'createFn', 'updateFn', 'deleteFn', 'columns', 'defaultItem'],
  setup(_, { slots }) {
    return () =>
      h('div', { class: 'crud-stub' }, [
        slots['add-controls']?.({ create: () => {} }),
        slots['form-header']?.({ item: { id: 1 } }),
        slots['form-header']?.({ item: {} }),
        slots['form-items']?.({ item: {}, resetForm: () => {} }),
        slots['form-actions']?.({
          submit: () => {},
          cancel: () => {},
          item: { id: 1 },
          processing: false,
        }),
        slots['form-actions']?.({
          submit: () => {},
          cancel: () => {},
          item: {},
          processing: false,
        }),
        slots.name?.({ item: { name: 'policy-a' }, edit: () => {} }),
        slots.actions?.({ item: { id: 1 }, remove: () => {}, edit: () => {} }),
      ])
  },
}

vi.mock('@/composables/useI18n', () => ({
  useI18n: () => ({
    t: (key) => key,
    tc: (key) => key,
  }),
}))
vi.mock('moment', () => ({
  default: vi.fn(() => ({ format: vi.fn(() => '12:00 AM') })),
}))
vi.mock('../deployment-policy-form.vue', () => ({
  default: { name: 'DeploymentPolicyForm', template: '<div />', props: ['formData', 'resetForm'] },
}))

vi.mock('../../../api/deployment-policy-api', () => ({
  getDeploymentPoliciesApi: vi.fn().mockResolvedValue({ items: [], total: 0 }),
  createDeploymentPoliciesApi: vi.fn().mockResolvedValue({ id: 1 }),
  updateDeploymentPoliciesApi: vi.fn().mockResolvedValue({ id: 1 }),
  deleteDeploymentPoliciesApi: vi.fn().mockResolvedValue({}),
}))

import DeploymentPolicyList from '../list.vue'
import {
  getDeploymentPoliciesApi,
  createDeploymentPoliciesApi,
  updateDeploymentPoliciesApi,
  deleteDeploymentPoliciesApi,
} from '../../../api/deployment-policy-api'

describe('DeploymentPolicyList Component', () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  it('renders without errors', () => {
    expect(shallowMount(DeploymentPolicyList).exists()).toBe(true)
  })

  it('defines 3 table columns', () => {
    const wrapper = shallowMount(DeploymentPolicyList)
    expect(wrapper.vm.tableColumns).toHaveLength(3)
  })

  it('defaultItem has expected defaults', () => {
    const wrapper = shallowMount(DeploymentPolicyList)
    expect(wrapper.vm.defaultItem.initiatePolicy).toBe('on_next_cycle')
    expect(wrapper.vm.defaultItem.rebootPolicy).toBe('do_nothing')
    expect(wrapper.vm.defaultItem.deploymentDays).toHaveLength(7)
  })

  it('getDeploymentPolicies delegates to API', async () => {
    const wrapper = shallowMount(DeploymentPolicyList)
    await wrapper.vm.getDeploymentPolicies(10, 0)
    expect(getDeploymentPoliciesApi).toHaveBeenCalledWith({}, 10, 0)
  })

  it('createDeploymentPolicies adds enabled flag', async () => {
    const wrapper = shallowMount(DeploymentPolicyList)
    await wrapper.vm.createDeploymentPolicies({ name: 'Policy1' })
    expect(createDeploymentPoliciesApi).toHaveBeenCalledWith(
      expect.objectContaining({ name: 'Policy1', enabled: true })
    )
  })

  it('deleteDeploymentPolicies passes id', async () => {
    const wrapper = shallowMount(DeploymentPolicyList)
    await wrapper.vm.deleteDeploymentPolicies({ id: 5 })
    expect(deleteDeploymentPoliciesApi).toHaveBeenCalledWith(5)
  })

  it('updateDeploymentPolicies delegates to API', async () => {
    const wrapper = shallowMount(DeploymentPolicyList)
    await wrapper.vm.updateDeploymentPolicies({ id: 1, name: 'Updated' })
    expect(updateDeploymentPoliciesApi).toHaveBeenCalledWith({ id: 1, name: 'Updated' })
  })

  it('defaultItem has forceDeploymentDays set to 2', () => {
    const wrapper = shallowMount(DeploymentPolicyList)
    expect(wrapper.vm.defaultItem.forceDeploymentDays).toBe(2)
  })

  it('defaultItem fromTime and toTime are formatted strings', () => {
    const wrapper = shallowMount(DeploymentPolicyList)
    expect(wrapper.vm.defaultItem.fromTime).toBe('12:00 AM')
    expect(wrapper.vm.defaultItem.toTime).toBe('12:00 AM')
  })

  it('table columns include name, description, actions', () => {
    const wrapper = shallowMount(DeploymentPolicyList)
    const keys = wrapper.vm.tableColumns.map((c) => c.key)
    expect(keys).toEqual(['name', 'description', 'actions'])
  })

  describe('slot rendering', () => {
    const mountWithSlots = () =>
      mount(DeploymentPolicyList, {
        global: {
          stubs: { FlotoCrudContainer: CrudStub, FlotoDeleteBtn: true },
        },
      })

    it('renders add-controls with create_deployment_policy label', () => {
      expect(mountWithSlots().html()).toContain('create_deployment_policy')
    })

    it('renders form-header with edit / create variants', () => {
      expect(mountWithSlots().html()).toContain('value_deployment_policy')
    })

    it('renders form-actions with update and cancel labels', () => {
      const html = mountWithSlots().html()
      expect(html).toContain('update')
      expect(html).toContain('cancel')
    })

    it('renders name slot with item name via FlotoAnchorLink', () => {
      expect(mountWithSlots().html()).toContain('policy-a')
    })

    it('renders actions slot with edit tooltip and delete button', () => {
      expect(mountWithSlots().html()).toContain('edit')
    })
  })
})
