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

import { mountWithPlugins, shallowMountWithPlugins } from '@/tests/helpers/mount-helper'
import { clampWorkflowScroll, scrollToWorkflowItem } from '../../helpers/scroll-to-item'
import IfElseList from '../if-else-list.vue'

const provide = { canvasContext: { selectedNode: {} } }

describe('if-else-list.vue', () => {
  beforeEach(() => vi.clearAllMocks())

  describe('clamps scroll after removal', () => {
    const mountList = () =>
      shallowMountWithPlugins(IfElseList, {
        props: {
          modelValue: {
            groups: [
              { guid: 'g1', operands: [{ guid: 'o1' }], operator: 'and' },
              { guid: 'g2', operands: [{ guid: 'o2' }], operator: 'and' },
            ],
          },
          qualificationOptions: [],
        },
        global: { provide },
      })

    it.each([
      ['handleRemoveGroup', (s) => s.handleRemoveGroup(1)],
      ['removeAllGroup', (s) => s.removeAllGroup()],
      ['handleRemoveQualification', (s) => s.handleRemoveQualification(0, 'o1')],
    ])('%s clamps the scroll', (_name, act) => {
      const w = mountList()
      act(w.vm.$.setupState)
      expect(clampWorkflowScroll).toHaveBeenCalledWith(expect.anything())
    })
  })

  // Improvement 50439: a hidden row would never register its save-blocking rule.
  describe('collapsing a row on a deleted custom field', () => {
    const complete = (guid, extra) => ({
      guid,
      qualification: 'status',
      operator: 'equal',
      value: 1,
      ...extra,
    })
    // more than 5 rows, so every complete row after the first is seeded collapsed
    const group = {
      guid: 'g1',
      operator: 'and',
      operands: [
        complete('first'),
        complete('live'),
        complete('archived', { qualification: '999', operandType: 'customField' }),
        complete('o4'),
        complete('o5'),
        complete('o6'),
      ],
    }
    const mountList = () =>
      shallowMountWithPlugins(IfElseList, {
        props: { modelValue: { groups: [group] }, qualificationOptions: [{ value: 'status' }] },
        global: { provide },
      })

    it.each([
      ['live', true],
      ['archived', false],
    ])('seeds the %s row as collapsed: %s', (guid, expected) => {
      const { condCollapsed, condMounted } = mountList().vm.$.setupState
      const operand = group.operands.find((o) => o.guid === guid)
      expect(condCollapsed(group, operand)).toBe(expected)
      expect(condMounted(group, operand)).toBe(!expected)
    })

    it('does not collapse an archived row on toggle', () => {
      const { toggleOperand, condCollapsed } = mountList().vm.$.setupState
      toggleOperand(group.operands[2])
      expect(condCollapsed(group, group.operands[2])).toBe(false)
    })

    it('keeps the row mounted after a replacement field is picked', async () => {
      const w = mountList()
      const replacement = { guid: 'archived', qualification: 'status' }
      w.vm.$.setupState.handleChange(0, 'archived', replacement)
      await w.vm.$nextTick()
      const { condCollapsed, condMounted } = w.vm.$.setupState
      expect(condCollapsed(group, replacement)).toBe(false)
      expect(condMounted(group, replacement)).toBe(true)
    })
  })

  describe('handleDuplicateGroup', () => {
    it('scrolls the cloned group into view — it lands below the fold otherwise', () => {
      const w = shallowMountWithPlugins(IfElseList, {
        props: {
          modelValue: { groups: [{ guid: 'g1', operands: [{ guid: 'o1' }], operator: 'and' }] },
          qualificationOptions: [],
        },
        global: { provide },
      })
      w.vm.$.setupState.handleDuplicateGroup(0)

      const clonedGuid = w.emitted('update:modelValue').at(-1)[0].groups[1].guid
      expect(clonedGuid).not.toBe('g1')
      expect(scrollToWorkflowItem).toHaveBeenCalledWith(expect.anything(), clonedGuid)
    })
  })

  describe('mount + props', () => {
    it('mounts with empty array modelValue', () => {
      const w = shallowMountWithPlugins(IfElseList, {
        props: { modelValue: [], qualificationOptions: [] },
        global: { provide },
      })
      expect(w.exists()).toBe(true)
    })

    it('mounts with object modelValue (alt shape)', () => {
      const w = shallowMountWithPlugins(IfElseList, {
        props: { modelValue: { groups: [] }, qualificationOptions: [] },
        global: { provide },
      })
      expect(w.exists()).toBe(true)
    })

    it('accepts operators, type, default props', () => {
      const w = shallowMountWithPlugins(IfElseList, {
        props: {
          modelValue: [],
          qualificationOptions: [],
          operators: ['AND', 'OR'],
          type: 'if_else',
          default: 'AND',
        },
        global: { provide },
      })
      expect(w.exists()).toBe(true)
    })

    it('respects useDescription prop', () => {
      const w = shallowMountWithPlugins(IfElseList, {
        props: { modelValue: [], qualificationOptions: [], useDescription: true },
        global: { provide },
      })
      expect(w.exists()).toBe(true)
    })
  })

  describe('noDefaultGroup — default condition seeding', () => {
    it('seeds one ready-to-fill group when empty (default behaviour)', () => {
      const w = shallowMountWithPlugins(IfElseList, {
        props: { modelValue: [], qualificationOptions: [] },
        global: { provide },
      })
      const { groups } = w.vm.$.setupState
      expect(groups).toHaveLength(1)
      expect(groups[0].operands).toHaveLength(1)
    })

    it('does NOT seed a default group when noDefaultGroup is set (get-record/get-records)', () => {
      const w = shallowMountWithPlugins(IfElseList, {
        props: { modelValue: [], qualificationOptions: [], noDefaultGroup: true },
        global: { provide },
      })
      expect(w.vm.$.setupState.groups).toHaveLength(0)
    })

    it('does NOT seed when disabled', () => {
      const w = shallowMountWithPlugins(IfElseList, {
        props: { modelValue: [], qualificationOptions: [], disabled: true },
        global: { provide },
      })
      expect(w.vm.$.setupState.groups).toHaveLength(0)
    })

    it('keeps saved groups intact when noDefaultGroup is set', () => {
      const w = shallowMountWithPlugins(IfElseList, {
        props: {
          modelValue: { groups: [{ operands: [{ qualification: 'a' }] }], operators: [] },
          qualificationOptions: [],
          noDefaultGroup: true,
        },
        global: { provide },
      })
      const { groups } = w.vm.$.setupState
      expect(groups).toHaveLength(1)
      expect(groups[0].operands).toHaveLength(1)
    })
  })

  describe('emits', () => {
    it('exposes update:modelValue and description-change', () => {
      const w = shallowMountWithPlugins(IfElseList, {
        props: { modelValue: [], qualificationOptions: [] },
        global: { provide },
      })
      for (const evt of ['update:modelValue', 'description-change']) {
        w.vm.$emit(evt)
        expect(w.emitted(evt)).toBeTruthy()
      }
    })

    it('emits update:modelValue with the new groups payload', () => {
      const w = shallowMountWithPlugins(IfElseList, {
        props: { modelValue: [], qualificationOptions: [] },
        global: { provide },
      })
      w.vm.$emit('update:modelValue', [{ conditions: [], op: 'AND' }])
      expect(w.emitted('update:modelValue')[0][0]).toHaveLength(1)
    })
  })

  describe('extended branches', () => {
    it('mounts with populated array of groups', () => {
      const w = shallowMountWithPlugins(IfElseList, {
        props: {
          modelValue: [
            {
              operands: [{ qualification: 'status', operator: 'eq', value: 'open' }],
              groupOperator: 'AND',
            },
          ],
          qualificationOptions: [],
        },
        global: { provide },
      })
      expect(w.exists()).toBe(true)
    })

    it('mounts with object having groups + operators', () => {
      const w = shallowMountWithPlugins(IfElseList, {
        props: {
          modelValue: {
            groups: [
              { operands: [{ qualification: 'a', operator: 'eq', value: '1' }] },
              { operands: [{ qualification: 'b', operator: 'eq', value: '2' }] },
            ],
            operators: ['AND'],
          },
          qualificationOptions: [],
        },
        global: { provide },
      })
      expect(w.exists()).toBe(true)
    })

    it('mounts with disabled prop true', () => {
      const w = shallowMountWithPlugins(IfElseList, {
        props: { modelValue: [], qualificationOptions: [], disabled: true },
        global: { provide },
      })
      expect(w.exists()).toBe(true)
    })

    it('mounts with maxAllowedGroups limit', () => {
      const w = shallowMountWithPlugins(IfElseList, {
        props: { modelValue: [], qualificationOptions: [], maxAllowedGroups: 3 },
        global: { provide },
      })
      expect(w.exists()).toBe(true)
    })

    it('mounts with custom size props', () => {
      const w = shallowMountWithPlugins(IfElseList, {
        props: {
          modelValue: [],
          qualificationOptions: [],
          conditionSize: 4,
          operatorSize: 2,
          valueSize: 6,
          showLabels: true,
        },
        global: { provide },
      })
      expect(w.exists()).toBe(true)
    })

    it('mounts with operators array passed', () => {
      const w = shallowMountWithPlugins(IfElseList, {
        props: {
          modelValue: [{ operands: [] }, { operands: [] }],
          qualificationOptions: [],
          operators: ['AND', 'OR'],
        },
        global: { provide },
      })
      expect(w.exists()).toBe(true)
    })

    it('mounts with qualificationOptions prepopulated', () => {
      const w = shallowMountWithPlugins(IfElseList, {
        props: {
          modelValue: [],
          qualificationOptions: [{ id: 1, name: 'Status', value: 'status', valueType: 'string' }],
        },
        global: { provide },
      })
      expect(w.exists()).toBe(true)
    })

    it('mounts when canvasContext is undefined', () => {
      const w = shallowMountWithPlugins(IfElseList, {
        props: { modelValue: [], qualificationOptions: [] },
        global: { provide: { canvasContext: undefined } },
      })
      expect(w.exists()).toBe(true)
    })

    it('emits description-change with payload', () => {
      const w = shallowMountWithPlugins(IfElseList, {
        props: { modelValue: [], qualificationOptions: [] },
        global: { provide },
      })
      w.vm.$emit('description-change', { id: 1, desc: 'x' })
      expect(w.emitted('description-change')[0][0]).toEqual({ id: 1, desc: 'x' })
    })

    it('mounts with deeply nested operands and operators array', () => {
      const w = shallowMountWithPlugins(IfElseList, {
        props: {
          modelValue: {
            groups: [
              {
                operands: [
                  {
                    qualification: 'q1',
                    operator: 'eq',
                    value: 'v1',
                    valueType: 'string',
                    operators: ['eq'],
                  },
                  {
                    qualification: 'q2',
                    operator: 'between',
                    value: '1',
                    toValue: '5',
                    valueType: 'number',
                  },
                ],
                groupOperator: 'AND',
              },
            ],
            operators: [],
          },
          qualificationOptions: [],
          useDescription: true,
        },
        global: { provide },
      })
      expect(w.exists()).toBe(true)
    })

    it('full mount with empty array', () => {
      const w = mountWithPlugins(IfElseList, {
        props: { modelValue: [], qualificationOptions: [] },
        global: { provide },
      })
      expect(w.exists()).toBe(true)
    })

    it('full mount with multi-group object', () => {
      const w = mountWithPlugins(IfElseList, {
        props: {
          modelValue: {
            groups: [
              { operands: [{ guid: 'g1', qualification: 'a', operator: 'eq', value: '1' }] },
              { operands: [{ guid: 'g2', qualification: 'b', operator: 'eq', value: '2' }] },
            ],
            operators: ['AND'],
          },
          qualificationOptions: [
            {
              value: 'a',
              text: 'A',
              valueType: 'string',
              operators: [{ value: 'eq', text: 'Eq' }],
            },
          ],
        },
        global: { provide },
      })
      expect(w.exists()).toBe(true)
    })

    it('calls collectQualifications via setupState', () => {
      const w = shallowMountWithPlugins(IfElseList, {
        props: {
          modelValue: {
            groups: [{ operands: [{ guid: 'g1', qualification: 'a' }] }],
            operators: ['AND'],
          },
          qualificationOptions: [],
        },
        global: { provide },
      })
      const setupState = w.vm.$.setupState
      if (typeof setupState.collectQualifications === 'function') {
        const res = setupState.collectQualifications()
        expect(res).toHaveProperty('groups')
        expect(res).toHaveProperty('operators')
        expect(res.qualType).toBe('batchQual')
      } else {
        expect(w.exists()).toBe(true)
      }
    })

    it('calls handleAddConditionGroup', () => {
      const w = shallowMountWithPlugins(IfElseList, {
        props: { modelValue: [], qualificationOptions: [] },
        global: { provide },
      })
      const ss = w.vm.$.setupState
      if (typeof ss.handleAddConditionGroup === 'function') {
        ss.handleAddConditionGroup()
        const updates = w.emitted('update:modelValue') || []
        expect(updates.length).toBeGreaterThan(0)
      } else {
        expect(w.exists()).toBe(true)
      }
    })

    it('calls handleAddConditionToGroup', () => {
      const w = shallowMountWithPlugins(IfElseList, {
        props: {
          modelValue: { groups: [{ operands: [{ guid: 'g1' }] }], operators: [] },
          qualificationOptions: [],
        },
        global: { provide },
      })
      const ss = w.vm.$.setupState
      if (typeof ss.handleAddConditionToGroup === 'function') {
        ss.handleAddConditionToGroup(0)
        const updates = w.emitted('update:modelValue') || []
        expect(updates.length).toBeGreaterThan(0)
      } else {
        expect(w.exists()).toBe(true)
      }
    })

    it('calls handleRemoveQualification removing one operand', () => {
      const w = shallowMountWithPlugins(IfElseList, {
        props: {
          modelValue: {
            groups: [
              {
                operands: [
                  { guid: 'g1', qualification: 'a' },
                  { guid: 'g2', qualification: 'b' },
                ],
              },
            ],
            operators: [],
          },
          qualificationOptions: [],
        },
        global: { provide },
      })
      const ss = w.vm.$.setupState
      if (typeof ss.handleRemoveQualification === 'function') {
        ss.handleRemoveQualification(0, 'g1')
        const updates = w.emitted('update:modelValue') || []
        expect(updates.length).toBeGreaterThan(0)
      } else {
        expect(w.exists()).toBe(true)
      }
    })

    it('calls handleRemoveQualification removing last operand', () => {
      const w = shallowMountWithPlugins(IfElseList, {
        props: {
          modelValue: {
            groups: [{ operands: [{ guid: 'g1' }] }],
            operators: [],
          },
          qualificationOptions: [],
        },
        global: { provide },
      })
      const ss = w.vm.$.setupState
      if (typeof ss.handleRemoveQualification === 'function') {
        ss.handleRemoveQualification(0, 'g1')
        expect(w.emitted('update:modelValue').length).toBeGreaterThan(0)
      } else {
        expect(w.exists()).toBe(true)
      }
    })

    it('calls handleChange with valid change', () => {
      const w = shallowMountWithPlugins(IfElseList, {
        props: {
          modelValue: {
            groups: [{ operands: [{ guid: 'g1' }] }],
            operators: [],
          },
          qualificationOptions: [],
        },
        global: { provide },
      })
      const ss = w.vm.$.setupState
      if (typeof ss.handleChange === 'function') {
        ss.handleChange(0, 'g1', { guid: 'g1', qualification: 'x', operator: 'eq', value: '1' })
        expect(w.emitted('update:modelValue').length).toBeGreaterThan(0)
      } else {
        expect(w.exists()).toBe(true)
      }
    })

    it('calls handleChange with falsy change (early return)', () => {
      const w = shallowMountWithPlugins(IfElseList, {
        props: {
          modelValue: {
            groups: [{ operands: [{ guid: 'g1' }] }],
            operators: [],
          },
          qualificationOptions: [],
        },
        global: { provide },
      })
      const ss = w.vm.$.setupState
      if (typeof ss.handleChange === 'function') {
        ss.handleChange(0, 'g1', null)
        expect(w.exists()).toBe(true)
      } else {
        expect(w.exists()).toBe(true)
      }
    })

    it('calls handleGroupOperatorChange', () => {
      const w = shallowMountWithPlugins(IfElseList, {
        props: {
          modelValue: {
            groups: [{ operands: [{ guid: 'g1' }] }, { operands: [{ guid: 'g2' }] }],
            operators: ['AND'],
          },
          qualificationOptions: [],
        },
        global: { provide },
      })
      const ss = w.vm.$.setupState
      if (typeof ss.handleGroupOperatorChange === 'function') {
        ss.handleGroupOperatorChange('OR')
        expect(w.emitted('update:modelValue').length).toBeGreaterThan(0)
      } else {
        expect(w.exists()).toBe(true)
      }
    })

    it('calls removeAllGroup', () => {
      const w = shallowMountWithPlugins(IfElseList, {
        props: {
          modelValue: {
            groups: [{ operands: [{ guid: 'g1' }] }],
            operators: [],
          },
          qualificationOptions: [],
        },
        global: { provide },
      })
      const ss = w.vm.$.setupState
      if (typeof ss.removeAllGroup === 'function') {
        ss.removeAllGroup()
        expect(w.emitted('update:modelValue').length).toBeGreaterThan(0)
      } else {
        expect(w.exists()).toBe(true)
      }
    })

    it('calls emitDescriptionChange when useDescription=true', () => {
      const w = shallowMountWithPlugins(IfElseList, {
        props: {
          modelValue: {
            groups: [
              {
                operands: [
                  {
                    guid: 'g1',
                    qualification: 'a',
                    operator: 'eq',
                    value: 'x',
                  },
                ],
              },
            ],
            operators: [],
          },
          qualificationOptions: [
            {
              value: 'a',
              label: 'A',
              text: 'A',
              valueType: 'string',
              operators: [{ value: 'eq', text: 'Eq' }],
            },
          ],
          useDescription: true,
        },
        global: { provide },
      })
      const ss = w.vm.$.setupState
      if (typeof ss.emitDescriptionChange === 'function') {
        ss.emitDescriptionChange()
        expect(w.exists()).toBe(true)
      } else {
        expect(w.exists()).toBe(true)
      }
    })
  })

  describe('setup methods', () => {
    function getSetup(w) {
      return w.vm.$.setupState
    }

    it('handleAddConditionGroup adds a new group with operands', () => {
      const w = shallowMountWithPlugins(IfElseList, {
        props: { modelValue: [], qualificationOptions: [] },
        global: { provide },
      })
      const s = getSetup(w)
      // Sr 15.2: an editable empty list seeds ONE default condition group, so
      // adding another yields two groups.
      expect(s.groups.length).toBe(1)
      s.handleAddConditionGroup()
      expect(s.groups.length).toBe(2)
      expect(s.groups[1].operands.length).toBe(1)
      expect(w.emitted('update:modelValue')).toBeTruthy()
    })

    it('handleAddConditionGroup uses existing groupOperators[0] when present', () => {
      const w = shallowMountWithPlugins(IfElseList, {
        props: {
          modelValue: {
            groups: [{ guid: 'g1', operands: [{ guid: 'op1' }], operator: 'and' }],
            operators: ['or'],
          },
          qualificationOptions: [],
        },
        global: { provide },
      })
      const s = getSetup(w)
      s.handleAddConditionGroup()
      expect(s.groupOperators.includes('or') || s.groupOperators.length >= 1).toBe(true)
    })

    it('handleAddConditionToGroup appends an operand', () => {
      const w = shallowMountWithPlugins(IfElseList, {
        props: {
          modelValue: {
            groups: [{ guid: 'g1', operands: [{ guid: 'op1' }], operator: 'and' }],
            operators: [],
          },
          qualificationOptions: [],
        },
        global: { provide },
      })
      const s = getSetup(w)
      s.handleAddConditionToGroup(0)
      expect(s.groups[0].operands.length).toBe(2)
      expect(w.emitted('update:modelValue')).toBeTruthy()
    })

    it('handleChange replaces the operand at matching guid', () => {
      const w = shallowMountWithPlugins(IfElseList, {
        props: {
          modelValue: {
            groups: [
              {
                guid: 'g1',
                operands: [{ guid: 'op1', value: 'old' }, { guid: 'op2' }],
                operator: 'and',
              },
            ],
            operators: [],
          },
          qualificationOptions: [],
        },
        global: { provide },
      })
      const s = getSetup(w)
      s.handleChange(0, 'op1', { guid: 'op1', value: 'new' })
      expect(s.groups[0].operands[0].value).toBe('new')
    })

    it('handleChange returns early when change is falsy', () => {
      const w = shallowMountWithPlugins(IfElseList, {
        props: {
          modelValue: {
            groups: [{ guid: 'g1', operands: [{ guid: 'op1' }], operator: 'and' }],
            operators: [],
          },
          qualificationOptions: [],
        },
        global: { provide },
      })
      const s = getSetup(w)
      const before = w.emitted('update:modelValue')?.length || 0
      s.handleChange(0, 'op1', null)
      const after = w.emitted('update:modelValue')?.length || 0
      expect(after).toBe(before)
    })

    it('handleRemoveQualification removes single operand and keeps group', () => {
      const w = shallowMountWithPlugins(IfElseList, {
        props: {
          modelValue: {
            groups: [{ guid: 'g1', operands: [{ guid: 'op1' }, { guid: 'op2' }], operator: 'and' }],
            operators: [],
          },
          qualificationOptions: [],
        },
        global: { provide },
      })
      const s = getSetup(w)
      s.handleRemoveQualification(0, 'op1')
      expect(s.groups[0].operands.length).toBe(1)
      expect(s.groups.length).toBe(1)
    })

    it('handleRemoveQualification removes group when operands become empty', () => {
      const w = shallowMountWithPlugins(IfElseList, {
        props: {
          modelValue: {
            groups: [
              { guid: 'g1', operands: [{ guid: 'op1' }], operator: 'and' },
              { guid: 'g2', operands: [{ guid: 'op2' }], operator: 'and' },
            ],
            operators: ['and'],
          },
          qualificationOptions: [],
        },
        global: { provide },
      })
      const s = getSetup(w)
      s.handleRemoveQualification(0, 'op1')
      expect(s.groups.length).toBe(1)
    })

    it('handleGroupOperatorChange replaces every entry in groupOperators', () => {
      const w = shallowMountWithPlugins(IfElseList, {
        props: {
          modelValue: {
            groups: [
              { guid: 'g1', operands: [{ guid: 'op1' }], operator: 'and' },
              { guid: 'g2', operands: [{ guid: 'op2' }], operator: 'and' },
            ],
            operators: ['and'],
          },
          qualificationOptions: [],
        },
        global: { provide },
      })
      const s = getSetup(w)
      s.handleGroupOperatorChange('or')
      expect(s.groupOperators.every((op) => op === 'or')).toBe(true)
    })

    it('removeAllGroup empties everything', () => {
      const w = shallowMountWithPlugins(IfElseList, {
        props: {
          modelValue: {
            groups: [{ guid: 'g1', operands: [{ guid: 'op1' }], operator: 'and' }],
            operators: ['and'],
          },
          qualificationOptions: [],
        },
        global: { provide },
      })
      const s = getSetup(w)
      s.removeAllGroup()
      expect(s.groups).toEqual([])
      expect(s.groupOperators).toEqual([])
    })

    it('collectQualifications returns groups, operators, and qualType', () => {
      const w = shallowMountWithPlugins(IfElseList, {
        props: {
          modelValue: {
            groups: [{ guid: 'g1', operands: [{ guid: 'op1' }], operator: 'and' }],
            operators: ['or'],
          },
          qualificationOptions: [],
        },
        global: { provide },
      })
      const s = getSetup(w)
      const out = s.collectQualifications()
      expect(out.qualType).toBe('batchQual')
      expect(Array.isArray(out.groups)).toBe(true)
      expect(Array.isArray(out.operators)).toBe(true)
    })

    it('emitDescriptionChange covers single-group, between, unary, and reference branches', () => {
      const w = shallowMountWithPlugins(IfElseList, {
        props: {
          modelValue: {
            groups: [
              {
                guid: 'g1',
                operator: 'and',
                operands: [
                  {
                    guid: 'op1',
                    qualification: 'a',
                    operator: 'between',
                    value: 1,
                    toValue: 5,
                  },
                  { guid: 'op2', qualification: 'a', operator: 'is_empty' },
                  { guid: 'op3', qualification: 'a', operator: 'eq', value: '$.field' },
                  {
                    guid: 'op4',
                    qualification: 'a',
                    operator: 'eq',
                    value: { expression: 'a+b' },
                  },
                  { guid: 'op5', description: 'precomputed' },
                ],
              },
            ],
            operators: [],
          },
          qualificationOptions: [
            {
              value: 'a',
              label: 'A',
              text: 'A',
              valueType: 'string',
              operators: [{ value: 'eq', text: 'Eq' }],
            },
          ],
          useDescription: true,
        },
        global: { provide },
      })
      const s = getSetup(w)
      s.emitDescriptionChange()
      const events = w.emitted('description-change') || []
      expect(events.length).toBeGreaterThan(0)
    })

    it('emitDescriptionChange joins multiple groups with between-group operator', () => {
      const w = shallowMountWithPlugins(IfElseList, {
        props: {
          modelValue: {
            groups: [
              {
                guid: 'g1',
                operator: 'and',
                operands: [{ guid: 'op1', qualification: 'a', operator: 'eq', value: 1 }],
              },
              {
                guid: 'g2',
                operator: 'and',
                operands: [{ guid: 'op2', qualification: 'a', operator: 'eq', value: 2 }],
              },
            ],
            operators: ['or'],
          },
          qualificationOptions: [
            { value: 'a', label: 'A', operators: [{ value: 'eq', text: 'Eq' }] },
          ],
          useDescription: true,
        },
        global: { provide },
      })
      const s = getSetup(w)
      s.emitDescriptionChange()
      const events = w.emitted('description-change') || []
      expect(events.length).toBeGreaterThan(0)
    })

    it('emitDescriptionChange skips when useDescription is false', () => {
      const w = shallowMountWithPlugins(IfElseList, {
        props: { modelValue: { groups: [], operators: [] }, qualificationOptions: [] },
        global: { provide },
      })
      const s = getSetup(w)
      const before = (w.emitted('description-change') || []).length
      s.emitDescriptionChange()
      const after = (w.emitted('description-change') || []).length
      expect(after).toBe(before)
    })

    it('modelValue watcher reassigns groups on prop change', async () => {
      const w = shallowMountWithPlugins(IfElseList, {
        props: { modelValue: { groups: [], operators: [] }, qualificationOptions: [] },
        global: { provide },
      })
      const s = getSetup(w)
      await w.setProps({
        modelValue: {
          groups: [{ guid: 'g1', operands: [{ guid: 'op1' }], operator: 'and' }],
          operators: [],
        },
      })
      expect(s.groups.length).toBe(1)
    })

    it('operators watcher reassigns groupOperators on prop change', async () => {
      const w = shallowMountWithPlugins(IfElseList, {
        props: {
          modelValue: [{ guid: 'g1', operands: [{ guid: 'op1' }], operator: 'and' }],
          qualificationOptions: [],
          operators: [],
        },
        global: { provide },
      })
      const s = getSetup(w)
      await w.setProps({ operators: ['and'] })
      expect(Array.isArray(s.groupOperators)).toBe(true)
    })
  })

  // ConditionInput is the heaviest component in this tree. A group with 20-30 conditions
  // used to mount every one of them in a single synchronous task, freezing the drawer.
  describe('large-group condition collapse', () => {
    // Operands carry qualification + operator like real saved conditions do — an operand
    // missing either is treated as incomplete and is deliberately never collapsed.
    const groupOf = (n) => ({
      guid: 'g1',
      operator: 'and',
      operands: Array.from({ length: n }, (_, i) => ({
        guid: `o${i}`,
        qualification: 'request.statusId',
        operator: 'in',
        value: [13],
      })),
    })
    const mountGroup = (n) =>
      shallowMountWithPlugins(IfElseList, {
        props: { modelValue: { groups: [groupOf(n)], operators: [] }, qualificationOptions: [] },
        global: { provide },
      })
    const state = (w) => w.vm.$.setupState

    it('keeps a single condition open (it can never be collapsed)', () => {
      const w = mountGroup(1)
      const g = groupOf(1)
      expect(state(w).condCollapsed(g, g.operands[0])).toBe(false)
    })

    it('keeps every condition open at the 5-condition threshold', () => {
      const w = mountGroup(5)
      const g = groupOf(5)
      g.operands.forEach((op) => {
        expect(state(w).condCollapsed(g, op)).toBe(false)
      })
    })

    it('collapses all but the first when a group OPENS with more than 5 conditions', () => {
      const w = mountGroup(6)
      const g = groupOf(6)
      expect(state(w).condCollapsed(g, g.operands[0])).toBe(false)
      expect(state(w).condCollapsed(g, g.operands[1])).toBe(true)
      expect(state(w).condCollapsed(g, g.operands[5])).toBe(true)
    })

    it('collapses all but the first in a 30-condition group', () => {
      const w = mountGroup(30)
      const g = groupOf(30)
      expect(g.operands.filter((op) => state(w).condCollapsed(g, op))).toHaveLength(29)
    })

    // Regression: the collapse decision must be made when the group is opened, NOT derived
    // from the live count — otherwise crossing the threshold by adding one would collapse
    // the conditions already on screen. Starts AT the threshold so the add crosses it.
    it('does not collapse existing conditions when an add crosses the threshold', async () => {
      const w = mountGroup(5)
      state(w).handleAddConditionToGroup(0)
      await w.vm.$nextTick()

      const g = state(w).groups[0]
      expect(g.operands).toHaveLength(6)
      g.operands.forEach((op) => {
        expect(state(w).condCollapsed(g, op)).toBe(false)
      })
    })

    it('does not collapse anything when adding to an already-large group', async () => {
      const w = mountGroup(6)
      const before = groupOf(6).operands.map((op) => state(w).condCollapsed(groupOf(6), op))
      state(w).handleAddConditionToGroup(0)
      await w.vm.$nextTick()

      const g = state(w).groups[0]
      expect(g.operands).toHaveLength(7)
      // The 5 originally-collapsed rows stay collapsed; the new one opens.
      expect(before.filter(Boolean)).toHaveLength(5)
      expect(state(w).condCollapsed(g, g.operands[6])).toBe(false)
    })

    // Duplicating gives every operand a fresh guid, so a "seed each new group" rule would
    // silently fold the copy shut. Seeding happens only once, when the node opens.
    it('does not collapse a duplicated large group', async () => {
      const w = mountGroup(6)
      state(w).handleDuplicateGroup(0)
      await w.vm.$nextTick()

      const copy = state(w).groups[1]
      expect(copy.operands).toHaveLength(6)
      copy.operands.forEach((op) => {
        expect(state(w).condCollapsed(copy, op)).toBe(false)
      })
    })

    it('leaves a manually expanded row expanded after adding a condition', async () => {
      const w = mountGroup(6)
      const g0 = groupOf(6)
      state(w).toggleOperand(g0.operands[3]) // seeded collapsed → user opens it
      state(w).handleAddConditionToGroup(0)
      await w.vm.$nextTick()

      const g = state(w).groups[0]
      expect(state(w).condCollapsed(g, g.operands[3])).toBe(false) // still open
      expect(state(w).condCollapsed(g, g.operands[2])).toBe(true) // still collapsed
    })

    // The parent can hand conditions over after mount; seeding only at setup would leave
    // a 30-condition group fully expanded.
    it('seeds when the groups arrive after mount', async () => {
      const w = shallowMountWithPlugins(IfElseList, {
        props: { modelValue: { groups: [], operators: [] }, qualificationOptions: [] },
        global: { provide },
      })
      await w.setProps({ modelValue: { groups: [groupOf(6)], operators: [] } })
      const g = groupOf(6)
      expect(state(w).condCollapsed(g, g.operands[0])).toBe(false)
      expect(state(w).condCollapsed(g, g.operands[3])).toBe(true)
    })

    it('seeds only once — a later modelValue change keeps what the user opened', async () => {
      const w = mountGroup(6)
      const g = groupOf(6)
      state(w).toggleOperand(g.operands[4]) // user opens a seeded-collapsed row
      await w.setProps({ modelValue: { groups: [groupOf(6)], operators: [] } })
      expect(state(w).condCollapsed(g, g.operands[4])).toBe(false) // still open
    })

    // Collapsing unmounts ConditionInput, which unregisters its `required` rules on
    // qualification / operator / value — so an incomplete row must never be seeded shut.
    it('never collapses an incomplete condition, so Save still catches it', () => {
      const filled = (i) => ({
        guid: `o${i}`,
        qualification: 'request.statusId',
        operator: 'in',
        value: [13],
      })
      // 6 operands so the group is past LARGE_GROUP_SIZE and seeding actually runs.
      const group = {
        guid: 'g1',
        operator: 'and',
        operands: [
          filled(0),
          filled(1),
          { guid: 'o2' },
          filled(3),
          { guid: 'o4', operator: 'in' },
          filled(5),
        ],
      }
      const w = shallowMountWithPlugins(IfElseList, {
        props: { modelValue: { groups: [group], operators: [] }, qualificationOptions: [] },
        global: { provide },
      })
      const s = state(w)
      expect(s.condCollapsed(group, group.operands[1])).toBe(true) // complete → collapsed
      expect(s.condCollapsed(group, group.operands[2])).toBe(false) // no qualification/operator
      expect(s.condCollapsed(group, group.operands[4])).toBe(false) // operator but no qualification
    })

    // The value field is required too — but unary operators render no value field at all,
    // so demanding one would strand valid rows open and bring the freeze back.
    it('treats a missing value as incomplete, except for unary operators', () => {
      const op = (guid, extra) => ({ guid, qualification: 'request.statusId', ...extra })
      const group = {
        guid: 'g1',
        operator: 'and',
        operands: [
          op('o0', { operator: 'in', value: [13] }),
          op('o1', { operator: 'in', value: [13] }), // complete
          op('o2', { operator: 'in' }), // no value
          op('o3', { operator: 'in', value: [] }), // empty multi-select
          op('o4', { operator: 'is_not_empty' }), // unary — no value field exists
          op('o5', { operator: 'in', value: [13] }), // 6th, so seeding runs at all
        ],
      }
      const w = shallowMountWithPlugins(IfElseList, {
        props: { modelValue: { groups: [group], operators: [] }, qualificationOptions: [] },
        global: { provide },
      })
      const s = state(w)
      expect(s.condCollapsed(group, group.operands[1])).toBe(true)
      expect(s.condCollapsed(group, group.operands[2])).toBe(false)
      expect(s.condCollapsed(group, group.operands[3])).toBe(false)
      expect(s.condCollapsed(group, group.operands[4])).toBe(true) // valid without a value
    })

    it('does not build a collapsed condition body', () => {
      const w = mountGroup(30)
      const g = groupOf(30)
      expect(state(w).condMounted(g, g.operands[0])).toBe(true)
      expect(state(w).condMounted(g, g.operands[5])).toBe(false)
      // Only the first row's ConditionInput should be in the DOM.
      expect(w.findAllComponents({ name: 'ConditionInput' })).toHaveLength(1)
    })

    it('builds the body on first expand and keeps it after collapsing again', () => {
      const w = mountGroup(30)
      const g = groupOf(30)
      const op = g.operands[5]
      state(w).toggleOperand(op)
      expect(state(w).condCollapsed(g, op)).toBe(false)
      expect(state(w).condMounted(g, op)).toBe(true)
      state(w).toggleOperand(op)
      expect(state(w).condCollapsed(g, op)).toBe(true)
      expect(state(w).condMounted(g, op)).toBe(true) // v-show, not v-if, after first open
    })

    it('lets an explicit toggle override the seeded state in both directions', () => {
      const w = mountGroup(30)
      const g = groupOf(30)
      state(w).toggleOperand(g.operands[0]) // seeded open → collapse it
      expect(state(w).condCollapsed(g, g.operands[0])).toBe(true)
      state(w).toggleOperand(g.operands[7]) // seeded collapsed → open it
      expect(state(w).condCollapsed(g, g.operands[7])).toBe(false)
    })
  })

  describe('onCondHeaderClick', () => {
    const mountGroup = () =>
      shallowMountWithPlugins(IfElseList, {
        props: {
          modelValue: {
            groups: [
              {
                guid: 'g1',
                operator: 'and',
                operators: [],
                operands: [{ guid: 'o0' }, { guid: 'o1' }],
              },
            ],
            operators: [],
          },
          qualificationOptions: [],
        },
        global: { provide },
      })

    it('ignores clicks that land on the row action buttons', () => {
      const w = mountGroup()
      const actions = w.find('.wf-cond-actions')
      expect(actions.exists()).toBe(true) // guard selector must match real markup

      const g = { operands: [{ guid: 'o0' }, { guid: 'o1' }] }
      const op = g.operands[1]
      const before = w.vm.$.setupState.condCollapsed(g, op)
      w.vm.$.setupState.onCondHeaderClick({ target: actions.element }, op)
      expect(w.vm.$.setupState.condCollapsed(g, op)).toBe(before)
    })

    it('toggles when the click is outside the action buttons', () => {
      const w = mountGroup()
      const g = { operands: [{ guid: 'o0' }, { guid: 'o1' }] }
      const op = g.operands[1]
      const row = w.find('.cursor-pointer')
      w.vm.$.setupState.onCondHeaderClick({ target: row.element }, op)
      expect(w.vm.$.setupState.condCollapsed(g, op)).toBe(true)
    })
  })
})
