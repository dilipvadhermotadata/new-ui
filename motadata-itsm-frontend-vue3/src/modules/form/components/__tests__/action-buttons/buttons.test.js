import { vi, describe, it, expect } from 'vitest'

vi.mock('@/composables/useI18n', () => ({
  useI18n: () => ({ t: (k) => k, tc: (k) => k }),
}))

vi.mock('../../action-buttons/collapse.vue', () => ({
  default: { template: '<div class="collapse-btn" />', name: 'CollapseButton' },
}))
vi.mock('../../action-buttons/expand.vue', () => ({
  default: { template: '<div class="expand-btn" />', name: 'ExpandButton' },
}))
vi.mock('../../action-buttons/duplicate.vue', () => ({
  default: {
    template: '<div class="duplicate-btn" data-action-button="duplicate" />',
    name: 'ControlDuplicateBtn',
  },
}))
vi.mock('../../action-buttons/edit.vue', () => ({
  default: {
    template: '<div class="edit-btn" data-action-button="edit" />',
    name: 'ControlEditBtn',
  },
}))
vi.mock('../../action-buttons/delete.vue', () => ({
  default: {
    template: '<div class="delete-btn" data-action-button="delete" />',
    name: 'ControlDeleteBtn',
  },
}))

import { mount } from '@vue/test-utils'
import ActionButtons from '../../action-buttons/buttons.vue'

describe('ActionButtons', () => {
  it('renders without errors', () => {
    const wrapper = mount(ActionButtons)
    expect(wrapper.exists()).toBe(true)
  })

  it('shows collapse button when fieldWidthText is "full" and allowSplitField is true', () => {
    const wrapper = mount(ActionButtons, {
      props: { fieldWidthText: 'full', allowSplitField: true },
    })
    expect(wrapper.find('.collapse-btn').exists()).toBe(true)
    expect(wrapper.find('.expand-btn').exists()).toBe(false)
  })

  it('shows expand button when fieldWidthText is "half" and allowSplitField is true', () => {
    const wrapper = mount(ActionButtons, {
      props: { fieldWidthText: 'half', allowSplitField: true },
    })
    expect(wrapper.find('.expand-btn').exists()).toBe(true)
    expect(wrapper.find('.collapse-btn').exists()).toBe(false)
  })

  it('hides both collapse and expand when allowSplitField is false', () => {
    const wrapper = mount(ActionButtons, {
      props: { allowSplitField: false },
    })
    expect(wrapper.find('.collapse-btn').exists()).toBe(false)
    expect(wrapper.find('.expand-btn').exists()).toBe(false)
  })

  it('hides duplicate button when "duplicate" is in blockedBtns', () => {
    const wrapper = mount(ActionButtons, {
      props: { blockedBtns: ['duplicate'] },
    })
    expect(wrapper.find('.duplicate-btn').exists()).toBe(false)
  })

  it('hides edit button when "edit" is in blockedBtns', () => {
    const wrapper = mount(ActionButtons, {
      props: { blockedBtns: ['edit'] },
    })
    expect(wrapper.find('.edit-btn').exists()).toBe(false)
  })

  it('hides delete button when "delete" is in blockedBtns', () => {
    const wrapper = mount(ActionButtons, {
      props: { blockedBtns: ['delete'] },
    })
    expect(wrapper.find('.delete-btn').exists()).toBe(false)
  })

  it('shows all action buttons when blockedBtns is empty', () => {
    const wrapper = mount(ActionButtons, {
      props: { blockedBtns: [] },
    })
    expect(wrapper.find('.duplicate-btn').exists()).toBe(true)
    expect(wrapper.find('.edit-btn').exists()).toBe(true)
    expect(wrapper.find('.delete-btn').exists()).toBe(true)
  })

  it('has default props', () => {
    const wrapper = mount(ActionButtons)
    expect(wrapper.props('blockedBtns')).toEqual([])
    expect(wrapper.props('fieldWidthText')).toBe('half')
    expect(wrapper.props('allowSplitField')).toBe(true)
  })
})
