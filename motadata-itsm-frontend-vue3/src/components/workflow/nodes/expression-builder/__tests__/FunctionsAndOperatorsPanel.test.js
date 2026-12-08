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

import { mount } from '@vue/test-utils'
import { reactive } from 'vue'
import { bindingStubComponent } from '@tests/helpers/binding-stub'
import FunctionsAndOperatorsPanel from '../FunctionsAndOperatorsPanel.vue'

// Current data shape (re-skinned master-detail panel):
// functionsAndOperators = [
//   { key: 'function'|'operator', tabs: [ { label, tabs: [ { key, name, description, parameters } ] } ] }
// ]
const buildContext = (overrides = {}) =>
  reactive({
    functionsAndOperators: [
      {
        key: 'function',
        tabs: [
          {
            key: 'string',
            label: 'String',
            tabs: [
              {
                key: 'concat',
                name: 'concat',
                displayName: 'concat',
                description: 'concat strings',
                parameters: [{ name: 'a', type: 'string', description: 'first' }],
              },
              {
                key: 'upper',
                name: 'upper',
                displayName: 'upper',
                description: 'upper string',
                parameters: [],
              },
            ],
          },
          { key: 'math', label: 'Math', tabs: [] },
        ],
      },
      {
        key: 'operator',
        tabs: [
          {
            key: 'arith',
            label: 'Arithmetic',
            tabs: [
              {
                key: 'plus',
                name: '+',
                displayName: '+',
                description: 'addition',
                parameters: [],
              },
            ],
          },
        ],
      },
    ],
    insertFunction: vi.fn(),
    ...overrides,
  })

// MButton/MIcon are globally stubbed in setup.js. The list items and the detail
// "Insert" button are MButton instances rendered as divs; their @click handlers
// still fire on a native click of the stub element.
const mountIt = (ctx) =>
  mount(FunctionsAndOperatorsPanel, {
    global: {
      provide: { expressionContext: ctx },
    },
  })

