import { describe, it, expect, vi, beforeEach } from 'vitest'
import { mount } from '@vue/test-utils'
import { nextTick } from 'vue'

vi.mock('@/composables/useI18n', () => ({
  useI18n: () => ({ t: (k) => k, tc: (k) => k }),
}))

// The live preview mounts a real canvas; stub it so the drawer's own logic is
// what is under test.
vi.mock('@vue-flow/core', () => ({
  VueFlow: { name: 'VueFlow', props: ['nodes', 'edges'], template: '<div class="stub-VueFlow" />' },
  BaseEdge: { name: 'BaseEdge', template: '<path />' },
  Handle: { name: 'Handle', template: '<div />' },
  Position: { Top: 'top', Bottom: 'bottom', Left: 'left', Right: 'right' },
}))
vi.mock('../relationship-node.vue', () => ({
  default: { name: 'RelationshipNode', template: '<div />' },
}))
vi.mock('../relationship-edge.vue', () => ({
  default: { name: 'RelationshipEdge', template: '<path />' },
}))

import RelationshipSettings from '../relationship-settings.vue'
import { GRAPH_CONFIG_DEFAULTS } from '../graph-config.js'

const STUBS = {
  MTooltip: {
    name: 'MTooltip',
    template: '<div><slot name="trigger" /><slot /></div>',
  },
  MDrawer: {
    name: 'MDrawer',
    props: ['open'],
    template: '<div class="stub-MDrawer"><slot /><slot name="footer" /></div>',
  },
  MButton: { name: 'MButton', template: '<button><slot /></button>' },
  MIcon: { name: 'MIcon', template: '<i />' },
  MSwitch: { name: 'MSwitch', props: ['checked'], template: '<input type="checkbox" />' },
}

const SOURCE = { id: 1, model: 'cmdb', name: 'CI-1', displayName: 'Centre' }
const TREE = [
  {
    id: 11,
    resourceId: 2,
    model: 'asset_hardware',
    name: 'AST-1',
    displayName: 'Node 1',
    relation: 'Depends On',
    children: [],
  },
]

const mountSettings = (props = {}) =>
  mount(RelationshipSettings, {
    props: { modelValue: { ...GRAPH_CONFIG_DEFAULTS }, source: SOURCE, tree: TREE, ...props },
    global: { stubs: STUBS },
  })

const openDrawer = async (props = {}) => {
  const w = mountSettings(props)
  w.vm.$.setupState.openDrawer()
  await nextTick()
  return w
}

