import { describe, it, expect, vi } from 'vitest'
import { mount } from '@vue/test-utils'

vi.mock('@/state/custom-rules/helpers', () => ({
  useCustomRulesComputed: () => ({
    getDialogFields: vi.fn(() => ['statusId', 'priorityId']),
    getQualifiedDialogFields: vi.fn(() => ({
      statusId: [3, 4],
      priorityId: [1, 2],
    })),
  }),
}))

vi.mock('@/state/status/helpers', () => ({
  useStatusComputed: () => ({
    requestStatus: {
      value: [
        { key: 3, archived: false },
        { key: 4, archived: false },
      ],
    },
    problemStatus: { value: [] },
    changeStatus: { value: [] },
    releaseStatus: { value: [] },
    taskStatus: { value: [] },
    assetStatus: { value: [] },
    purchaseStatus: { value: [] },
  }),
}))

vi.mock('@/constants', () => ({
  default: {
    REQUEST: 'request',
    PROBLEM: 'problem',
    CHANGE: 'change',
    RELEASE: 'release',
    TASK: 'task',
    ASSET: 'asset',
    PURCHASE: 'purchase',
    SERVICE_CATALOG: 'service_catalog',
  },
}))

import DialogRules from '../dialog-rules.vue'

describe('DialogRules', () => {
  it('renders without errors', () => {
    const wrapper = mount(DialogRules, {
      props: { moduleName: 'request' },
    })
    expect(wrapper.exists()).toBe(true)
  })

  it('exposes handleShow, handleHide, checkIsDialogRulesQualifide', () => {
    const wrapper = mount(DialogRules, {
      props: { moduleName: 'request' },
    })
    const exposed = wrapper.vm.$.exposed
    expect(typeof exposed.handleShow).toBe('function')
    expect(typeof exposed.handleHide).toBe('function')
    expect(typeof exposed.checkIsDialogRulesQualifide).toBe('function')
    expect(typeof exposed.handleCheckUpdatedFieldAvailableInDialogField).toBe('function')
    expect(typeof exposed.isQualifiedFieldAvailable).toBe('function')
  })

  it('handleShow sets showModal to true', async () => {
    const wrapper = mount(DialogRules, {
      props: { moduleName: 'request' },
    })
    const state = wrapper.vm.$.setupState
    state.handleShow()
    await wrapper.vm.$nextTick()
    expect(state.showModal).toBe(true)
  })

  it('handleHide sets showModal to false', async () => {
    const wrapper = mount(DialogRules, {
      props: { moduleName: 'request' },
    })
    const state = wrapper.vm.$.setupState
    state.handleShow()
    state.handleHide()
    await wrapper.vm.$nextTick()
    expect(state.showModal).toBe(false)
    expect(state.processing).toBe(false)
  })

  it('handleConfirmAction emits confirm and sets processing', async () => {
    const wrapper = mount(DialogRules, {
      props: { moduleName: 'request' },
    })
    const state = wrapper.vm.$.setupState
    state.handleConfirmAction()
    await wrapper.vm.$nextTick()
    expect(state.processing).toBe(true)
    expect(wrapper.emitted('confirm')).toBeTruthy()
  })

  it('handleCheckUpdatedFieldAvailableInDialogField detects changed field', () => {
    const wrapper = mount(DialogRules, {
      props: { moduleName: 'request' },
    })
    const state = wrapper.vm.$.setupState
    const result = state.handleCheckUpdatedFieldAvailableInDialogField(
      ['statusId'],
      { statusId: 3 },
      { statusId: 1 }
    )
    expect(result).toBe(true)
  })

  it('handleCheckUpdatedFieldAvailableInDialogField returns false when unchanged', () => {
    const wrapper = mount(DialogRules, {
      props: { moduleName: 'request' },
    })
    const state = wrapper.vm.$.setupState
    const result = state.handleCheckUpdatedFieldAvailableInDialogField(
      ['statusId'],
      { statusId: 1 },
      { statusId: 1 }
    )
    expect(result).toBe(false)
  })

  it('checkIsDialogRulesQualifide returns true when field change matches qualified value', () => {
    const wrapper = mount(DialogRules, {
      props: { moduleName: 'request' },
    })
    const state = wrapper.vm.$.setupState
    // statusId: 3 is in qualifiedDialogFields.statusId [3, 4]
    const result = state.checkIsDialogRulesQualifide({ statusId: 3 })
    expect(result).toBe(true)
  })

  it('checkIsDialogRulesQualifide returns false when not qualified', () => {
    const wrapper = mount(DialogRules, {
      props: { moduleName: 'request' },
    })
    const state = wrapper.vm.$.setupState
    // statusId: 99 is NOT in qualifiedDialogFields.statusId [3, 4]
    const result = state.checkIsDialogRulesQualifide({ statusId: 99 })
    expect(result).toBe(false)
  })

  it('checkIsDialogRulesQualifide returns false when the value did not change', () => {
    const wrapper = mount(DialogRules, {
      props: { moduleName: 'request' },
    })
    const state = wrapper.vm.$.setupState
    // Field is in the payload but its value matches the resource -> nothing changed
    const result = state.checkIsDialogRulesQualifide({ statusId: 3 }, undefined, undefined, {
      statusId: 3,
    })
    expect(result).toBe(false)
  })

  it('checkIsDialogRulesQualifide returns true when the value changed against the resource', () => {
    const wrapper = mount(DialogRules, {
      props: { moduleName: 'request' },
    })
    const state = wrapper.vm.$.setupState
    const result = state.checkIsDialogRulesQualifide({ statusId: 3 }, undefined, undefined, {
      statusId: 4,
    })
    expect(result).toBe(true)
  })

  it('checkIsDialogRulesQualifide compares array values deeply', () => {
    const wrapper = mount(DialogRules, {
      props: { moduleName: 'request' },
    })
    const state = wrapper.vm.$.setupState
    expect(
      state.checkIsDialogRulesQualifide({ tags: ['a', 'b'] }, ['tags'], {}, { tags: ['a', 'b'] })
    ).toBe(false)
    expect(
      state.checkIsDialogRulesQualifide({ tags: ['a', 'b'] }, ['tags'], {}, { tags: ['a'] })
    ).toBe(true)
  })

  it('handleCheckUpdatedFieldAvailableInDialogField compares array values deeply', () => {
    const wrapper = mount(DialogRules, {
      props: { moduleName: 'request' },
    })
    const state = wrapper.vm.$.setupState
    expect(
      state.handleCheckUpdatedFieldAvailableInDialogField(
        ['tags'],
        { tags: ['a', 'b'] },
        { tags: ['a', 'b'] }
      )
    ).toBe(false)
  })

  it('isQualifiedFieldAvailable returns true when qualified fields intersect', () => {
    const wrapper = mount(DialogRules, {
      props: { moduleName: 'request' },
    })
    const state = wrapper.vm.$.setupState
    const fields = [
      { key: 3, archived: false },
      { key: 4, archived: false },
    ]
    expect(state.isQualifiedFieldAvailable(fields, [3, 5])).toBe(true)
  })

  it('isQualifiedFieldAvailable returns false when no intersection', () => {
    const wrapper = mount(DialogRules, {
      props: { moduleName: 'request' },
    })
    const state = wrapper.vm.$.setupState
    const fields = [{ key: 3, archived: false }]
    expect(state.isQualifiedFieldAvailable(fields, [99, 100])).toBe(false)
  })

  it('moduleStatus returns empty array for unknown module', () => {
    const wrapper = mount(DialogRules, {
      props: { moduleName: 'unknown' },
    })
    const state = wrapper.vm.$.setupState
    expect(state.moduleStatus).toEqual([])
  })

  it('showIfQualified opens the modal and returns true when the change qualifies', () => {
    const wrapper = mount(DialogRules, { props: { moduleName: 'request' } })
    const state = wrapper.vm.$.setupState
    expect(state.showIfQualified({ statusId: 3 })).toBe(true)
    expect(state.showModal).toBe(true)
  })

  it('showIfQualified leaves the modal closed and returns false otherwise', () => {
    const wrapper = mount(DialogRules, { props: { moduleName: 'request' } })
    const state = wrapper.vm.$.setupState
    expect(state.showIfQualified({ statusId: 99 })).toBe(false)
    expect(state.showModal).toBe(false)
  })
})
