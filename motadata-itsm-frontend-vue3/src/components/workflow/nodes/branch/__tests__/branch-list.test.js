import { describe, it, expect, vi, beforeEach } from 'vitest'

vi.mock('@utils/get-module-translator', () => ({
  getRootTranslator: vi.fn(() => (k) => k),
  getRootPluaralTranslator: vi.fn(() => (k) => k),
  getModuleTranslator: vi.fn(() => (k) => k),
  getModulePluaralTranslator: vi.fn(() => (k) => k),
}))
vi.mock('@/composables/useI18n', () => ({
  useI18n: () => ({ t: (k) => k, tc: (k) => k, __t: (k) => k, __tc: (k) => k }),
}))
vi.mock('../../helpers/scroll-to-item', () => ({
  scrollToWorkflowItem: vi.fn(),
  clampWorkflowScroll: vi.fn(),
}))

import { shallowMountWithPlugins } from '@/tests/helpers/mount-helper'
import { clampWorkflowScroll, scrollToWorkflowItem } from '../../helpers/scroll-to-item'
import BranchList from '../branch-list.vue'

const provide = {
  canvasContext: { selectedNode: {} },
  workflowContext: { workflow: { moduleName: 'request' }, subModuleName: '' },
}

describe('branch-list.vue', () => {
  beforeEach(() => vi.clearAllMocks())

  describe('mount + props', () => {
    it('mounts with empty array modelValue (defensive — many list parents pass [])', () => {
      const w = shallowMountWithPlugins(BranchList, {
        props: { modelValue: [] },
        global: { provide },
      })
      expect(w.exists()).toBe(true)
    })

    it('mounts with populated branches array', () => {
      const w = shallowMountWithPlugins(BranchList, {
        props: { modelValue: [{ name: 'B1' }, { name: 'B2' }] },
        global: { provide },
      })
      expect(w.exists()).toBe(true)
    })

    it('accepts supportedQualificationData', () => {
      const w = shallowMountWithPlugins(BranchList, {
        props: { modelValue: [], supportedQualificationData: [{ id: 1 }] },
        global: { provide },
      })
      expect(w.exists()).toBe(true)
    })

    it('accepts availableAssetType', () => {
      const w = shallowMountWithPlugins(BranchList, {
        props: { modelValue: [], availableAssetType: 'asset_hardware' },
        global: { provide },
      })
      expect(w.exists()).toBe(true)
    })
  })

  describe('emits', () => {
    it('exposes update:modelValue', () => {
      const w = shallowMountWithPlugins(BranchList, {
        props: { modelValue: [] },
        global: { provide },
      })
      w.vm.$emit('update:modelValue', [{ name: 'New' }])
      expect(w.emitted('update:modelValue')[0]).toEqual([[{ name: 'New' }]])
    })

    it('emits the full updated array on mutation (replace semantics)', () => {
      const w = shallowMountWithPlugins(BranchList, {
        props: { modelValue: [{ name: 'A' }] },
        global: { provide },
      })
      w.vm.$emit('update:modelValue', [{ name: 'A' }, { name: 'B' }])
      expect(w.emitted('update:modelValue')[0][0]).toHaveLength(2)
    })
  })

  describe('handleDuplicateBranch', () => {
    const setup = (w) => w.vm.$.setupState

    it('inserts a deep-cloned copy right after the original with a fresh branchId', () => {
      const branches = [
        { branchId: 'b1', description: 'Branch 1', condition: { groups: [{ x: 1 }] } },
        { branchId: 'b2', description: 'Branch 2', condition: { groups: [] } },
      ]
      const w = shallowMountWithPlugins(BranchList, {
        props: { modelValue: branches },
        global: { provide },
      })
      setup(w).handleDuplicateBranch('b1')

      const next = w.emitted('update:modelValue').at(-1)[0]
      // Copy sits right after the original: [b1, copy, b2]
      expect(next.map((b) => b.branchId)).toEqual(['b1', next[1].branchId, 'b2'])
      const copy = next[1]
      expect(copy.branchId).toBeTruthy()
      expect(copy.branchId).not.toBe('b1') // fresh id, not shared
      // Deep clone — mutating the copy's condition must NOT affect the original.
      copy.condition.groups.push({ y: 2 })
      expect(branches[0].condition.groups).toHaveLength(1)
    })

    it('does nothing for an unknown branchId', () => {
      const w = shallowMountWithPlugins(BranchList, {
        props: { modelValue: [{ branchId: 'b1' }] },
        global: { provide },
      })
      setup(w).handleDuplicateBranch('nope')
      expect(w.emitted('update:modelValue')).toBeFalsy()
      expect(scrollToWorkflowItem).not.toHaveBeenCalled()
    })

    it('clamps the scroll on remove so it is not stranded past the content', () => {
      const w = shallowMountWithPlugins(BranchList, {
        props: { modelValue: [{ branchId: 'b1' }, { branchId: 'b2' }] },
        global: { provide },
      })
      setup(w).handleRemoveBranch('b2')
      expect(clampWorkflowScroll).toHaveBeenCalledWith(expect.anything())
    })

    it('scrolls the copy into view — it lands below the fold otherwise', () => {
      const w = shallowMountWithPlugins(BranchList, {
        props: { modelValue: [{ branchId: 'b1', description: 'Branch 1' }] },
        global: { provide },
      })
      setup(w).handleDuplicateBranch('b1')

      const copyId = w.emitted('update:modelValue').at(-1)[0][1].branchId
      expect(scrollToWorkflowItem).toHaveBeenCalledWith(expect.anything(), copyId)
    })
  })

  // Collapse defaults exist for performance: each expanded branch body mounts ~320 DOM
  // nodes, so a node with dozens of branches must not open them all at once.
  describe('isComplete', () => {
    const setup = (w) => w.vm.$.setupState
    const mountList = () =>
      shallowMountWithPlugins(BranchList, { props: { modelValue: [] }, global: { provide } })

    it('rejects a branch with no description', () => {
      expect(setup(mountList()).isComplete({ description: '' })).toBe(false)
    })

    it('rejects an expression branch with no expression', () => {
      const b = { description: 'B', conditionType: 'expression', expression: '' }
      expect(setup(mountList()).isComplete(b)).toBe(false)
    })

    it('accepts an expression branch that has an expression', () => {
      const b = { description: 'B', conditionType: 'expression', expression: 'a > 1' }
      expect(setup(mountList()).isComplete(b)).toBe(true)
    })

    it('rejects a qualification branch with no condition groups', () => {
      const b = { description: 'B', conditionType: 'qualification', condition: { groups: [] } }
      expect(setup(mountList()).isComplete(b)).toBe(false)
    })

    it('accepts a qualification branch that has condition groups', () => {
      const b = { description: 'B', conditionType: 'qualification', condition: { groups: [{}] } }
      expect(setup(mountList()).isComplete(b)).toBe(true)
    })

    it('rejects a branch whose condition is missing entirely', () => {
      expect(setup(mountList()).isComplete({ description: 'B' })).toBe(false)
    })
  })

  describe('isCollapsed defaults', () => {
    const complete = (id) => ({
      branchId: id,
      description: id,
      conditionType: 'qualification',
      condition: { groups: [{}] },
    })
    const mountWith = (branches) =>
      shallowMountWithPlugins(BranchList, {
        props: { modelValue: branches },
        global: { provide },
      })

    it('leaves the first branch open', () => {
      const w = mountWith([complete('b1'), complete('b2')])
      expect(w.vm.$.setupState.isCollapsed(complete('b1'))).toBe(false)
    })

    it('collapses every complete branch after the first', () => {
      const w = mountWith([complete('b1'), complete('b2'), complete('b3')])
      const s = w.vm.$.setupState
      expect(s.isCollapsed(complete('b2'))).toBe(true)
      expect(s.isCollapsed(complete('b3'))).toBe(true)
    })

    // Without this, v-if would leave an invalid branch's rules unregistered and Save
    // would silently accept it.
    it('keeps an incomplete branch expanded so its validation errors still surface', () => {
      const broken = { branchId: 'b2', description: '', condition: { groups: [] } }
      const w = mountWith([complete('b1'), broken])
      expect(w.vm.$.setupState.isCollapsed(broken)).toBe(false)
    })

    it('lets an explicit toggle override the default in both directions', () => {
      const w = mountWith([complete('b1'), complete('b2')])
      const s = w.vm.$.setupState
      s.toggleCollapse('b1') // first branch defaults open → collapse it
      expect(s.isCollapsed(complete('b1'))).toBe(true)
      s.toggleCollapse('b2') // later branch defaults collapsed → open it
      expect(s.isCollapsed(complete('b2'))).toBe(false)
    })

    // The drawer can swap modelValue in after mount (reloadForNode on a node switch).
    // Seeding only at setup would collapse nothing and bring the freeze back.
    it('seeds when modelValue arrives after mount', async () => {
      const w = mountWith([])
      await w.setProps({ modelValue: [complete('b1'), complete('b2'), complete('b3')] })
      const s = w.vm.$.setupState
      expect(s.isCollapsed(complete('b1'))).toBe(false)
      expect(s.isCollapsed(complete('b2'))).toBe(true)
      expect(s.isCollapsed(complete('b3'))).toBe(true)
    })

    it('seeds only once — a later modelValue change keeps what the user opened', async () => {
      const w = mountWith([complete('b1'), complete('b2')])
      const s = w.vm.$.setupState
      expect(s.isCollapsed(complete('b2'))).toBe(true)
      s.toggleCollapse('b2') // user opens it

      await w.setProps({ modelValue: [complete('b1'), complete('b2'), complete('b3')] })
      expect(s.isCollapsed(complete('b2'))).toBe(false) // still open
      expect(s.isCollapsed(complete('b3'))).toBe(false) // arrived later → not seeded
    })

    it('drops a removed branch from the collapse set', () => {
      const w = mountWith([complete('b1'), complete('b2')])
      const s = w.vm.$.setupState
      expect(s.isCollapsed(complete('b2'))).toBe(true)
      s.handleRemoveBranch('b2')
      expect(s.isCollapsed(complete('b2'))).toBe(false)
    })
  })

  describe('toggleCollapse', () => {
    const complete = (id) => ({
      branchId: id,
      description: id,
      conditionType: 'qualification',
      condition: { groups: [{}] },
    })

    it('round-trips a branch back to its default state', () => {
      const branches = [complete('b1'), complete('b2')]
      const w = shallowMountWithPlugins(BranchList, {
        props: { modelValue: branches },
        global: { provide },
      })
      const s = w.vm.$.setupState
      expect(s.isCollapsed(branches[1])).toBe(true)
      s.toggleCollapse('b2')
      expect(s.isCollapsed(branches[1])).toBe(false)
      s.toggleCollapse('b2')
      expect(s.isCollapsed(branches[1])).toBe(true)
    })

    it('opens a newly added branch even though it is not the first', () => {
      const w = shallowMountWithPlugins(BranchList, {
        props: { modelValue: [complete('b1')] },
        global: { provide },
      })
      const s = w.vm.$.setupState
      s.addNewBranch()
      const added = w.emitted('update:modelValue').at(-1)[0][1]
      expect(s.isCollapsed(added)).toBe(false)
    })

    it('opens a duplicated branch even though it is not the first', () => {
      const w = shallowMountWithPlugins(BranchList, {
        props: { modelValue: [complete('b1')] },
        global: { provide },
      })
      const s = w.vm.$.setupState
      s.handleDuplicateBranch('b1')
      const copy = w.emitted('update:modelValue').at(-1)[0][1]
      expect(s.isCollapsed(copy)).toBe(false)
    })
  })
})
