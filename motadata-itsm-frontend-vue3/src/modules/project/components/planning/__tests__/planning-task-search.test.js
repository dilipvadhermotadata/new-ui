import { describe, it, expect, vi, beforeEach } from 'vitest'
import { ref, createApp, h, nextTick } from 'vue'

const hasProjectRequesterLicense = ref(false)
vi.mock('@/state/license/helpers', () => ({
  useLicenseComputed: () => ({ hasProjectRequesterLicense }),
}))
const fetchTaskForm = vi.fn()
vi.mock('@/state/form/helpers', () => ({
  useFormMethods: () => ({ fetchTaskForm }),
}))
const fetchTaskType = vi.fn()
vi.mock('@/state/task/helpers', () => ({
  useTaskComputed: () => ({ taskTypeOptions: ref([{ id: 9, systemName: 'Milestone' }]) }),
  useTaskMethods: () => ({ fetchTaskType }),
}))
const persisted = vi.hoisted(() => ({ restored: undefined }))
vi.mock('vue-router', () => ({ useRoute: () => ({ params: { id: '7' } }) }))
vi.mock('@/composables/usePersistedSearch', () => ({
  usePersistedSearch: vi.fn(() => persisted.restored),
}))

// Stubs capture what the component hands its children; `changes` collects its own emits.
const captured = {}
// Local import, so a global stub would not replace it.
vi.mock('@/components/sidebar-v2/field-filter-dropdown.vue', () => ({
  default: {
    name: 'FieldFilterDropdown',
    props: {
      options: { type: Array, default: () => [] },
      modelValue: { type: String, default: 'all' },
    },
    emits: ['change'],
    setup(props, { emit }) {
      captured.dropdown = { props, emit }
      return () => h('div', { class: 'quick-filter-stub' })
    },
  },
}))

import { usePersistedSearch } from '@/composables/usePersistedSearch'
import PlanningTaskSearch from '../planning-task-search.vue'
import {
  buildQuickFilterQualification,
  normalizeTaskFilterQualification,
} from '../task-filter-qualification'

const PLANNING_PARAMS = ['completion', 'duration', 'notifyBeforeHours']

const flat = (...quals) => ({ type: 'FlatQualificationRest', quals })
const leaf = (key, value) => ({
  type: 'RelationalQualificationRest',
  leftOperand: { type: 'PropertyOperandRest', key },
  operator: 'equal',
  rightOperand: { type: 'ValueOperandRest', value: { type: 'LongValueRest', value } },
})

function mountComponent() {
  const div = document.createElement('div')
  document.body.appendChild(div)
  const app = createApp({
    render: () => h(PlanningTaskSearch, { onChange: (q) => captured.changes.push(q) }),
  })
  const stub = (name, tpl = '<div><slot /></div>') => app.component(name, { name, template: tpl })
  stub('MRow')
  stub('MCol')

  app.component('FlotoSearchBar', {
    name: 'FlotoSearchBar',
    inheritAttrs: false,
    props: {
      moduleName: { type: String, default: undefined },
      persistCriteria: { type: Boolean, default: undefined },
      persistKey: { type: String, default: undefined },
      allowSaveSearch: { type: Boolean, default: undefined },
      excludeSearchParams: { type: Array, default: undefined },
      additionSearchParams: { type: Array, default: undefined },
      defaultValue: { type: Array, default: undefined },
    },
    emits: ['change'],
    setup(props, { emit, expose }) {
      // Records the criteria the bar would be reset to at the moment of the call.
      const resetSearch = vi.fn(() => captured.resets.push(props.defaultValue))
      expose({ resetSearch })
      captured.searchBar = { props, emit, resetSearch }
      return () => h('div', { class: 'search-bar-stub' })
    },
  })
  app.config.warnHandler = () => {}
  app.mount(div)
  return { el: div, unmount: () => app.unmount() }
}

const emitFromBar = async (qual) => {
  captured.searchBar.emit('change', qual)
  await nextTick()
}
const lastChange = () => captured.changes[captured.changes.length - 1]

