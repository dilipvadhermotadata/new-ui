import { describe, it, expect, vi } from 'vitest'
import { shallowMount } from '@vue/test-utils'

vi.mock('@/composables/useI18n', () => ({
  useI18n: () => ({ t: (k) => k, tc: (k) => k }),
}))

vi.mock('@/state/status/helpers', () => ({
  useStatusMethods: () => ({
    findStatusFromId: vi.fn(() => ({ id: 9, name: 'Rejected', stage: 'implementation' })),
    findStatus: vi.fn((mod, name, stage) =>
      name === 'in progress' && stage === 'planning' ? { id: 42 } : undefined
    ),
  }),
}))

import BackToPlanningCard from '../back-to-planning-card.vue'

const mount = (props = {}) =>
  shallowMount(BackToPlanningCard, {
    props: { resource: { id: 1 }, moduleName: 'change', ...props },
  })

describe('back-to-planning-card.vue', () => {
  it('stays hidden until the API says the transition is allowed', () => {
    expect(mount().find('.btp-card').exists()).toBe(false)
  })

  it('renders for change once backToPlanning is set', () => {
    const wrapper = mount({ resource: { id: 1, backToPlanning: true } })
    expect(wrapper.find('.btp-card').exists()).toBe(true)
  })

  it('is not offered on modules without stages', () => {
    const wrapper = mount({ moduleName: 'request', resource: { id: 1, backToPlanning: true } })
    expect(wrapper.find('.btp-card').exists()).toBe(false)
  })

  it('is not offered on a read-only record', () => {
    const wrapper = mount({ resource: { id: 1, backToPlanning: true }, disabled: true })
    expect(wrapper.find('.btp-card').exists()).toBe(false)
  })

  it('titles itself with the rejected stage status', () => {
    const rejected = mount({ resource: { id: 1, backToPlanning: true, prevStatusId: 9 } })
    expect(rejected.find('.btp-title').text()).toBe('implementation Rejected')
  })

  it('falls back to the live status before a transition is pending', () => {
    const wrapper = mount({ resource: { id: 1, backToPlanning: true, statusId: 9 } })
    expect(wrapper.find('.btp-title').text()).toBe('implementation Rejected')
  })

  it('stays untitled when no status resolves', () => {
    const wrapper = mount({ resource: { id: 1, backToPlanning: true } })
    expect(wrapper.find('.btp-title').exists()).toBe(false)
  })

  it('emits the planning in-progress status id, not a stage key', () => {
    const wrapper = mount({ resource: { id: 1, backToPlanning: true, prevStatusId: 9 } })
    wrapper.findComponent({ name: 'FlotoAnchorLink' }).vm.$emit('click')
    expect(wrapper.emitted('change')).toEqual([[{ statusId: 42 }]])
  })
})
