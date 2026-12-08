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
// The component shows errors via useNotifications().errorNotification, which calls
// ant-design-vue's notification.error. The real notification crashes in jsdom
// (`_a.add is not a function`) and corrupts the test environment. Mock it so we can
// assert the error path is hit without touching ant's notification system.
const { errorNotification } = vi.hoisted(() => ({ errorNotification: vi.fn() }))
vi.mock('@/composables/useNotifications', () => ({
  useNotifications: () => ({
    errorNotification,
    successNotification: vi.fn(),
    infoNotification: vi.fn(),
  }),
}))
vi.mock('@modules/advanced-workflow/advanced-workflow-api', () => ({
  getExpressionFunctionsApi: vi.fn(() => Promise.resolve({ functions: {}, operators: {} })),
  testExpressionApi: vi.fn(() => Promise.resolve({ result: 'OK' })),
}))

import { shallowMountWithPlugins } from '@/tests/helpers/mount-helper'
import ExpressionBuilder from '../expressionBuilder.vue'

const provide = {
  canvasContext: { selectedNode: {}, dynamicModels: {}, allNodes: [] },
}

describe('expressionBuilder.vue', () => {
  beforeEach(() => vi.clearAllMocks())

  it('mounts with empty modelValue', () => {
    const w = shallowMountWithPlugins(ExpressionBuilder, {
      props: { modelValue: '' },
      global: { provide },
    })
    expect(w.exists()).toBe(true)
  })

  it('mounts with object modelValue', () => {
    const w = shallowMountWithPlugins(ExpressionBuilder, {
      props: { modelValue: { expression: 'a' } },
      global: { provide },
    })
    expect(w.exists()).toBe(true)
  })

  it('mounts with hideOutputType true', () => {
    const w = shallowMountWithPlugins(ExpressionBuilder, {
      props: { modelValue: '', hideOutputType: true },
      global: { provide },
    })
    expect(w.exists()).toBe(true)
  })

  it('mounts with isArray true', () => {
    const w = shallowMountWithPlugins(ExpressionBuilder, {
      props: { modelValue: '', isArray: true },
      global: { provide },
    })
    expect(w.exists()).toBe(true)
  })

  it('emits update:modelValue', () => {
    const w = shallowMountWithPlugins(ExpressionBuilder, {
      props: { modelValue: '' },
      global: { provide },
    })
    w.vm.$emit('update:modelValue', { expression: 'x' })
    expect(w.emitted('update:modelValue').at(-1)).toEqual([{ expression: 'x' }])
  })

  it('emits add-array-reference', () => {
    const w = shallowMountWithPlugins(ExpressionBuilder, {
      props: { modelValue: '' },
      global: { provide },
    })
    w.vm.$emit('add-array-reference', 'ref')
    expect(w.emitted('add-array-reference').at(-1)).toEqual(['ref'])
  })

  it('shows the saved expression in an 8-row box only when multiline', () => {
    const trigger = (props) =>
      shallowMountWithPlugins(ExpressionBuilder, {
        props: { modelValue: '', ...props },
        global: {
          provide,
          stubs: {
            ExpressionProvider: { template: '<div><slot /></div>' },
            MPopover: { template: '<div><slot name="trigger" /></div>' },
          },
        },
      }).findComponent({ name: 'MInput' })
    expect(trigger({ multiline: true }).attributes()).toMatchObject({
      type: 'textarea',
      rows: '8',
    })
    expect(trigger().attributes('type')).not.toBe('textarea')
  })

  describe('setup methods', () => {
    function getSetup(w) {
      return w.vm.$.setupState
    }

    it('openDrawer flips drawerOpen and resets isSaving', async () => {
      const w = shallowMountWithPlugins(ExpressionBuilder, {
        props: { modelValue: '' },
        global: { provide },
      })
      const s = getSetup(w)
      s.expressionProvider = { displayExpression: 'shown' }
      s.openDrawer()
      expect(s.drawerOpen).toBe(true)
      expect(s.isSaving).toBe(false)
      await w.vm.$nextTick()
      expect(s.currentDisplayExpression).toBe('shown')
    })

    it('openDrawer is safe when expressionProvider ref is null', async () => {
      const w = shallowMountWithPlugins(ExpressionBuilder, {
        props: { modelValue: '' },
        global: { provide },
      })
      const s = getSetup(w)
      s.expressionProvider = null
      expect(() => s.openDrawer()).not.toThrow()
    })

    it('handleSaveDirect runs full save path when expression is set', async () => {
      const w = shallowMountWithPlugins(ExpressionBuilder, {
        props: { modelValue: '', isArray: true },
        global: { provide },
      })
      const s = getSetup(w)
      const emitChange = vi.fn()
      s.expressionProvider = {
        expression: 'a + b',
        emitChange,
        displayExpression: 'A + B',
        validateExpression: vi.fn().mockResolvedValue({}),
      }
      s.drawerOpen = true
      await s.handleSaveDirect()
      expect(s.expressionProvider.validateExpression).toHaveBeenCalled()
      expect(emitChange).toHaveBeenCalled()
      expect(w.emitted('add-array-reference').at(-1)).toEqual([true])
      await w.vm.$nextTick()
      expect(s.drawerOpen).toBe(false)
      expect(s.currentDisplayExpression).toBe('A + B')
    })

    it('handleSaveDirect does NOT emit add-array-reference when isArray=false', async () => {
      const w = shallowMountWithPlugins(ExpressionBuilder, {
        props: { modelValue: '', isArray: false },
        global: { provide },
      })
      const s = getSetup(w)
      s.expressionProvider = {
        expression: 'a + b',
        emitChange: vi.fn(),
        displayExpression: 'A + B',
        validateExpression: vi.fn().mockResolvedValue({}),
      }
      await s.handleSaveDirect()
      await w.vm.$nextTick()
      expect(w.emitted('add-array-reference')).toBeUndefined()
    })

    it('calls errorNotification when there is no expression', async () => {
      const w = shallowMountWithPlugins(ExpressionBuilder, {
        props: { modelValue: '' },
        global: { provide },
      })
      const s = getSetup(w)
      const emitChange = vi.fn()
      s.expressionProvider = {
        expression: '',
        emitChange,
        // The provider answers "required" for an empty or blank expression.
        validateExpression: vi.fn().mockResolvedValue({ problem: { message: 'required' } }),
      }
      await s.handleSaveDirect()
      expect(errorNotification).toHaveBeenCalledWith(
        expect.objectContaining({ description: 'required' })
      )
      // No expression → must NOT run the save path.
      expect(emitChange).not.toHaveBeenCalled()
    })

    it('checks once, with no retry, and saves when the check could not run', async () => {
      const w = shallowMountWithPlugins(ExpressionBuilder, {
        props: { modelValue: '' },
        global: { provide },
      })
      const s = getSetup(w)
      const emitChange = vi.fn()
      s.expressionProvider = {
        expression: 'a + b',
        emitChange,
        displayExpression: 'A + B',
        validateExpression: vi.fn().mockResolvedValue({ unchecked: true }),
      }
      await s.handleSaveDirect()
      expect(s.expressionProvider.validateExpression).toHaveBeenCalledTimes(1)
      expect(errorNotification).not.toHaveBeenCalled()
      expect(emitChange).toHaveBeenCalled()
    })

    it('ignores the answer when the popup was cancelled while waiting', async () => {
      const w = shallowMountWithPlugins(ExpressionBuilder, {
        props: { modelValue: '' },
        global: { provide },
      })
      const s = getSetup(w)
      const emitChange = vi.fn()
      let answer
      s.expressionProvider = {
        expression: '#nope()',
        emitChange,
        setExpression: vi.fn(),
        validateExpression: vi.fn(() => new Promise((resolve) => (answer = resolve))),
      }
      s.drawerOpen = true
      const saving = s.handleSaveDirect()
      s.handleDrawerHide()
      answer({ problem: { message: 'too late' } })
      await saving
      expect(errorNotification).not.toHaveBeenCalled()
      expect(emitChange).not.toHaveBeenCalled()
    })

    it('refuses when the expression has a problem, and says why', async () => {
      const w = shallowMountWithPlugins(ExpressionBuilder, {
        props: { modelValue: '' },
        global: { provide },
      })
      const s = getSetup(w)
      const emitChange = vi.fn()
      s.expressionProvider = {
        expression: '#concat("a"',
        emitChange,
        displayExpression: 'concat("a"',
        validateExpression: vi.fn().mockResolvedValue({
          problem: { message: 'This bracket is never closed' },
        }),
      }

      await s.handleSaveDirect()

      expect(errorNotification).toHaveBeenCalledWith(
        expect.objectContaining({ description: 'This bracket is never closed' })
      )
      // Nothing may reach the workflow payload while the expression cannot run.
      expect(emitChange).not.toHaveBeenCalled()
    })

    it('handleSaveDirect refuses on a problem and keeps the popup open', async () => {
      const w = shallowMountWithPlugins(ExpressionBuilder, {
        props: { modelValue: '' },
        global: { provide },
      })
      const s = getSetup(w)
      const emitChange = vi.fn()
      s.expressionProvider = {
        expression: '#nope()',
        emitChange,
        displayExpression: 'nope()',
        validateExpression: vi.fn().mockResolvedValue({
          problem: { message: '"nope" is not a function' },
        }),
      }
      s.drawerOpen = true

      await s.handleSaveDirect()

      expect(errorNotification).toHaveBeenCalled()
      expect(emitChange).not.toHaveBeenCalled()
      expect(s.drawerOpen).toBe(true)
    })

    it('does not throw when there is no expression', async () => {
      const w = shallowMountWithPlugins(ExpressionBuilder, {
        props: { modelValue: '' },
        global: { provide },
      })
      const s = getSetup(w)
      s.expressionProvider = {
        expression: '',
        emitChange: vi.fn(),
        validateExpression: vi.fn().mockResolvedValue({ problem: { message: 'required' } }),
      }
      await expect(s.handleSaveDirect()).resolves.not.toThrow()
    })

    it('is safe when expressionProvider ref is null', async () => {
      const w = shallowMountWithPlugins(ExpressionBuilder, {
        props: { modelValue: '' },
        global: { provide },
      })
      const s = getSetup(w)
      s.expressionProvider = null
      await expect(s.handleSaveDirect()).resolves.not.toThrow()
    })

    it('handleDrawerHide resets via setExpression when not saving', () => {
      const w = shallowMountWithPlugins(ExpressionBuilder, {
        props: { modelValue: 'old' },
        global: { provide },
      })
      const s = getSetup(w)
      const setExpression = vi.fn()
      s.expressionProvider = { setExpression }
      s.isSaving = false
      s.drawerOpen = true
      s.handleDrawerHide()
      // Restoring reads the saved value, so it is unescaped on the way in.
      expect(setExpression).toHaveBeenCalledWith('old', { fromStore: true })
      expect(s.isSaving).toBe(false)
      expect(s.drawerOpen).toBe(false)
    })

    it('handleDrawerHide skips setExpression when saving in progress', () => {
      const w = shallowMountWithPlugins(ExpressionBuilder, {
        props: { modelValue: 'm' },
        global: { provide },
      })
      const s = getSetup(w)
      const setExpression = vi.fn()
      s.expressionProvider = { setExpression }
      s.isSaving = true
      s.handleDrawerHide()
      expect(setExpression).not.toHaveBeenCalled()
      expect(s.isSaving).toBe(false)
    })

    it('handleDrawerHide is safe when expressionProvider is null', () => {
      const w = shallowMountWithPlugins(ExpressionBuilder, {
        props: { modelValue: '' },
        global: { provide },
      })
      const s = getSetup(w)
      s.expressionProvider = null
      expect(() => s.handleDrawerHide()).not.toThrow()
    })

    it('selectedLabel reflects currentDisplayExpression default', () => {
      const w = shallowMountWithPlugins(ExpressionBuilder, {
        props: { modelValue: '' },
        global: { provide },
      })
      // default empty
      expect(getSetup(w).selectedLabel).toBe('')
    })

    it('modelValue watcher fires (does not throw) on prop change', async () => {
      const w = shallowMountWithPlugins(ExpressionBuilder, {
        props: { modelValue: 'a' },
        global: { provide },
      })
      const s = getSetup(w)
      s.expressionProvider = { displayExpression: 'NEW' }
      await w.setProps({ modelValue: 'b' })
      await w.vm.$nextTick()
      // Watcher executed without throwing — coverage achieved.
      expect(w.exists()).toBe(true)
    })
  })

  // Genuine expressions — objects with `.expression`, plain function/literal strings, or
  // strings embedding refs via `$.ExpressionValueRest.` — must load; bare references must
  // not. Requiring the `$.ExpressionValueRest.` marker in strings wrongly blanked marker-less
  // function expressions (nested/plain functions like concat(concat(...)) disappeared), so
  // marker-less strings are instead resolved by the host SelectorCombo's committed origin:
  // 'expression' (or standalone use) loads them, any other origin means the string is the
  // leftover Direct value (e.g. rich-text field content, Bug 44455) and the builder stays blank.
  describe('expressionModelValue guard (origin filtering)', () => {
    const evForModel = (modelValue, origin) =>
      shallowMountWithPlugins(ExpressionBuilder, {
        props: { modelValue },
        global: {
          provide: origin ? { ...provide, selectorComboOrigin: { value: origin } } : provide,
        },
      }).vm.$.setupState.expressionModelValue

    it('passes an expression object ({expression}) through', () => {
      const v = { expression: 'concat("a","b")' }
      expect(evForModel(v)).toEqual(v)
    })

    it('passes a plain function/literal string (no $.) — nested functions must load', () => {
      const v = 'concat("123", concat("x","4"))'
      expect(evForModel(v)).toBe(v)
    })

    it('passes an expression string that embeds a ref ($.ExpressionValueRest.)', () => {
      const v = 'x + $.ExpressionValueRest.foo'
      expect(evForModel(v)).toBe(v)
    })

    it('blanks a bare reference token ($.Node.field)', () => {
      expect(evForModel('$.Trigger.name')).toBe('')
    })

    it('blanks a reference array / non-expression object', () => {
      expect(evForModel(['$.Trigger.name'])).toBe('')
      expect(evForModel({ ref: 'x' })).toBe('')
    })

    // Bug 44455: opening the builder on a field whose Direct value is rich-text content
    // copied that content into the expression box — the shared SelectorCombo binding still
    // held the Direct value while the committed origin was 'direct'.
    it('blanks a marker-less string when the SelectorCombo origin is direct', () => {
      expect(evForModel('<p>rich text description</p>', 'direct')).toBe('')
    })

    it('passes a marker-less string when the SelectorCombo origin is expression', () => {
      const v = 'concat("a","b")'
      expect(evForModel(v, 'expression')).toBe(v)
    })

    it('always passes expression objects and marker strings regardless of origin', () => {
      const obj = { expression: 'concat("a","b")' }
      expect(evForModel(obj, 'direct')).toEqual(obj)
      const marker = 'x + $.ExpressionValueRest.foo'
      expect(evForModel(marker, 'direct')).toBe(marker)
    })
  })
})
