import { describe, it, expect, vi, beforeEach } from 'vitest'
import { shallowMount } from '@vue/test-utils'
import { flushPromises } from '@vue/test-utils'

vi.mock('@utils/id', () => ({ generateId: vi.fn(() => 'new-guid-123') }))
vi.mock('@/composables/useI18n', () => ({
  useI18n: () => ({
    t: (k, params) => (params ? `${k}:${JSON.stringify(params)}` : k),
    tc: (k) => k,
  }),
}))
vi.mock('@/state/technician/helpers', () => ({
  useTechnicianComputed: vi.fn(() => ({
    technicianOptions: { value: [{ key: 1, name: 'Alice' }] },
  })),
}))
vi.mock('@/state/user-group/helpers', () => ({
  useUserGroupComputed: vi.fn(() => ({
    technicianGroupsOptions: { value: [{ key: 10, text: 'IT Group' }] },
  })),
}))

import ApprovalActionList from '../approval-action-list.vue'

const makeAction = (guid, technicianId = 0, groupId = 0) => ({
  guid,
  approvalType: 'unanimous',
  technicianId,
  groupId,
})

const mountList = (props = {}) =>
  shallowMount(ApprovalActionList, {
    props: {
      modelValue: [],
      actionOptions: [],
      ...props,
    },
  })

describe('ApprovalActionList', () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  it('renders without errors', () => {
    expect(mountList().exists()).toBe(true)
  })

  it('emits update:modelValue on mount when modelValue is non-empty', () => {
    const wrapper = mountList({ modelValue: [makeAction('g1', 1, 10)] })
    const emitted = wrapper.emitted('update:modelValue')
    expect(emitted).toBeTruthy()
    expect(emitted[0][0]).toHaveLength(1)
  })

  it('does NOT emit update:modelValue on mount when modelValue is empty', () => {
    const wrapper = mountList({ modelValue: [] })
    expect(wrapper.emitted('update:modelValue')).toBeFalsy()
  })

  it('canAddAction is true when max is not set', () => {
    const wrapper = mountList({ modelValue: [] })
    expect(wrapper.vm.$.setupState.canAddAction).toBe(true)
  })

  it('canAddAction is true when modelValue length < max', () => {
    const wrapper = mountList({ modelValue: [makeAction('g1')], max: 3 })
    expect(wrapper.vm.$.setupState.canAddAction).toBe(true)
  })

  it('canAddAction is false when modelValue length >= max', () => {
    const wrapper = mountList({ modelValue: [makeAction('g1'), makeAction('g2')], max: 2 })
    expect(wrapper.vm.$.setupState.canAddAction).toBe(false)
  })

  it('handleAddAction emits new action with generated guid', () => {
    const wrapper = mountList({ modelValue: [makeAction('g1')] })
    wrapper.vm.$.setupState.handleAddAction()
    const emitted = wrapper.emitted('update:modelValue')
    const lastEmit = emitted[emitted.length - 1][0]
    expect(lastEmit).toHaveLength(2)
    expect(lastEmit[1].guid).toBe('new-guid-123')
    expect(lastEmit[1].approvalType).toBe('unanimous')
  })

  it('handleRemoveAction removes the action with matching guid', () => {
    const actions = [makeAction('g1'), makeAction('g2'), makeAction('g3')]
    const wrapper = mountList({ modelValue: actions })
    wrapper.vm.$.setupState.handleRemoveAction('g2')
    const emitted = wrapper.emitted('update:modelValue')
    const lastEmit = emitted[emitted.length - 1][0]
    expect(lastEmit).toHaveLength(2)
    expect(lastEmit.find((a) => a.guid === 'g2')).toBeUndefined()
  })

  it('handleChangeAction updates the action at the matching guid', () => {
    const actions = [makeAction('g1'), makeAction('g2')]
    const wrapper = mountList({ modelValue: actions })
    wrapper.vm.$.setupState.handleChangeAction({ technicianId: 99, groupId: 0 }, 'g1')
    const emitted = wrapper.emitted('update:modelValue')
    const lastEmit = emitted[emitted.length - 1][0]
    expect(lastEmit[0].technicianId).toBe(99)
  })

  it('getDescription returns technicianGroupDescription when groupId > 0', () => {
    const wrapper = mountList()
    const desc = wrapper.vm.$.setupState.getDescription({ groupId: 10, technicianId: 0 })
    expect(desc.technicianGroupDescription).toContain('set_technician_group_to')
    expect(desc.technicianGroupDescription).toContain('IT Group')
  })

  it('getDescription returns technicianDescription when technicianId > 0', () => {
    const wrapper = mountList()
    const desc = wrapper.vm.$.setupState.getDescription({ groupId: 0, technicianId: 1 })
    expect(desc.technicianDescription).toContain('set_technician_to')
    expect(desc.technicianDescription).toContain('Alice')
  })

  it('getDescription returns empty strings when ids are 0', () => {
    const wrapper = mountList()
    const desc = wrapper.vm.$.setupState.getDescription({ groupId: 0, technicianId: 0 })
    expect(desc.technicianGroupDescription).toBe('')
    expect(desc.technicianDescription).toBe('')
  })

  it('shows add button when canAddAction is true', () => {
    const wrapper = mountList({ modelValue: [] })
    expect(wrapper.html()).toContain('add_stage')
  })
})
