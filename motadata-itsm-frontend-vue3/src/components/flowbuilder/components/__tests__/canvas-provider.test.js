import { describe, it, expect, vi, beforeEach } from 'vitest'
import { mount, shallowMount, flushPromises } from '@vue/test-utils'
import { ref, reactive, nextTick } from 'vue'

// Mock external dependencies before importing component
vi.mock('@/utils/id', () => ({
  generateId: vi.fn(() => 'mock-guid'),
}))
vi.mock('d3-hierarchy', () => ({
  hierarchy: vi.fn((data) => {
    const node = {
      data,
      dx: 0,
      dy: 0,
      x: 0,
      y: 0,
      each: vi.fn((cb) => cb(node)),
      links: vi.fn(() => []),
    }
    return node
  }),
  tree: vi.fn(() => {
    const treeLayout = vi.fn((root) => ({
      each: vi.fn((cb) => cb({ data: root.data, x: 0, y: 0 })),
      links: vi.fn(() => []),
    }))
    treeLayout.nodeSize = vi.fn(() => treeLayout)
    return treeLayout
  }),
}))
vi.mock('@/data/recursive', () => ({
  buildHierarchy: vi.fn((list) => [{ id: -1, name: 'Start', children: [] }]),
  findValueObject: vi.fn(),
}))
vi.mock('@/modules/it-infrastructure/api/ai-bot-api', () => ({
  searchBrainsApi: vi.fn(() => Promise.resolve({ items: [] })),
  createBrainApi: vi.fn(() => Promise.resolve({ id: 1, parentId: -1 })),
  updateBrainApi: vi.fn(() => Promise.resolve({})),
  deleteBrainApi: vi.fn(() => Promise.resolve()),
}))
vi.mock('@/data/ai-bot', () => ({
  brainTypeConstants: {
    USER_TEXT: 'user_text',
    USER_DATE: 'user_date',
    USER_STATIC_CHOICE: 'user_static_choice',
    USER_REF_CHOICE: 'user_ref_choice',
    BOT_TEXT: 'bot_text',
    BOT_BUTTON: 'bot_button',
    BOT_MULTIFLOW: 'bot_multiflow',
    UTILITY_ACTION: 'utility_action',
    UTILITY_DECISION: 'utility_decision',
    UTILITY_GOTO: 'utility_goto',
    UTILITY_CHAT_FLOW: 'utility_chat_flow',
    PLUGIN_UTILITY: 'plugin_utility',
    SEARCH_UTILITY: 'search_utility',
    UTILITY_TRANSFER_TO_TECHNICIAN: 'transfer_to_technician',
  },
  allowedMultipleChildBrains: ['bot_multiflow', 'utility_decision'],
}))
vi.mock('../../utils', () => ({
  brainConfig: {
    WIDTH: 200,
    HEIGHT: 100,
    HORIZONTAL_SPACE: 50,
    VERTICAL_SPACE: 50,
  },
  START_BRAIN: { id: -1, name: 'Start', type: 'start', parentId: null, guid: 'start-guid' },
}))
vi.mock('@/composables/useI18n', () => ({
  useI18n: vi.fn(() => ({
    t: (key) => key,
    tc: (key) => key,
  })),
}))
vi.mock('hammerjs', () => {
  function Hammer() {
    return {
      get: vi.fn(() => ({ set: vi.fn() })),
      on: vi.fn(),
      off: vi.fn(),
      destroy: vi.fn(),
    }
  }
  Hammer.DIRECTION_ALL = 30
  Hammer.DIRECTION_VERTICAL = 24
  return { default: Hammer }
})
vi.mock('lodash/cloneDeep', () => ({
  default: vi.fn((obj) => JSON.parse(JSON.stringify(obj))),
}))
vi.mock('lodash/findIndex', () => ({
  default: vi.fn((arr, predicate) => {
    const key = Object.keys(predicate)[0]
    return arr.findIndex((item) => item[key] === predicate[key])
  }),
}))

import CanvasProvider from '../canvas-provider.vue'
import {
  searchBrainsApi,
  createBrainApi,
  updateBrainApi,
  deleteBrainApi,
} from '@/modules/it-infrastructure/api/ai-bot-api'

