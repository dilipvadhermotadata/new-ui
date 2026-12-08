import { describe, it, expect, vi } from 'vitest'
import { mount, shallowMount } from '@vue/test-utils'

vi.mock('vue-router', async (importOriginal) => ({
  ...(await importOriginal()),
  useRoute: () => ({ query: {}, params: {}, path: '/', name: undefined }),
  useRouter: () => ({ push: vi.fn(), replace: vi.fn(), go: vi.fn(), back: vi.fn() }),
}))

vi.mock('@/composables/useI18n', () => ({
  useI18n: () => ({ t: (k) => k, tc: (k) => k }),
}))
vi.mock('../../../components/tenant-preferences-form.vue', () => ({
  default: {
    name: 'TenatPrefrencesForm',
    template: '<div class="stub-TenantPrefForm" />',
    props: ['type', 'availableFields'],
  },
}))
vi.mock('../../leave-management/leave-type-list.vue', () => ({
  default: { name: 'LeaveTypeList', template: '<div class="stub-LeaveTypeList" />' },
}))

import LeaveManagementView from '../../leave-management/leave-management.vue'

// Pierce MTab/MTabPane stubs so v-if branches in slot templates execute.
const tabStubs = {
  MTab: { name: 'MTab', template: '<div class="stub-MTab"><slot /></div>', props: ['activeKey'] },
  MTabPane: {
    name: 'MTabPane',
    template: '<div class="stub-MTabPane"><slot /></div>',
    props: ['tab'],
  },
  AdminPage: { name: 'AdminPage', template: '<div class="stub-AdminPage"><slot /></div>' },
  FlotoScrollView: {
    name: 'FlotoScrollView',
    template: '<div class="stub-FlotoScrollView"><slot /></div>',
  },
}

describe('LeaveManagementView', () => {
  it('renders without errors', () => {
    expect(shallowMount(LeaveManagementView).exists()).toBe(true)
  })

  it('defaults currentTab to leave_type', () => {
    const wrapper = shallowMount(LeaveManagementView)
    expect(wrapper.vm.currentTab).toBe('leave_type')
  })

  it('renders inside AdminPage', () => {
    const wrapper = shallowMount(LeaveManagementView)
    expect(wrapper.html()).toContain('stub-AdminPage')
  })

  it('renders LeaveTypeList when currentTab is leave_type', () => {
    const wrapper = mount(LeaveManagementView, { global: { stubs: tabStubs } })
    expect(wrapper.findComponent({ name: 'LeaveTypeList' }).exists()).toBe(true)
    expect(wrapper.findComponent({ name: 'TenatPrefrencesForm' }).exists()).toBe(false)
  })

  it('renders TenatPrefrencesForm when currentTab is leave_configuration', async () => {
    const wrapper = mount(LeaveManagementView, { global: { stubs: tabStubs } })
    wrapper.vm.$.setupState.currentTab = 'leave_configuration'
    await wrapper.vm.$nextTick()
    expect(wrapper.findComponent({ name: 'TenatPrefrencesForm' }).exists()).toBe(true)
    expect(wrapper.findComponent({ name: 'LeaveTypeList' }).exists()).toBe(false)
  })

  it('passes correct props to TenatPrefrencesForm', async () => {
    const wrapper = mount(LeaveManagementView, { global: { stubs: tabStubs } })
    wrapper.vm.$.setupState.currentTab = 'leave_configuration'
    await wrapper.vm.$nextTick()
    const form = wrapper.findComponent({ name: 'TenatPrefrencesForm' })
    expect(form.props('type')).toBe('leave_configuration')
    expect(form.props('availableFields')).toEqual(['enableAssignmentRule', 'thresholdLeaveBalance'])
  })

  it('currentTab v-model is reactive', async () => {
    const wrapper = mount(LeaveManagementView, { global: { stubs: tabStubs } })
    wrapper.vm.$.setupState.currentTab = 'leave_configuration'
    await wrapper.vm.$nextTick()
    expect(wrapper.vm.$.setupState.currentTab).toBe('leave_configuration')
  })
})