describe('PlanningTaskSearch', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    hasProjectRequesterLicense.value = false
    captured.searchBar = null
    captured.dropdown = null
    captured.resets = []
    captured.changes = []
    persisted.restored = undefined
  })

  describe('search bar', () => {
    it('renders the shared search bar for the task module', () => {
      const { el, unmount } = mountComponent()
      expect(el.querySelector('.search-bar-stub')).not.toBeNull()
      expect(captured.searchBar.props.moduleName).toBe('task')
      unmount()
    })

    // Kept across Edit Planning -> back, but never in the shared `task` page-store slot that the
    // standalone My Tasks list reads from: it gets its own entry per project.
    it('keeps the search per project in its own entry, not the shared task slot', () => {
      const { unmount } = mountComponent()
      expect(captured.searchBar.props.persistCriteria).toBe(true)
      expect(captured.searchBar.props.persistKey).toBe('task_planning_7')
      expect(usePersistedSearch).toHaveBeenCalledWith('task', { key: 'task_planning_7' })
      unmount()
    })

    // The page starts its list from the kept search; re-emitting it would trigger a second fetch.
    it('does not re-emit the kept search on mount', async () => {
      persisted.restored = flat(leaf('priorityId', 3))
      const { unmount } = mountComponent()
      await nextTick()
      expect(captured.changes).toEqual([])
      unmount()
    })

    it('emits nothing on mount when no search was kept', async () => {
      const { unmount } = mountComponent()
      await nextTick()
      expect(captured.changes).toEqual([])
      unmount()
    })

    // Save would write to the shared task saved searches (shown on My Tasks) with no way to load
    // them back here, so it stays off until planning gets a saved-search selector.
    it('turns Save off', () => {
      const { unmount } = mountComponent()
      expect(captured.searchBar.props.allowSaveSearch).toBe(false)
      unmount()
    })

    // Guards against a copy-paste from the My Tasks list page reintroducing the selector.
    it('renders no search selector', () => {
      const { el, unmount } = mountComponent()
      expect(el.innerHTML).not.toContain('SearchSelector')
      expect(el.innerHTML).not.toContain('search-selector')
      unmount()
    })

    it('primes the task form so custom-field params are offered', () => {
      const { unmount } = mountComponent()
      expect(fetchTaskForm).toHaveBeenCalled()
      unmount()
    })
  })

  describe('params', () => {
    it('excludes and re-injects the licensed params under the requester license', () => {
      hasProjectRequesterLicense.value = true
      const { unmount } = mountComponent()
      expect(captured.searchBar.props.excludeSearchParams).toEqual([
        'technicianId',
        'groupId',
        'createdById',
      ])
      expect(captured.searchBar.props.additionSearchParams.map((p) => p.paramName)).toEqual([
        ...PLANNING_PARAMS,
        'technicianId',
        'groupId',
        'createdById',
      ])
      unmount()
    })

    // The shared requesterOptions pool only gains Unassigned after its first fetch, so the
    // Unassigned quick filter's chip needs the option on the param itself.
    it('gives the licensed Assignee an Unassigned option up front', () => {
      hasProjectRequesterLicense.value = true
      const { unmount } = mountComponent()
      const assignee = captured.searchBar.props.additionSearchParams.find(
        (p) => p.paramName === 'technicianId'
      )
      expect(assignee.options).toContainEqual(expect.objectContaining({ key: 0, id: 0 }))
      unmount()
    })

    it('adds only the planning params without the requester license', () => {
      const { unmount } = mountComponent()
      expect(captured.searchBar.props.excludeSearchParams).toEqual([])
      expect(captured.searchBar.props.additionSearchParams.map((p) => p.paramName)).toEqual(
        PLANNING_PARAMS
      )
      unmount()
    })

    // TFE_001's extra filters live on this search only, not the shared `task` catalogue, so
    // My Tasks and the other task searches never offer them.
    describe('planning-only params', () => {
      const planningParam = (paramName) => {
        const { unmount } = mountComponent()
        const param = captured.searchBar.props.additionSearchParams.find(
          (p) => p.paramName === paramName
        )
        unmount()
        return param
      }

      it.each(PLANNING_PARAMS)('%s is an exclusive number param with a label', (paramName) => {
        const param = planningParam(paramName)
        expect(param.inputType).toBe('number')
        expect(param.exclusive).toBe(true)
        expect(param.name).toBeTruthy()
        // Default property paramType keys the operand as `task.<param>`.
        expect(param.paramType).toBeUndefined()
      })

      // The story's operator dropdown: Equals, Greater than, Less than.
      it.each(PLANNING_PARAMS)('%s offers equal / greater_than / less_than', (paramName) => {
        const operators = planningParam(paramName).operators.map((o) => o.value)
        expect(operators).toEqual(expect.arrayContaining(['equal', 'greater_than', 'less_than']))
      })

      it('types completion and duration as double, notifyBeforeHours as long', () => {
        expect(planningParam('completion').valueType).toBe('double')
        expect(planningParam('duration').valueType).toBe('double')
        expect(planningParam('notifyBeforeHours').valueType).toBe('long')
      })
    })
  })

  describe('emitted qualification', () => {
    it('emits the bar qualification', async () => {
      const { unmount } = mountComponent()
      const qual = flat(leaf('task.completion', 50))
      await emitFromBar(qual)
      expect(lastChange()).toEqual(qual)
      unmount()
    })

    // An empty filter must collapse to undefined so the request body is {}.
    it('normalises a cleared filter to undefined', async () => {
      const { unmount } = mountComponent()
      await emitFromBar(flat(leaf('task.completion', 50)))
      expect(lastChange()).not.toBeUndefined()

      await emitFromBar(flat())
      expect(lastChange()).toBeUndefined()
      unmount()
    })

    // notifyBeforeHours is persisted in milliseconds; the param is labelled in hours.
    it('converts notifyBeforeHours from hours to milliseconds', async () => {
      const { unmount } = mountComponent()
      await emitFromBar(flat(leaf('task.notifyBeforeHours', 2)))
      expect(lastChange().quals[0].rightOperand.value.value).toBe(7200000)
      unmount()
    })

    it('does not re-scale notifyBeforeHours when the same criteria object is re-emitted', async () => {
      const { unmount } = mountComponent()
      const qual = flat(leaf('task.notifyBeforeHours', 2))
      await emitFromBar(qual)
      await emitFromBar(qual)
      expect(lastChange().quals[0].rightOperand.value.value).toBe(7200000)
      unmount()
    })
  })

  describe('quick filter', () => {
    const selectedKey = () => captured.dropdown.props.modelValue
    const pickQuickFilter = async (key) => {
      captured.dropdown.emit('change', { key })
      await nextTick()
      await nextTick()
    }

    it('renders the shared filter dropdown, unfiltered when nothing is applied', () => {
      const { unmount } = mountComponent()
      expect(captured.dropdown.props.options.map((o) => o.key)).toEqual([
        'all',
        'task',
        'milestone',
        'unassigned',
        'overdue',
      ])
      expect(selectedKey()).toBe('all')
      expect(fetchTaskType).toHaveBeenCalled()
      unmount()
    })

    // Mirrors FlotoSearchSelector: the option lands in the bar as an editable chip.
    it.each([
      ['milestone', 'taskTypeId', 'in', [9]],
      ['task', 'taskTypeId', 'not_in', [9]],
      ['unassigned', 'technicianId', 'in', [0]],
      ['overdue', 'endTime', 'equal', 'overdue'],
    ])('resets the bar to the "%s" criterion', async (key, paramName, operator, value) => {
      const { unmount } = mountComponent()
      await pickQuickFilter(key)
      expect(captured.searchBar.resetSearch).toHaveBeenCalledTimes(1)
      expect(captured.resets[0]).toEqual([
        expect.objectContaining({
          paramName,
          paramType: 'property',
          operator: expect.objectContaining({ value: operator }),
          value,
        }),
      ])
      unmount()
    })

    it('clears the bar for All', async () => {
      const { unmount } = mountComponent()
      await pickQuickFilter('milestone')
      await pickQuickFilter('all')
      expect(captured.resets[1]).toEqual([])
      unmount()
    })

    // Re-picking after the user removed the chip must re-apply even though defaultValue is unchanged.
    it('re-applies the same option on every pick', async () => {
      const { unmount } = mountComponent()
      await pickQuickFilter('overdue')
      await pickQuickFilter('overdue')
      expect(captured.searchBar.resetSearch).toHaveBeenCalledTimes(2)
      unmount()
    })

    it('labels itself from the kept search after a redirect', () => {
      persisted.restored = flat(buildQuickFilterQualification('overdue', 9))
      const { unmount } = mountComponent()
      expect(selectedKey()).toBe('overdue')
      unmount()
    })

    it('labels itself All when the kept search has no quals', () => {
      persisted.restored = { type: 'FlatQualificationRest' }
      const { unmount } = mountComponent()
      expect(selectedKey()).toBe('all')
      unmount()
    })

    it('derives the active option from the criteria the bar emits', async () => {
      const { unmount } = mountComponent()
      const overdue = buildQuickFilterQualification('overdue', 9)
      await emitFromBar(flat(leaf('task.completion', 50), overdue))
      expect(selectedKey()).toBe('overdue')

      // Chip removed by hand.
      await emitFromBar(flat(leaf('task.completion', 50)))
      expect(selectedKey()).toBe('all')
      unmount()
    })
  })
})
