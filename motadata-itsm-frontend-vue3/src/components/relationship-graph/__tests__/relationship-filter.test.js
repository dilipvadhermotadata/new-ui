import { describe, it, expect, vi, beforeEach } from 'vitest'
import { mount } from '@vue/test-utils'
import { nextTick } from 'vue'

vi.mock('@/composables/useI18n', () => ({
  useI18n: () => ({ t: (k) => k, tc: (k) => k }),
}))

import RelationshipFilter from '../relationship-filter.vue'

const NODE_TYPES = [
  { id: 'asset_hardware', labelKey: 'hardware' },
  { id: 'asset_software', labelKey: 'software' },
]
const RELATION_TYPES = ['Depends On', 'Runs']
const EMPTY = { models: [], relations: [], activeIssues: false }

// The global MPopover stub renders neither #trigger nor #content, which would
// hide the entire panel. MCheckbox declares `checked` so props() is readable.
const STUBS = {
  MPopover: {
    name: 'MPopover',
    template: '<div><slot name="trigger" /><slot name="content" /></div>',
  },
  MButton: { name: 'MButton', template: '<button><slot /></button>' },
  MIcon: { name: 'MIcon', template: '<i />' },
  MCheckbox: { name: 'MCheckbox', props: ['checked'], template: '<input type="checkbox" />' },
  FlotoNoData: { name: 'FlotoNoData', template: '<div class="stub-FlotoNoData" />' },
}

const mountFilter = (props = {}) =>
  mount(RelationshipFilter, {
    props: {
      modelValue: EMPTY,
      nodeTypes: NODE_TYPES,
      relationTypes: RELATION_TYPES,
      ...props,
    },
    global: { stubs: STUBS },
  })

// The draft only syncs from modelValue when the popover opens.
const openFilter = async (props = {}) => {
  const w = mountFilter(props)
  w.vm.$.setupState.open = true
  await nextTick()
  return w
}