describe('RelationshipSettings', () => {
  beforeEach(() => vi.clearAllMocks())

  it('renders without errors', () => {
    expect(mountSettings().exists()).toBe(true)
  })

  it('has the expected component name', () => {
    expect(RelationshipSettings.name).toBe('RelationshipSettings')
  })

  it('starts closed', () => {
    expect(mountSettings().vm.$.setupState.open).toBe(false)
  })

  describe('openDrawer', () => {
    it('opens the drawer', async () => {
      expect((await openDrawer()).vm.$.setupState.open).toBe(true)
    })

    it('seeds the draft from the current value', async () => {
      const w = await openDrawer({
        modelValue: { ...GRAPH_CONFIG_DEFAULTS, gravity: 0.5, locked: false },
      })
      expect(w.vm.$.setupState.draft.gravity).toBe(0.5)
      expect(w.vm.$.setupState.draft.locked).toBe(false)
    })

    it('fills gaps in a partial value from the defaults', async () => {
      const w = await openDrawer({ modelValue: { gravity: 0.5 } })
      expect(w.vm.$.setupState.draft.labelWidth).toBe(GRAPH_CONFIG_DEFAULTS.labelWidth)
    })

    it('re-seeds from the prop on every open, discarding an abandoned draft', async () => {
      const w = await openDrawer()
      const s = w.vm.$.setupState
      s.draft.gravity = 0.9
      s.open = false
      await nextTick()
      s.openDrawer()
      await nextTick()
      expect(s.draft.gravity).toBe(GRAPH_CONFIG_DEFAULTS.gravity)
    })
  })

  describe('reset', () => {
    it('restores every default', async () => {
      const w = await openDrawer({ modelValue: { ...GRAPH_CONFIG_DEFAULTS, gravity: 0.5 } })
      const s = w.vm.$.setupState
      s.reset()
      expect({ ...s.draft }).toEqual({ ...GRAPH_CONFIG_DEFAULTS })
    })

    it('does not emit on its own — Apply still has to be pressed', async () => {
      const w = await openDrawer()
      w.vm.$.setupState.reset()
      await nextTick()
      expect(w.emitted('update:modelValue')).toBeFalsy()
    })

    it('leaves the drawer open', async () => {
      const w = await openDrawer()
      w.vm.$.setupState.reset()
      expect(w.vm.$.setupState.open).toBe(true)
    })
  })

  describe('apply', () => {
    it('emits the draft and closes', async () => {
      const w = await openDrawer()
      const s = w.vm.$.setupState
      s.draft.gravity = 0.4
      s.apply()
      await nextTick()
      expect(w.emitted('update:modelValue')[0][0].gravity).toBe(0.4)
      expect(s.open).toBe(false)
    })

    it('carries the lock flag as a boolean', async () => {
      const w = await openDrawer()
      const s = w.vm.$.setupState
      s.draft.locked = false
      s.apply()
      expect(w.emitted('update:modelValue')[0][0].locked).toBe(false)
    })

    it('emits every configured key', async () => {
      const w = await openDrawer()
      w.vm.$.setupState.apply()
      expect(Object.keys(w.emitted('update:modelValue')[0][0]).sort()).toEqual(
        Object.keys(GRAPH_CONFIG_DEFAULTS).sort()
      )
    })

    // A slider is bounded, but the paired number input is free text — clamping
    // is what stops a typed value from breaking the layout.
    it.each([
      ['gravity', 99, 0.9],
      ['gravity', -5, 0.02],
      ['nodeDistance', 5000, 200],
      ['nodeDistance', -10, 0],
      ['repulsion', 50, 5],
      ['minZoom', 0.001, 0.05],
      ['maxZoom', 99, 5],
      ['labelWidth', 1, 20],
    ])('clamps %s = %s to %s', async (key, input, expected) => {
      const w = await openDrawer()
      const s = w.vm.$.setupState
      s.draft[key] = input
      s.apply()
      expect(w.emitted('update:modelValue')[0][0][key]).toBe(expected)
    })

    it('leaves an in-range value untouched', async () => {
      const w = await openDrawer()
      const s = w.vm.$.setupState
      s.draft.gravity = 0.5
      s.apply()
      expect(w.emitted('update:modelValue')[0][0].gravity).toBe(0.5)
    })

    it('keeps decimals off the slider step, so a typed 155.11 is not rounded', async () => {
      const w = await openDrawer()
      const s = w.vm.$.setupState
      s.draft.nodeDistance = 155.11
      s.draft.labelWidth = 260.11
      s.apply()
      const sent = w.emitted('update:modelValue')[0][0]
      expect(sent.nodeDistance).toBe(155.11)
      expect(sent.labelWidth).toBe(260.11)
    })

    // v-model.number yields NaN for a cleared input.
    it.each([
      ['NaN', NaN],
      ['an empty string', ''],
      ['undefined', undefined],
      ['null', null],
    ])('falls back to the default when a field is %s', async (_label, bad) => {
      const w = await openDrawer()
      const s = w.vm.$.setupState
      s.draft.gravity = bad
      s.apply()
      expect(w.emitted('update:modelValue')[0][0].gravity).toBe(GRAPH_CONFIG_DEFAULTS.gravity)
    })
  })

  describe('preview', () => {
    // v-if, not v-show: a second mounted canvas would duplicate every node in
    // the DOM even while the drawer is shut.
    it('does not mount a canvas while closed', () => {
      expect(mountSettings().find('.stub-VueFlow').exists()).toBe(false)
    })

    it('mounts the canvas once opened', async () => {
      expect((await openDrawer()).find('.stub-VueFlow').exists()).toBe(true)
    })

    it('lays out the centre plus its direct children', async () => {
      const w = await openDrawer()
      expect(w.vm.$.setupState.previewGraph.nodes).toHaveLength(2)
    })

    it('relays out when a draft slider moves', async () => {
      const w = await openDrawer()
      const s = w.vm.$.setupState
      const before = s.previewGraph.nodes.map((n) => ({ ...n.position }))
      s.draft.nodeDistance = 200
      await nextTick()
      expect(s.previewGraph.nodes.map((n) => ({ ...n.position }))).not.toEqual(before)
    })

    it('survives an empty tree', async () => {
      const w = await openDrawer({ tree: [] })
      expect(w.vm.$.setupState.previewGraph.nodes).toHaveLength(1)
    })
  })
})

