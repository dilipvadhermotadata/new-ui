import { describe, it, expect, vi, beforeEach } from 'vitest'

vi.mock('@/composables/useI18n', () => ({
  useI18n: () => ({ t: (k) => k, tc: (k) => k, __t: (k) => k, __tc: (k) => k }),
}))
vi.mock('@/state/preference/helpers', () => ({
  usePreferenceComputed: () => ({ theme: { value: 'light_theme' } }),
}))

import { shallowMountWithPlugins } from '@/tests/helpers/mount-helper'
import WfNextNodeSelection from '../WfNextNodeSelection.vue'
import WfNodePicker from '../WfNodePicker.vue'
import WfNodeRow from '../WfNodeRow.vue'

const mount = (node, canvasContext) =>
  shallowMountWithPlugins(WfNextNodeSelection, {
    props: { node },
    global: { provide: { canvasContext } },
  })

describe('WfNextNodeSelection.vue', () => {
  it('renders one picker slot per outgoing label (if_else → 2)', () => {
    const w = mount({ id: 'n1', type: 'if_else' }, { connections: [], allNodes: [] })
    expect(w.findAllComponents(WfNodePicker)).toHaveLength(2)
  })

  it('shows the connected node for a filled slot and a picker for the empty one', () => {
    const w = mount(
      { id: 'n1', type: 'if_else' },
      {
        connections: [{ from: 'n1', to: 'n2', label: 'true' }],
        allNodes: [{ id: 'n2', type: 'action', title: 'Do X' }],
      }
    )
    // The filled slot renders a WfNodeRow with the connected node as its target.
    const rows = w.findAllComponents(WfNodeRow)
    expect(rows.some((r) => r.props('target')?.title === 'Do X')).toBe(true)
    // only the 'false' slot remains empty → one picker
    expect(w.findAllComponents(WfNodePicker)).toHaveLength(1)
  })

  it('emits add-node-after with the slot label + source node id', () => {
    const w = mount({ id: 'n1', type: 'if_else' }, { connections: [], allNodes: [] })
    const firstPicker = w.findAllComponents(WfNodePicker)[0]
    firstPicker.vm.$emit('node-selected', { action: 'create_entry', moduleName: 'request' })

    const emitted = w.emitted('add-node-after')
    expect(emitted).toBeTruthy()
    expect(emitted[0][0]).toMatchObject({ action: 'create_entry', connectionLabel: 'true' })
    expect(emitted[0][1]).toBe('n1')
  })

  it('lists EVERY next node when a trigger fans out, plus one "add another" slot', () => {
    const w = mount(
      { id: 't1', type: 'trigger' },
      {
        connections: [
          { from: 't1', to: 'a', label: '' },
          { from: 't1', to: 'b', label: '' },
        ],
        allNodes: [
          { id: 'a', type: 'action', title: 'A' },
          { id: 'b', type: 'action', title: 'B' },
        ],
      }
    )
    const targets = w.findAllComponents(WfNodeRow).map((r) => r.props('target')?.title)
    expect(targets).toEqual(expect.arrayContaining(['A', 'B'])) // both next nodes shown, not just the first
    expect(w.findAllComponents(WfNodePicker)).toHaveLength(1) // trailing add-another dropzone
  })

  it('caps a non-trigger single output: no add slot once it is connected', () => {
    const w = mount(
      { id: 'a1', type: 'action' },
      {
        connections: [{ from: 'a1', to: 'n2', label: '' }],
        allNodes: [{ id: 'n2', type: 'action', title: 'Next' }],
      }
    )
    expect(w.findAllComponents(WfNodeRow).some((r) => r.props('target')?.title === 'Next')).toBe(
      true
    )
    expect(w.findAllComponents(WfNodePicker)).toHaveLength(0)
  })
})

describe('WfNextNodeSelection.vue — "Add the next step" validation gate', () => {
  const open = vi.fn()
  // Renders the picker's trigger slot (shallowMount would stub it away) and hands
  // it a spy `open` so we can tell whether the picker would have opened.
  const PickerStub = {
    name: 'WfNodePicker',
    setup: () => ({ open }),
    template: '<div><slot name="trigger" :open="open" /></div>',
  }
  const mountWithGate = (beforeAddValidate) =>
    shallowMountWithPlugins(WfNextNodeSelection, {
      props: { node: { id: 'n1', type: 'if_else' }, beforeAddValidate },
      global: {
        provide: { canvasContext: { connections: [], allNodes: [] } },
        stubs: { WfNodePicker: PickerStub },
      },
    })
  const clickFirstAddRow = async (w) => {
    w.findAllComponents(WfNodeRow)[0].vm.$emit('activate')
    await new Promise((r) => setTimeout(r))
  }

  beforeEach(() => open.mockClear())

  it('runs beforeAddValidate and does NOT open the picker when it returns false', async () => {
    const gate = vi.fn().mockResolvedValue(false)
    const w = mountWithGate(gate)
    await clickFirstAddRow(w)
    expect(gate).toHaveBeenCalledTimes(1)
    expect(open).not.toHaveBeenCalled()
  })

  it('does NOT open the picker when beforeAddValidate rejects (FlotoForm invalid)', async () => {
    const gate = vi.fn().mockRejectedValue(new Error('invalid'))
    const w = mountWithGate(gate)
    await clickFirstAddRow(w)
    expect(gate).toHaveBeenCalledTimes(1)
    expect(open).not.toHaveBeenCalled()
  })

  it('opens the picker when beforeAddValidate passes', async () => {
    const gate = vi.fn().mockResolvedValue(true)
    const w = mountWithGate(gate)
    await clickFirstAddRow(w)
    expect(gate).toHaveBeenCalledTimes(1)
    expect(open).toHaveBeenCalledTimes(1)
  })

  it('opens the picker directly when no gate is supplied', async () => {
    const w = mountWithGate(null)
    await clickFirstAddRow(w)
    expect(open).toHaveBeenCalledTimes(1)
  })
})