describe('CanvasProvider', () => {
  let wrapper, canvasContext

  beforeEach(() => {
    vi.clearAllMocks()
    searchBrainsApi.mockResolvedValue({ items: [] })

    wrapper = mount(CanvasProvider, {
      props: { flowId: 1 },
      slots: { default: '<div class="test-slot" />' },
    })

    // Access the provided context via the component's setup
    // The canvasContext is provided, so we can test its methods through children
  })

  it('renders slot content', () => {
    expect(wrapper.find('.test-slot').exists()).toBe(true)
  })

  it('calls searchBrainsApi on mount', () => {
    expect(searchBrainsApi).toHaveBeenCalledWith(1)
  })

  it('provides canvasContext to children', async () => {
    let ctx = null
    const ChildComponent = {
      template: '<div />',
      setup() {
        const { inject } = require('vue')
        ctx = inject('canvasContext')
        return {}
      },
    }

    const parentWrapper = mount(CanvasProvider, {
      props: { flowId: 1 },
      slots: {
        default: { render: () => require('vue').h(ChildComponent) },
      },
    })
    await nextTick()

    expect(ctx).not.toBeNull()
    expect(ctx.canvasScale).toBe(1)
    expect(typeof ctx.onWheel).toBe('function')
    expect(typeof ctx.dropBrain).toBe('function')
    expect(typeof ctx.setCurrentActiveBrain).toBe('function')
    expect(typeof ctx.cancelAddingBrain).toBe('function')
    expect(typeof ctx.clearCurrentActiveBrain).toBe('function')
    expect(typeof ctx.setCanvasLayoutWidth).toBe('function')
    expect(typeof ctx.updateSliderDeltaY).toBe('function')
    expect(typeof ctx.updateLastSliderDeltaY).toBe('function')
    expect(typeof ctx.calculationBasedOnDelta).toBe('function')
    expect(typeof ctx.calculationPanBasedOnValue).toBe('function')
    expect(typeof ctx.setDragingControl).toBe('function')
    expect(typeof ctx.removeFlowBrain).toBe('function')
    expect(typeof ctx.convertCurrentActiveBrainToField).toBe('function')
  })

  describe('canvasContext methods via child injection', () => {
    let ctx

    beforeEach(async () => {
      const ChildComponent = {
        template: '<div />',
        setup() {
          const { inject } = require('vue')
          ctx = inject('canvasContext')
          return {}
        },
      }
      mount(CanvasProvider, {
        props: { flowId: 1 },
        slots: {
          default: { render: () => require('vue').h(ChildComponent) },
        },
      })
      await nextTick()
    })

    it('setCanvasLayoutWidth updates canvasWidth', () => {
      ctx.setCanvasLayoutWidth(800)
      // canvasCenterPoint = 800/2 - 200 = 200
      // canvasDeltaX includes center point
      expect(ctx.canvasDeltaX).toBe(200)
    })

    it('dragStart sets isDragging', () => {
      expect(ctx.isDragging).toBe(false)
      ctx.dragStart()
      expect(ctx.isDragging).toBe(true)
    })

    it('setDragingControl sets drag control', () => {
      const event = { clientX: 0 }
      const control = { type: 'user_text' }
      ctx.setDragingControl(event, control)
      expect(ctx.dragingControl).toEqual({ event, control })
    })

    it('setCurrentActiveBrain and clearCurrentActiveBrain', () => {
      const brain = { id: 1, name: 'Test', type: 'user_text' }
      ctx.setCurrentActiveBrain(brain)
      expect(ctx.currentActiveBrain).toEqual(brain)

      ctx.clearCurrentActiveBrain()
      expect(ctx.currentActiveBrain).toBeNull()
    })

    it('calculationPanBasedOnValue moves canvas delta', () => {
      const initialX = ctx.transform.canvasDeltaX
      const initialY = ctx.transform.canvasDeltaY

      ctx.calculationPanBasedOnValue(1, 0)
      expect(ctx.transform.canvasDeltaX).toBe(initialX + 20)

      ctx.calculationPanBasedOnValue(-1, 0)
      expect(ctx.transform.canvasDeltaX).toBe(initialX)

      ctx.calculationPanBasedOnValue(0, 1)
      expect(ctx.transform.canvasDeltaY).toBe(initialY + 20)

      ctx.calculationPanBasedOnValue(0, -1)
      expect(ctx.transform.canvasDeltaY).toBe(initialY)
    })

    it('calculationBasedOnDelta zooms in', () => {
      const initialScale = ctx.canvasScale
      ctx.calculationBasedOnDelta(1)
      expect(ctx.canvasScale).toBeGreaterThan(initialScale)
    })

    it('calculationBasedOnDelta zooms out', () => {
      const initialScale = ctx.canvasScale
      ctx.calculationBasedOnDelta(-1)
      expect(ctx.canvasScale).toBeLessThan(initialScale)
    })

    it('calculationBasedOnDelta does nothing for null', () => {
      const initialScale = ctx.canvasScale
      ctx.calculationBasedOnDelta(null)
      expect(ctx.canvasScale).toBe(initialScale)
    })

    it('calculationBasedOnDelta respects MAX_SCALE', () => {
      // Zoom in many times
      for (let i = 0; i < 100; i++) {
        ctx.calculationBasedOnDelta(1)
      }
      expect(ctx.canvasScale).toBeLessThanOrEqual(5)
    })

    it('calculationBasedOnDelta respects MIN_SCALE', () => {
      // Zoom out many times
      for (let i = 0; i < 100; i++) {
        ctx.calculationBasedOnDelta(-1)
      }
      expect(ctx.canvasScale).toBeGreaterThanOrEqual(0.25)
    })

    it('onWheel handles wheelDelta', () => {
      const initialScale = ctx.canvasScale
      ctx.onWheel({ wheelDelta: 120 })
      expect(ctx.canvasScale).toBeGreaterThan(initialScale)
    })

    it('onWheel handles detail (Firefox)', () => {
      const initialScale = ctx.canvasScale
      ctx.onWheel({ detail: -6 })
      expect(ctx.canvasScale).toBeGreaterThan(initialScale)
    })

    it('updateSliderDeltaY updates scale and slider delta', () => {
      ctx.updateSliderDeltaY(50)
      expect(ctx.sliderDeltaY).toBe(50)
      // scale = (88 - 50) * 0.05 = 1.9
      expect(ctx.canvasScale).toBeCloseTo(1.9)
    })

    it('updateSliderDeltaY does not update scale beyond limits', () => {
      ctx.updateSliderDeltaY(0) // scale = 88 * 0.05 = 4.4
      expect(ctx.canvasScale).toBeCloseTo(4.4)

      ctx.updateSliderDeltaY(88) // scale = 0 * 0.05 = 0 < MIN_SCALE
      expect(ctx.canvasScale).toBeCloseTo(4.4) // unchanged
    })

    it('updateLastSliderDeltaY updates lastSliderDeltaY', () => {
      ctx.updateLastSliderDeltaY(42)
      expect(ctx.lastSliderDeltaY).toBe(42)
    })

    it('dropBrain adds brain to available brains', () => {
      const parentBrain = {
        data: { id: -1, type: 'start' },
        children: null,
      }
      const control = {
        type: 'user_text',
        title: 'User Text',
      }
      ctx.dropBrain(control, parentBrain)
      expect(ctx.currentActiveBrain).toBeDefined()
      expect(ctx.currentActiveBrain.name).toBe('New User Text')
    })

    it('dropBrain handles parent with existing single child for non-multiflow', () => {
      const parentBrain = {
        data: { id: -1, type: 'start' },
        children: [{ data: { id: 5 } }],
      }
      const control = { type: 'user_text', title: 'User Text' }
      ctx.dropBrain(control, parentBrain)
      expect(ctx.currentActiveBrain.childId).toBe(5)
    })

    it('cancelAddingBrain removes unsaved brain (string id)', () => {
      // First set a brain with string id (new, unsaved)
      const brain = {
        id: 'new-string-id',
        name: 'Test',
        guid: 'g1',
        type: 'user_text',
        guiParentId: -1,
      }
      ctx.setCurrentActiveBrain(brain)
      ctx.cancelAddingBrain()
      expect(ctx.currentActiveBrain).toBeNull()
    })

    it('cancelAddingBrain updates existing brain (numeric id)', () => {
      const brain = { id: 1, name: 'Existing', guid: 'g1', type: 'user_text' }
      ctx.setCurrentActiveBrain(brain)
      ctx.cancelAddingBrain()
      expect(ctx.currentActiveBrain).toBeNull()
    })

    it('brainLinks returns computed link points', () => {
      expect(Array.isArray(ctx.brainLinks)).toBe(true)
    })

    it('onMouseDown sets isDragging true', () => {
      const mockElement = document.createElement('div')
      ctx.onMouseDown(mockElement)
      expect(ctx.isDragging).toBe(true)
    })

    it('onMouseUp sets isDragging false and saves last deltas', () => {
      ctx.dragStart()
      expect(ctx.isDragging).toBe(true)
      ctx.onMouseUp()
      expect(ctx.isDragging).toBe(false)
    })

    it('convertCurrentActiveBrainToField rejects for decision without conditions', async () => {
      const brain = {
        id: 'new-id',
        name: 'Decision',
        type: 'utility_decision',
        qualifications: { groups: [], operators: [] },
        guid: 'g1',
      }
      ctx.setCurrentActiveBrain(brain)
      await expect(ctx.convertCurrentActiveBrainToField()).rejects.toBeDefined()
    })

    it('convertCurrentActiveBrainToField creates brain for new string id', async () => {
      createBrainApi.mockResolvedValue({ id: 10, parentId: -1, type: 'user_text' })
      const brain = {
        id: 'new-string-id',
        name: 'New Brain',
        type: 'user_text',
        guid: 'g1',
      }
      ctx.setCurrentActiveBrain(brain)
      await ctx.convertCurrentActiveBrainToField()
      expect(createBrainApi).toHaveBeenCalled()
    })

    it('removeFlowBrain removes brain and syncs to server', async () => {
      deleteBrainApi.mockResolvedValue()
      const brain = { data: { id: 1, guid: 'g1' } }
      await ctx.removeFlowBrain(brain)
      expect(deleteBrainApi).toHaveBeenCalledWith(1)
    })

    it('removeFlowBrain without sync updates parentIds', async () => {
      // Remount so availableBrains carries a child to reparent.
      const brain = { guid: 'g-remove', id: 'str-id', guiParentId: -1, parentId: -1 }
      searchBrainsApi.mockResolvedValue({
        items: [brain, { guid: 'g-child', id: 'c1', parentId: 'str-id' }],
      })
      const ChildComponent = {
        template: '<div />',
        setup() {
          ctx = require('vue').inject('canvasContext')
          return {}
        },
      }
      mount(CanvasProvider, {
        props: { flowId: 1 },
        slots: { default: { render: () => require('vue').h(ChildComponent) } },
      })
      await flushPromises()

      ctx.setCurrentActiveBrain(brain)
      ctx.removeFlowBrain(brain, false)

      expect(ctx.availableBrains.find((b) => b.guid === 'g-remove')).toBeUndefined()
      // The orphaned child inherits the removed brain's gui parent.
      expect(ctx.availableBrains.find((b) => b.guid === 'g-child').parentId).toBe(-1)
      expect(deleteBrainApi).not.toHaveBeenCalled()
    })

    it('dropBrain sets dateInputType for USER_DATE', () => {
      const parentBrain = { data: { id: -1, type: 'start' }, children: null }
      const control = { type: 'user_date', title: 'Date' }
      ctx.dropBrain(control, parentBrain)
      expect(ctx.currentActiveBrain.dateInputType).toBe('date')
    })

    it('dropBrain sets qualifications for UTILITY_DECISION', () => {
      const parentBrain = { data: { id: -1, type: 'start' }, children: null }
      const control = { type: 'utility_decision', title: 'Decision' }
      ctx.dropBrain(control, parentBrain)
      expect(ctx.currentActiveBrain.qualifications).toEqual({ groups: [], operators: [] })
    })

    it('dropBrain sets noDataMessage for PLUGIN_UTILITY', () => {
      const parentBrain = { data: { id: -1, type: 'start' }, children: null }
      const control = { type: 'plugin_utility', title: 'Plugin' }
      ctx.dropBrain(control, parentBrain)
      expect(ctx.currentActiveBrain.noDataMessage).toBe('No Record Found')
    })

    it('dropBrain sets noDataMessage for SEARCH_UTILITY', () => {
      const parentBrain = { data: { id: -1, type: 'start' }, children: null }
      const control = { type: 'search_utility', title: 'Search' }
      ctx.dropBrain(control, parentBrain)
      expect(ctx.currentActiveBrain.noDataMessage).toBe('No Record Found')
      expect(ctx.currentActiveBrain.qualifications).toEqual({ groups: [], operators: [] })
    })
  })
})