// The shared stubs render default slots only and emit nothing, so the form
// controls' v-model wiring is unreachable without these slot-aware ones.
describe('RelationshipSettings — drawer form wiring', () => {
  const FORM_STUBS = {
    ...STUBS,
    MButton: {
      name: 'MButton',
      emits: ['click'],
      template: '<button @click="$emit(\'click\')"><slot /></button>',
    },
    MSwitch: {
      name: 'MSwitch',
      props: ['checked'],
      emits: ['change'],
      template:
        '<input class="stub-switch" type="checkbox" :checked="checked" @change="$emit(\'change\', $event.target.checked)" />',
    },
    FlotoForm: {
      name: 'FlotoForm',
      emits: ['submit'],
      methods: {
        submit() {
          this.$emit('submit')
        },
      },
      template: '<form><slot /><slot name="submit" /></form>',
    },
    FlotoFormItem: {
      name: 'FlotoFormItem',
      props: ['modelValue', 'validationLabel'],
      emits: ['update:modelValue'],
      template:
        '<div class="stub-item" :data-label="validationLabel"><div class="stub-label"><slot name="label" /></div><slot /></div>',
    },
    MSlider: {
      name: 'MSlider',
      props: ['modelValue', 'min', 'max'],
      emits: ['update:modelValue'],
      template: '<div class="stub-slider" />',
    },
    MInputNumber: {
      name: 'MInputNumber',
      props: ['modelValue'],
      emits: ['update:modelValue'],
      template: '<div class="stub-number" />',
    },
  }

  const openForm = async (props = {}) => {
    const w = mount(RelationshipSettings, {
      props: { modelValue: { ...GRAPH_CONFIG_DEFAULTS }, source: SOURCE, tree: TREE, ...props },
      global: { stubs: FORM_STUBS },
    })
    w.vm.$.setupState.openDrawer()
    await nextTick()
    return w
  }

  const applied = (w) => w.emitted('update:modelValue')[0][0]
  const buttonByText = (w, text) => w.findAll('button').find((b) => b.text() === text)

  it('applies a lock toggled on the switch', async () => {
    const w = await openForm()
    await w.find('.stub-switch').setValue(false)
    await buttonByText(w, 'apply').trigger('click')
    expect(applied(w).locked).toBe(false)
  })

  it('applies a lock change committed through the form item (validation model)', async () => {
    const w = await openForm()
    w.findAllComponents({ name: 'FlotoFormItem' })[0].vm.$emit('update:modelValue', false)
    await nextTick()
    await buttonByText(w, 'apply').trigger('click')
    expect(applied(w).locked).toBe(false)
  })

  it('renders one labelled field per setting, each with its hint', async () => {
    const w = await openForm()
    const items = w.findAll('.stub-item').slice(1)
    expect(items.length).toBeGreaterThan(0)
    expect(w.findAll('.stub-slider')).toHaveLength(items.length)
    expect(w.findAll('.stub-number')).toHaveLength(items.length)
    items.forEach((item) => {
      expect(item.find('.stub-label label').text()).toBe(item.attributes('data-label'))
      expect(item.find('.stub-label').text()).toContain('_hint')
    })
  })

  it('writes the slider, number input and form item values into the draft', async () => {
    const w = await openForm()
    const draft = w.vm.$.setupState.draft
    const slider = w.findComponent({ name: 'MSlider' })
    const number = w.findComponent({ name: 'MInputNumber' })
    const item = w.findAllComponents({ name: 'FlotoFormItem' })[1]
    expect(slider.props('modelValue')).toBe(GRAPH_CONFIG_DEFAULTS.nodeDistance)

    slider.vm.$emit('update:modelValue', 120)
    await nextTick()
    expect(draft.nodeDistance).toBe(120)
    expect(number.props('modelValue')).toBe(120)

    number.vm.$emit('update:modelValue', 130)
    await nextTick()
    expect(draft.nodeDistance).toBe(130)
    expect(slider.props('modelValue')).toBe(130)

    item.vm.$emit('update:modelValue', 140)
    await nextTick()
    expect(draft.nodeDistance).toBe(140)
  })

  it('resets to defaults from the footer button', async () => {
    const w = await openForm({ modelValue: { ...GRAPH_CONFIG_DEFAULTS, gravity: 0.5 } })
    await buttonByText(w, 'reset_to_defaults').trigger('click')
    expect(w.vm.$.setupState.draft.gravity).toBe(GRAPH_CONFIG_DEFAULTS.gravity)
  })
})