describe('FunctionsAndOperatorsPanel.vue', () => {
  beforeEach(() => vi.clearAllMocks())

  it('renders the panel root', () => {
    const w = mountIt(buildContext())
    expect(w.exists()).toBe(true)
    expect(w.find('.expr-fn-panel').exists()).toBe(true)
  })

  it('renders function/operator items as cards', () => {
    const w = mountIt(buildContext())
    const items = w.findAll('.expr-fn-item')
    // concat, upper (functions) + plus (operator) = 3
    expect(items.length).toBe(3)
  })

  it('renders a collapse panel with the label for each populated group', () => {
    const w = mountIt(buildContext())
    const panels = w.findAllComponents({ name: 'MCollapsePanel' })
    // String + Arithmetic (Math has no items, so it is skipped)
    expect(panels.length).toBe(2)
    // Global stubs declare no props, so the header binding falls through as an attribute.
    const headers = panels.map((p) => p.attributes('header'))
    expect(headers).toContain('String')
    expect(headers).toContain('Arithmetic')
  })

  it('renders item names', () => {
    const w = mountIt(buildContext())
    const html = w.html()
    expect(html).toContain('concat')
    expect(html).toContain('upper')
    expect(html).toContain('+')
  })

  it('insertFunction is called with the function item + kind when an item is clicked', async () => {
    const ctx = buildContext()
    const w = mountIt(ctx)
    const items = w.findAll('.expr-fn-item')
    await items[0].trigger('click')
    expect(ctx.insertFunction).toHaveBeenCalled()
    const [item, kind] = ctx.insertFunction.mock.calls[0]
    expect(item.key).toBe('concat')
    expect(kind).toBe('function')
  })

  it('insertFunction is called with the operator item + kind when an operator is clicked', async () => {
    const ctx = buildContext()
    const w = mountIt(ctx)
    const items = w.findAll('.expr-fn-item')
    // last item is the operator (+)
    await items[items.length - 1].trigger('click')
    expect(ctx.insertFunction).toHaveBeenCalled()
    const [item, kind] = ctx.insertFunction.mock.calls.at(-1)
    expect(item.key).toBe('plus')
    expect(kind).toBe('operator')
  })

  it('selects the first item into the detail pane by default', () => {
    const w = mountIt(buildContext())
    expect(w.find('.expr-fn-detail__name').text()).toBe('concat')
    // syntax line reflects the selected item + its parameters
    expect(w.find('.expr-fn-detail__syntax').text()).toContain('concat(')
  })

  it('renders the selected item description and parameter rows', () => {
    const w = mountIt(buildContext())
    expect(w.find('.expr-fn-detail__desc').text()).toBe('concat strings')
    // header row + one parameter row
    expect(w.findAll('.expr-fn-detail__prow').length).toBeGreaterThanOrEqual(2)
  })

  it('hovering an item previews it in the detail pane', async () => {
    const w = mountIt(buildContext())
    const items = w.findAll('.expr-fn-item')
    await items[1].trigger('mouseenter')
    expect(w.find('.expr-fn-detail__name').text()).toBe('upper')
  })

  it('renders the empty state when functionsAndOperators is empty', () => {
    const w = mountIt(buildContext({ functionsAndOperators: [] }))
    expect(w.find('.expr-fn-panel').exists()).toBe(true)
    expect(w.findAll('.expr-fn-item').length).toBe(0)
    expect(w.findComponent({ name: 'FlotoNoData' }).exists()).toBe(true)
  })

  it('handles a context with only operators', () => {
    const ctx = buildContext({
      functionsAndOperators: [
        {
          key: 'operator',
          tabs: [
            { key: 'arith', label: 'Arith', tabs: [{ key: 'p', name: '+', description: '' }] },
          ],
        },
      ],
    })
    const w = mountIt(ctx)
    expect(w.findAll('.expr-fn-item').length).toBe(1)
  })

  it('handles a function section with empty tabs', () => {
    const ctx = buildContext({
      functionsAndOperators: [
        { key: 'function', tabs: [] },
        { key: 'operator', tabs: [] },
      ],
    })
    const w = mountIt(ctx)
    expect(w.exists()).toBe(true)
    expect(w.findAll('.expr-fn-item').length).toBe(0)
  })

  describe('list item label', () => {
    it('renders item.displayName (not name) in the list button', () => {
      const ctx = buildContext({
        functionsAndOperators: [
          {
            key: 'function',
            tabs: [
              {
                key: 'string',
                label: 'String',
                tabs: [{ key: 'concat', name: 'concat', displayName: 'Concat FN' }],
              },
            ],
          },
          { key: 'operator', tabs: [] },
        ],
      })
      const w = mountIt(ctx)
      const item = w.find('.expr-fn-item')
      expect(item.text()).toBe('Concat FN')
      expect(item.text()).not.toBe('concat')
    })
  })

  describe('search', () => {
    it('finds an item by the display name the list shows, not only by its code name', async () => {
      const ctx = buildContext({
        functionsAndOperators: [
          {
            key: 'function',
            tabs: [
              {
                key: 'date',
                label: 'Date',
                tabs: [
                  {
                    key: 'addDays',
                    name: 'addDays',
                    displayName: 'Add Days',
                    description: 'adds days',
                  },
                  {
                    key: 'today',
                    name: 'today',
                    displayName: 'Today',
                    description: 'current date',
                  },
                ],
              },
            ],
          },
          { key: 'operator', tabs: [] },
        ],
      })
      const w = mountIt(ctx)
      await w.find('.expr-fn-search__input').setValue('Add Days')
      const items = w.findAll('.expr-fn-item')
      expect(items).toHaveLength(1)
      expect(items[0].text()).toBe('Add Days')
    })
  })

  // Bug 49288: matching categories must all open on search, and headers must stay clickable.
  describe('category expand/collapse', () => {
    const STRING = 'functionString'
    const ARITH = 'operatorArithmetic'
    const mountWithCollapse = () => {
      const w = mount(FunctionsAndOperatorsPanel, {
        global: {
          provide: { expressionContext: buildContext() },
          stubs: { MCollapse: bindingStubComponent('MCollapse', ['activeKey', 'accordion']) },
        },
      })
      return { w, collapse: () => w.findComponent({ name: 'MCollapse' }) }
    }

    it('lets several categories be open at once (not accordion)', () => {
      const { collapse } = mountWithCollapse()
      expect(collapse().props('accordion')).toBe(false)
      expect(collapse().props('activeKey')).toEqual([STRING, ARITH])
    })

    it('opens every category that has a match when searching', async () => {
      const { w, collapse } = mountWithCollapse()
      // "a" matches concat (String) and the "addition" operator (Arithmetic)
      await w.find('.expr-fn-search__input').setValue('a')
      expect(collapse().props('activeKey')).toEqual([STRING, ARITH])
    })

    it('header clicks still collapse and expand while a search is active', async () => {
      const { w, collapse } = mountWithCollapse()
      await w.find('.expr-fn-search__input').setValue('a')

      collapse().vm.$emit('change', [ARITH])
      await w.vm.$nextTick()
      expect(collapse().props('activeKey')).toEqual([ARITH])

      collapse().vm.$emit('change', [STRING, ARITH])
      await w.vm.$nextTick()
      expect(collapse().props('activeKey')).toEqual([STRING, ARITH])
    })

    it('a new search re-opens categories the user collapsed earlier', async () => {
      const { w, collapse } = mountWithCollapse()
      collapse().vm.$emit('change', [])
      await w.vm.$nextTick()
      expect(collapse().props('activeKey')).toEqual([])

      await w.find('.expr-fn-search__input').setValue('a')
      expect(collapse().props('activeKey')).toEqual([STRING, ARITH])
    })
  })

  // Output Type + Examples detail sections (with the sample result).
  describe('outputTypeOf + examplesOf', () => {
    const setup = (w) => w.vm.$.setupState

    it('outputTypeOf prefers human-readable `returns`, falls back to returnType', () => {
      const s = setup(mountIt(buildContext()))
      expect(s.outputTypeOf({ returns: 'Text (Date)', returnType: 'string' })).toBe('Text (Date)')
      expect(s.outputTypeOf({ returnType: 'string' })).toBe('string')
      expect(s.outputTypeOf({})).toBe('')
    })

    it('examplesOf normalises the API {method,return} array to {method,result}', () => {
      const s = setup(mountIt(buildContext()))
      const out = s.examplesOf({
        examples: [
          { method: 'addDays("2023-08-11", 5)', return: '"2023-08-16"' },
          { method: 'addDays("2023-08-11", -3)', return: '"2023-08-08"' },
        ],
      })
      expect(out).toHaveLength(2)
      expect(out[0]).toEqual({ method: 'addDays("2023-08-11", 5)', result: '"2023-08-16"' })
    })

    it('examplesOf accepts alternate result keys (result / output / value)', () => {
      const s = setup(mountIt(buildContext()))
      expect(s.examplesOf({ examples: [{ method: 'f()', result: 'r' }] })[0].result).toBe('r')
      expect(s.examplesOf({ examples: [{ method: 'f()', output: 'o' }] })[0].result).toBe('o')
      expect(s.examplesOf({ examples: [{ method: 'f()', value: 'v' }] })[0].result).toBe('v')
    })

    it('examplesOf splits a single "method -> result" string', () => {
      const s = setup(mountIt(buildContext()))
      expect(s.examplesOf({ examples: 'now() -> "2024-01-01"' })[0]).toEqual({
        method: 'now()',
        result: '"2024-01-01"',
      })
    })

    it('examplesOf keeps a plain generated example as method-only', () => {
      const s = setup(mountIt(buildContext()))
      expect(s.examplesOf({ examples: 'addMonths(1, 2)' })).toEqual([{ method: 'addMonths(1, 2)' }])
    })

    it('examplesOf returns [] when there are no examples', () => {
      const s = setup(mountIt(buildContext()))
      expect(s.examplesOf({})).toEqual([])
      expect(s.examplesOf({ examples: '' })).toEqual([])
    })
  })
})
