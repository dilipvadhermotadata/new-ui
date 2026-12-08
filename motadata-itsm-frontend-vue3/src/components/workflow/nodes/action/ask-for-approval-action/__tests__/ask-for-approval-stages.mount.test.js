import { describe, it, expect, vi, beforeEach } from 'vitest'
import { nextTick } from 'vue'

vi.mock('@utils/get-module-translator', () => ({
  getRootTranslator: vi.fn(() => (k) => k),
  getRootPluaralTranslator: vi.fn(() => (k) => k),
  getModuleTranslator: vi.fn(() => (k) => k),
  getModulePluaralTranslator: vi.fn(() => (k) => k),
}))
vi.mock('@/composables/useI18n', () => ({
  useI18n: () => ({ t: (k) => k, tc: (k) => k, __t: (k) => k, __tc: (k) => k }),
}))
vi.mock('@utils/id', () => {
  let c = 0
  return { generateId: vi.fn(() => `guid-${++c}`) }
})
vi.mock('../ask-for-approval-action-node.vue', () => ({
  getDefaultStage: () => ({
    guid: 'new-stage',
    subject: '',
    approvalType: 'unanimous',
    requesterGroups: [],
    technicianGroups: [],
    users: [],
    description: '',
  }),
  default: { name: 'AskForApprovalActionNode', template: '<div />' },
}))
vi.mock('../ask-for-approval-stage.vue', () => ({
  default: { name: 'AskForApprovalStage', template: '<div />' },
}))

import { shallowMountWithPlugins } from '@/tests/helpers/mount-helper'
import AskForApprovalStages from '../ask-for-approval-stages.vue'

const makeStage = (overrides = {}) => ({
  guid: 'g1',
  subject: 'Stage 1',
  approvalType: 'unanimous',
  requesterGroups: [],
  technicianGroups: [],
  users: [],
  description: '',
  ...overrides,
})

const mount = (modelValue) =>
  shallowMountWithPlugins(AskForApprovalStages, { props: { modelValue } })

describe('ask-for-approval-stages.vue mount coverage', () => {
  beforeEach(() => vi.clearAllMocks())

  // --- stages computed ---
  it('stages getter returns modelValue.stages', () => {
    const stages = [makeStage()]
    const w = mount({ subject: 'S', stages })
    expect(w.vm.$.setupState.stages).toHaveLength(1)
  })

  it('stages getter returns [] when modelValue has no stages', () => {
    const w = mount({ subject: 'S' })
    expect(w.vm.$.setupState.stages).toEqual([])
  })

  // --- updateStage ---
  it('updateStage emits update:modelValue with new stage at index', () => {
    const w = mount({ subject: 'S', stages: [makeStage()] })
    const state = w.vm.$.setupState
    state.updateStage(0, makeStage({ guid: 'g-new', subject: 'Changed' }))
    const emitted = w.emitted('update:modelValue')
    expect(emitted).toBeTruthy()
    expect(emitted.at(-1)[0].stages[0].guid).toBe('g-new')
  })

  // --- canAddStage ---
  it('canAddStage is true with 0 stages', () => {
    const w = mount({ subject: 'S', stages: [] })
    expect(w.vm.$.setupState.canAddStage).toBe(true)
  })

  it('canAddStage is true with 5 stages', () => {
    const stages = Array.from({ length: 5 }, (_, i) => makeStage({ guid: `g${i}` }))
    const w = mount({ subject: 'S', stages })
    expect(w.vm.$.setupState.canAddStage).toBe(true)
  })

  it('canAddStage is false with 10 stages', () => {
    const stages = Array.from({ length: 10 }, (_, i) => makeStage({ guid: `g${i}` }))
    const w = mount({ subject: 'S', stages })
    expect(w.vm.$.setupState.canAddStage).toBe(false)
  })

  // --- handleAddStage ---
  it('handleAddStage appends a default stage', () => {
    const w = mount({ subject: 'S', stages: [makeStage()] })
    w.vm.$.setupState.handleAddStage()
    const newStages = w.emitted('update:modelValue').at(-1)[0].stages
    expect(newStages).toHaveLength(2)
  })

  it('handleAddStage on empty stages results in 1 stage', () => {
    const w = mount({ subject: 'S', stages: [] })
    w.vm.$.setupState.handleAddStage()
    const newStages = w.emitted('update:modelValue').at(-1)[0].stages
    expect(newStages).toHaveLength(1)
  })

  // --- handleRemoveStage ---
  it('handleRemoveStage at index 0 removes the first stage', () => {
    const stages = [makeStage({ guid: 'g1' }), makeStage({ guid: 'g2' })]
    const w = mount({ subject: 'S', stages })
    w.vm.$.setupState.handleRemoveStage(0)
    const newStages = w.emitted('update:modelValue').at(-1)[0].stages
    expect(newStages).toHaveLength(1)
    expect(newStages[0].guid).toBe('g2')
  })

  it('handleRemoveStage at index 1 removes second stage', () => {
    const stages = [makeStage({ guid: 'g1' }), makeStage({ guid: 'g2' }), makeStage({ guid: 'g3' })]
    const w = mount({ subject: 'S', stages })
    w.vm.$.setupState.handleRemoveStage(1)
    const newStages = w.emitted('update:modelValue').at(-1)[0].stages
    expect(newStages).toHaveLength(2)
    expect(newStages.find((s) => s.guid === 'g2')).toBeUndefined()
  })

  it('handleRemoveStage at last index removes last stage', () => {
    const stages = [makeStage({ guid: 'a' }), makeStage({ guid: 'b' })]
    const w = mount({ subject: 'S', stages })
    w.vm.$.setupState.handleRemoveStage(1)
    const newStages = w.emitted('update:modelValue').at(-1)[0].stages
    expect(newStages).toHaveLength(1)
    expect(newStages[0].guid).toBe('a')
  })

  // --- handleDuplicateStage ---
  it('handleDuplicateStage duplicates the stage at the given index', () => {
    const stages = [makeStage({ guid: 'g1', subject: 'Dup' })]
    const w = mount({ subject: 'S', stages })
    w.vm.$.setupState.handleDuplicateStage(0)
    const newStages = w.emitted('update:modelValue').at(-1)[0].stages
    expect(newStages).toHaveLength(2)
    expect(newStages[1].subject).toBe('Dup')
  })

  // --- no stages renders without error ---
  it('mounts with empty stages without error', () => {
    const w = mount({ subject: 'S', stages: [] })
    expect(w.exists()).toBe(true)
  })

  it('mounts with multiple stages without error', () => {
    const stages = Array.from({ length: 3 }, (_, i) => makeStage({ guid: `g${i}` }))
    const w = mount({ subject: 'S', stages })
    expect(w.exists()).toBe(true)
  })

  // --- setProps updates stages reactively ---
  it('setProps with new stages updates stages computed', async () => {
    const w = mount({ subject: 'Old', stages: [makeStage({ guid: 'g1' })] })
    await w.setProps({
      modelValue: {
        subject: 'New',
        stages: [makeStage({ guid: 'g1' }), makeStage({ guid: 'g2' })],
      },
    })
    await nextTick()
    expect(w.vm.$.setupState.stages).toHaveLength(2)
  })
})
