import { describe, it, expect, vi, beforeEach } from 'vitest'
import { mount } from '@vue/test-utils'

// Known return tuple for the path helpers: [path, labelX, labelY, offsetX, offsetY].
// Both helpers return the same tuple so these tests hold regardless of whether the
// source routes edges with smoothstep or bezier — we only assert the LABEL logic.
const PATH_TUPLE = ['M0,0 L1,1', 999, 888, 0, 0]

vi.mock('@vue-flow/core', () => ({
  BaseEdge: { name: 'BaseEdge', template: '<path />' },
  EdgeLabelRenderer: { name: 'EdgeLabelRenderer', template: '<div><slot /></div>' },
  getBezierPath: vi.fn(() => PATH_TUPLE),
  getSmoothStepPath: vi.fn(() => PATH_TUPLE),
  Position: { Right: 'right', Left: 'left' },
  useVueFlow: () => ({ onEdgeMouseEnter: vi.fn(), onEdgeMouseLeave: vi.fn() }),
}))
vi.mock('@/composables/useI18n', () => ({ useI18n: () => ({ t: (k) => k }) }))
vi.mock('../new-ui/WfNodePicker.vue', () => ({
  default: { name: 'WorkflowNodePicker', template: '<div class="stub-WorkflowNodePicker" />' },
}))
vi.mock('../new-ui/tokens', () => ({ getPortColor: vi.fn(() => '#123456') }))

import WorkflowEdge from '../WorkflowEdge.vue'

// Mirrors LABEL_SOURCE_OFFSET in WorkflowEdge.vue. The pill is left-anchored
// (translate(0, -50%)) when labeled, so this is the gap from the port, not a centre.
const LABEL_SOURCE_OFFSET = 16

const baseProps = {
  id: 'e1',
  sourceX: 100,
  sourceY: 50,
  targetX: 400,
  targetY: 260,
  sourcePosition: 'right',
  targetPosition: 'left',
}

function mountEdge(extra = {}) {
  return mount(WorkflowEdge, { props: { ...baseProps, ...extra } })
}

// labelX/labelY/isLabeled live in <script setup> without defineExpose, so read them
// through the (proxyRefs-unwrapped) setupState.
function state(wrapper) {
  return wrapper.vm.$.setupState
}

describe('WorkflowEdge — label positioning', () => {
  beforeEach(() => vi.clearAllMocks())

  it('marks an edge that carries a data.label as labeled', () => {
    expect(state(mountEdge({ data: { label: 'Branch 1' } })).isLabeled).toBe(true)
  })

  it('anchors a labeled pill to the source port — fixed column at the port Y', () => {
    const s = state(mountEdge({ data: { label: 'Branch 1' } }))
    expect(s.labelX).toBe(baseProps.sourceX + LABEL_SOURCE_OFFSET)
    expect(s.labelY).toBe(baseProps.sourceY)
  })

  it('keeps an UNLABELED edge label at the path midpoint (hover-delete stays centered)', () => {
    const s = state(mountEdge({ data: null }))
    expect(s.isLabeled).toBe(false)
    expect(s.labelX).toBe(PATH_TUPLE[1])
    expect(s.labelY).toBe(PATH_TUPLE[2])
  })

  it('treats data present but WITHOUT a label as unlabeled (midpoint)', () => {
    const s = state(mountEdge({ data: {} }))
    expect(s.isLabeled).toBe(false)
    expect(s.labelX).toBe(PATH_TUPLE[1])
    expect(s.labelY).toBe(PATH_TUPLE[2])
  })

  it('re-anchors the pill when the source port moves', () => {
    const wrapper = mountEdge({ data: { label: 'Is True' }, sourceX: 200, sourceY: 300 })
    const s = state(wrapper)
    expect(s.labelX).toBe(200 + LABEL_SOURCE_OFFSET)
    expect(s.labelY).toBe(300)
  })
})