describe('RelationshipFilter', () => {
  beforeEach(() => vi.clearAllMocks())

  it('renders without errors', () => {
    expect(mountFilter().exists()).toBe(true)
  })

  it('has the expected component name', () => {
    expect(RelationshipFilter.name).toBe('RelationshipFilter')
  })

  describe('trigger label', () => {
    it('reads "all" when nothing is applied', () => {
      expect(mountFilter().find('.relationship-filter__trigger').text()).toContain('all')
    })

    it('shows the single applied filter on its own', () => {
      const w = mountFilter({ modelValue: { ...EMPTY, models: ['asset_hardware'] } })
      expect(w.vm.$.setupState.triggerLabel).toBe('hardware')
    })

    it('shows the first filter plus a count of the rest', () => {
      const w = mountFilter({
        modelValue: { models: ['asset_hardware', 'asset_software'], relations: ['Runs'] },
      })
      expect(w.vm.$.setupState.triggerLabel).toBe('hardware +2')
    })

    it('counts active issues as an applied filter', () => {
      const w = mountFilter({ modelValue: { ...EMPTY, activeIssues: true } })
      expect(w.vm.$.setupState.triggerLabel).toBe('active_issues')
    })

    it('falls back to the raw id when a model has no matching node type', () => {
      const w = mountFilter({ modelValue: { ...EMPTY, models: ['unknown_model'] } })
      expect(w.vm.$.setupState.triggerLabel).toBe('unknown_model')
    })

    it('ignores draft edits that were never applied', async () => {
      const w = await openFilter()
      w.vm.$.setupState.toggleModel('asset_hardware')
      await nextTick()
      expect(w.vm.$.setupState.triggerLabel).toBe('all')
    })
  })

  describe('draft isolation', () => {
    it('copies modelValue into the draft when the popover opens', async () => {
      const w = await openFilter({
        modelValue: { models: ['asset_hardware'], relations: ['Runs'], activeIssues: true },
      })
      const s = w.vm.$.setupState
      expect(s.draftModels).toEqual(['asset_hardware'])
      expect(s.draftRelations).toEqual(['Runs'])
      expect(s.draftIssues).toBe(true)
    })

    it('does not emit while the draft is being edited', async () => {
      const w = await openFilter()
      w.vm.$.setupState.toggleModel('asset_hardware')
      w.vm.$.setupState.toggleRelation('Runs')
      await nextTick()
      expect(w.emitted('update:modelValue')).toBeFalsy()
    })

    it('discards an abandoned draft on the next open', async () => {
      const w = await openFilter()
      const s = w.vm.$.setupState
      s.toggleModel('asset_hardware')
      s.open = false
      await nextTick()
      s.open = true
      await nextTick()
      expect(s.draftModels).toEqual([])
    })

    it('does not alias the arrays it was given', async () => {
      const modelValue = { models: ['asset_hardware'], relations: [], activeIssues: false }
      const w = await openFilter({ modelValue })
      w.vm.$.setupState.toggleModel('asset_software')
      expect(modelValue.models).toEqual(['asset_hardware'])
    })
  })

  describe('toggling', () => {
    it('adds a model that was not selected', async () => {
      const w = await openFilter()
      w.vm.$.setupState.toggleModel('asset_hardware')
      expect(w.vm.$.setupState.draftModels).toEqual(['asset_hardware'])
    })

    it('removes a model that was already selected', async () => {
      const w = await openFilter({ modelValue: { ...EMPTY, models: ['asset_hardware'] } })
      w.vm.$.setupState.toggleModel('asset_hardware')
      expect(w.vm.$.setupState.draftModels).toEqual([])
    })

    it('toggles relations independently of models', async () => {
      const w = await openFilter()
      const s = w.vm.$.setupState
      s.toggleRelation('Runs')
      expect(s.draftRelations).toEqual(['Runs'])
      expect(s.draftModels).toEqual([])
    })

    it('checks the box for a selected model', async () => {
      const w = await openFilter({ modelValue: { ...EMPTY, models: ['asset_hardware'] } })
      const boxes = w.findAllComponents({ name: 'MCheckbox' })
      // [0] is the "all" row, [1] the first node type.
      expect(boxes[1].props('checked')).toBe(true)
    })

    it('checks the "all" row only while the tab has no selection', async () => {
      const w = await openFilter()
      expect(w.findAllComponents({ name: 'MCheckbox' })[0].props('checked')).toBe(true)
      w.vm.$.setupState.toggleModel('asset_hardware')
      await nextTick()
      expect(w.findAllComponents({ name: 'MCheckbox' })[0].props('checked')).toBe(false)
    })
  })

  describe('tabs', () => {
    it('opens on the node tab', async () => {
      expect((await openFilter()).vm.$.setupState.activeTab).toBe('node')
    })

    it('lists the relation types on the connection tab', async () => {
      const w = await openFilter()
      w.vm.$.setupState.activeTab = 'connection'
      await nextTick()
      expect(w.text()).toContain('Depends On')
    })

    it('shows the empty state when there are no relation types', async () => {
      const w = await openFilter({ relationTypes: [] })
      w.vm.$.setupState.activeTab = 'connection'
      await nextTick()
      expect(w.find('.stub-FlotoNoData').exists()).toBe(true)
    })

    it('reports selection per tab, not across both', async () => {
      const w = await openFilter()
      const s = w.vm.$.setupState
      s.toggleRelation('Runs')
      await nextTick()
      expect(s.tabHasSelection).toBe(false) // node tab is still empty
      s.activeTab = 'connection'
      await nextTick()
      expect(s.tabHasSelection).toBe(true)
    })

    it('counts active issues as a node-tab selection', async () => {
      const w = await openFilter({ modelValue: { ...EMPTY, activeIssues: true } })
      expect(w.vm.$.setupState.tabHasSelection).toBe(true)
    })
  })

  describe('clearing', () => {
    it('clears only the node tab, leaving relations alone', async () => {
      const w = await openFilter({
        modelValue: { models: ['asset_hardware'], relations: ['Runs'], activeIssues: true },
      })
      const s = w.vm.$.setupState
      s.clearActiveTab()
      expect(s.draftModels).toEqual([])
      expect(s.draftIssues).toBe(false)
      expect(s.draftRelations).toEqual(['Runs'])
    })

    it('clears only the connection tab, leaving models alone', async () => {
      const w = await openFilter({
        modelValue: { models: ['asset_hardware'], relations: ['Runs'], activeIssues: false },
      })
      const s = w.vm.$.setupState
      s.activeTab = 'connection'
      await nextTick()
      s.clearActiveTab()
      expect(s.draftRelations).toEqual([])
      expect(s.draftModels).toEqual(['asset_hardware'])
    })

    it('clearAll empties both tabs at once', async () => {
      const w = await openFilter({
        modelValue: { models: ['asset_hardware'], relations: ['Runs'], activeIssues: true },
      })
      const s = w.vm.$.setupState
      s.clearAll()
      expect(s.draftModels).toEqual([])
      expect(s.draftRelations).toEqual([])
      expect(s.draftIssues).toBe(false)
    })

    it('clearAll alone does not emit — Done still has to be pressed', async () => {
      const w = await openFilter({ modelValue: { ...EMPTY, models: ['asset_hardware'] } })
      w.vm.$.setupState.clearAll()
      await nextTick()
      expect(w.emitted('update:modelValue')).toBeFalsy()
    })
  })

  describe('chips', () => {
    it('renders one chip per selected model, relation and the issues flag', async () => {
      const w = await openFilter({
        modelValue: { models: ['asset_hardware'], relations: ['Runs'], activeIssues: true },
      })
      expect(w.findAll('.relationship-filter__chip')).toHaveLength(3)
    })

    it('renders no chip row when nothing is selected', async () => {
      expect((await openFilter()).findAll('.relationship-filter__chip')).toHaveLength(0)
    })

    it('labels a model chip through its node type', async () => {
      const w = await openFilter({ modelValue: { ...EMPTY, models: ['asset_hardware'] } })
      expect(w.vm.$.setupState.chips[0].label).toBe('hardware')
    })

    it.each([
      ['model', { kind: 'model', id: 'asset_hardware' }, 'draftModels', []],
      ['relation', { kind: 'relation', id: 'Runs' }, 'draftRelations', []],
    ])('removing a %s chip drops it from the draft', async (_l, chip, key, expected) => {
      const w = await openFilter({
        modelValue: { models: ['asset_hardware'], relations: ['Runs'], activeIssues: true },
      })
      w.vm.$.setupState.removeChip(chip)
      expect(w.vm.$.setupState[key]).toEqual(expected)
    })

    it('removing the issues chip clears the flag', async () => {
      const w = await openFilter({ modelValue: { ...EMPTY, activeIssues: true } })
      w.vm.$.setupState.removeChip({ kind: 'issues', id: 'issues' })
      expect(w.vm.$.setupState.draftIssues).toBe(false)
    })
  })

  describe('apply', () => {
    it('emits the draft as the new value', async () => {
      const w = await openFilter()
      const s = w.vm.$.setupState
      s.toggleModel('asset_hardware')
      s.toggleRelation('Runs')
      s.draftIssues = true
      await nextTick()
      s.apply()
      expect(w.emitted('update:modelValue')[0]).toEqual([
        { models: ['asset_hardware'], relations: ['Runs'], activeIssues: true },
      ])
    })

    it('closes the popover', async () => {
      const w = await openFilter()
      w.vm.$.setupState.apply()
      expect(w.vm.$.setupState.open).toBe(false)
    })

    it('emits copies, so later draft edits cannot mutate what the host received', async () => {
      const w = await openFilter()
      const s = w.vm.$.setupState
      s.toggleModel('asset_hardware')
      await nextTick()
      s.apply()
      const emitted = w.emitted('update:modelValue')[0][0]
      s.toggleModel('asset_software')
      expect(emitted.models).toEqual(['asset_hardware'])
    })

    it('emits an empty selection after clearAll', async () => {
      const w = await openFilter({ modelValue: { ...EMPTY, models: ['asset_hardware'] } })
      const s = w.vm.$.setupState
      s.clearAll()
      s.apply()
      expect(w.emitted('update:modelValue')[0]).toEqual([
        { models: [], relations: [], activeIssues: false },
      ])
    })
  })
})
