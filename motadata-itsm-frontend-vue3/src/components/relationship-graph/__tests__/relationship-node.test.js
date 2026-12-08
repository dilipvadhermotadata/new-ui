import { describe, it, expect, vi, beforeEach } from 'vitest'
import { mount, flushPromises } from '@vue/test-utils'
import { ref } from 'vue'

vi.mock('@/composables/useI18n', () => ({
  useI18n: () => ({ t: (k) => k, tc: (k) => k }),
}))

const viewport = ref({ zoom: 1, x: 0, y: 0 })
vi.mock('@vue-flow/core', () => ({
  Handle: { name: 'Handle', props: ['type', 'position'], template: '<div class="handle" />' },
  Position: { Top: 'top', Bottom: 'bottom', Left: 'left', Right: 'right' },
  useVueFlow: () => ({ viewport }),
}))

vi.mock('@components/custom-icon/custom-icon.vue', () => ({
  default: { name: 'CustomIcon', props: ['name', 'size'], template: '<i class="custom-icon" />' },
}))

import RelationshipNode from '../relationship-node.vue'
import {
  RELATIONSHIP_ADD_RELATION,
  RELATIONSHIP_MODEL_COLOURS,
  RELATIONSHIP_NODE_DETAILS,
  RELATIONSHIP_NODE_TYPES,
  RELATIONSHIP_OPEN_NODE,
} from '../graph-config.js'
import { NODE_DEFAULT_COLOUR } from '../radial-layout.js'

// The component is taxonomy-free; the palette arrives via provide, as from a host.
const MODEL_COLOURS = { asset_hardware: 'var(--relationship-node-asset)' }

const STUBS = {
  MTooltip: { name: 'MTooltip', template: '<div><slot name="trigger" /><slot /></div>' },
  MIcon: { name: 'MIcon', props: ['name', 'size'], template: '<i class="m-icon" />' },
  FlotoDot: { name: 'FlotoDot', props: ['bg', 'size'], template: '<i class="dot" />' },
  MButton: {
    name: 'MButton',
    template: '<button @click="$emit(\'click\', $event)"><slot /></button>',
  },
  FlotoUserDrawer: {
    name: 'FlotoUserDrawer',
    props: ['userId'],
    template: '<span class="user" />',
  },
}

const DATA = {
  isCentre: false,
  isTree: false,
  label: 'Node 1',
  subLabel: 'AST-1',
  count: 0,
  expanded: false,
  model: 'asset_hardware',
  resourceId: 2,
}

const mountNode = (data = {}, { addRelation, openNode, nodeTypes, nodeDetails } = {}) =>
  mount(RelationshipNode, {
    props: { id: 'asset_hardware:2', data: { ...DATA, ...data } },
    global: {
      stubs: STUBS,
      provide: {
        [RELATIONSHIP_MODEL_COLOURS]: { value: MODEL_COLOURS },
        ...(addRelation ? { [RELATIONSHIP_ADD_RELATION]: addRelation } : {}),
        ...(openNode ? { [RELATIONSHIP_OPEN_NODE]: openNode } : {}),
        ...(nodeTypes ? { [RELATIONSHIP_NODE_TYPES]: { value: nodeTypes } } : {}),
        ...(nodeDetails ? { [RELATIONSHIP_NODE_DETAILS]: { value: nodeDetails } } : {}),
      },
    },
  })

describe('RelationshipNode', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    viewport.value = { zoom: 1, x: 0, y: 0 }
  })

  it('renders without errors', () => {
    expect(mountNode().exists()).toBe(true)
  })

  it('has the expected component name', () => {
    expect(RelationshipNode.name).toBe('RelationshipNode')
  })

  it('renders the label', () => {
    expect(mountNode().find('.relationship-node__label').text()).toBe('Node 1')
  })

  describe('centre vs child', () => {
    it('marks the centre node', () => {
      expect(mountNode({ isCentre: true }).classes()).toContain('relationship-node--centre')
    })

    it('does not mark a child node', () => {
      expect(mountNode().classes()).not.toContain('relationship-node--centre')
    })

    it('shows the sub-label on the centre only', () => {
      expect(mountNode({ isCentre: true }).find('.relationship-node__sub').exists()).toBe(true)
      expect(mountNode().find('.relationship-node__sub').exists()).toBe(false)
    })

    it('omits the sub-label when the centre has none', () => {
      expect(
        mountNode({ isCentre: true, subLabel: '' }).find('.relationship-node__sub').exists()
      ).toBe(false)
    })

    it('dims a node the filter or hover excluded', () => {
      expect(mountNode({ dimmed: true }).classes()).toContain('relationship-node--dim')
      expect(mountNode({ dimmed: false }).classes()).not.toContain('relationship-node--dim')
    })
  })

  describe('add-relationship affordance', () => {
    it('renders a + key when the host grants permission', () => {
      const badge = mountNode({ isCentre: true, canAddRelation: true }).find(
        '.relationship-node__badge--add'
      )
      expect(badge.exists()).toBe(true)
      expect(badge.findComponent({ name: 'MIcon' }).props('name')).toBe('plus')
    })

    it('is absent without permission, even on the centre', () => {
      expect(
        mountNode({ isCentre: true, canAddRelation: false })
          .find('.relationship-node__badge--add')
          .exists()
      ).toBe(false)
    })

    it('calls the injected handler on click', async () => {
      const addRelation = vi.fn()
      const w = mountNode({ isCentre: true, canAddRelation: true }, { addRelation })
      await w.find('.relationship-node__badge--add').trigger('click')
      expect(addRelation).toHaveBeenCalledTimes(1)
    })

    // Vue Flow treats a bare click on the node as expand/collapse, so the badge
    // must not let it bubble.
    it('stops the click reaching the node', async () => {
      const onNodeClick = vi.fn()
      const w = mount(
        {
          components: { RelationshipNode },
          template: '<div @click="onNodeClick"><RelationshipNode :data="data" /></div>',
          setup: () => ({ data: { ...DATA, isCentre: true, canAddRelation: true }, onNodeClick }),
        },
        { global: { stubs: STUBS } }
      )
      await w.find('.relationship-node__badge--add').trigger('click')
      expect(onNodeClick).not.toHaveBeenCalled()
    })

    // Isolated renders (the settings preview) have no host to inject one.
    it('does not throw when no handler was provided', async () => {
      const w = mountNode({ isCentre: true, canAddRelation: true })
      await expect(w.find('.relationship-node__badge--add').trigger('click')).resolves.not.toThrow()
    })
  })

  describe('child count badge', () => {
    it('shows the count for a collapsed parent', () => {
      expect(mountNode({ count: 3 }).find('.relationship-node__badge').text()).toBe('3')
    })

    it('shows a minus for an expanded parent', () => {
      expect(mountNode({ count: 3, expanded: true }).find('.relationship-node__badge').text()).toBe(
        '−'
      )
    })

    it('shows nothing for a leaf', () => {
      expect(mountNode({ count: 0 }).find('.relationship-node__badge').exists()).toBe(false)
    })

    // Collapsing the centre is meaningless — it always shows its children.
    it('never counts on the centre', () => {
      expect(
        mountNode({ isCentre: true, count: 5 }).find('.relationship-node__badge').exists()
      ).toBe(false)
    })

    it('prefers the add affordance over the count', () => {
      const w = mountNode({ isCentre: true, count: 5, canAddRelation: true })
      expect(w.findAll('.relationship-node__badge')).toHaveLength(0)
      expect(w.find('.relationship-node__badge--add').exists()).toBe(true)
    })
  })

  describe('icon', () => {
    it.each([
      ['user', 'user'],
      ['user_group', 'users'],
      ['department', 'building'],
    ])('uses the built-in icon for %s', (model, icon) => {
      const w = mountNode({ model })
      expect(w.findComponent({ name: 'MIcon' }).props()).toMatchObject({ name: icon, size: 'xl' })
      expect(w.find('.custom-icon').exists()).toBe(false)
    })

    it('falls back to the asset icon for every other model', () => {
      const w = mountNode({ model: 'asset_hardware', icon: 'hardwareIcon' })
      // Sized by prop, not a fixed px rule on the disc's svg.
      expect(w.findComponent({ name: 'CustomIcon' }).props()).toMatchObject({
        name: 'hardwareIcon',
        size: 'md',
      })
    })

    // colourCode is the server's alert flag in this payload, not a palette entry.
    // The reference marks an alerting node with a solid fill and a soft halo
    // of the same colour, not an overlay glyph.
    it('halos the disc only when colourCode is set', () => {
      // jsdom serialises the fill as rgb() and drops the color-mix() halo it
      // cannot parse, so only the solid fill is asserted here.
      const alert = mountNode({ colour: '#ff0000' })
        .find('.relationship-node__disc')
        .attributes('style')
      expect(alert).toContain('background-color: rgb(255, 0, 0)')
      expect(alert).toContain('border-color: rgb(255, 0, 0)')
      const plain = mountNode({ colour: '' }).find('.relationship-node__disc').attributes('style')
      expect(plain).not.toContain('background-color')
    })
  })

  describe('disc styling', () => {
    it('leaves the centre to the stylesheet', () => {
      expect(
        mountNode({ isCentre: true }).find('.relationship-node__disc').attributes('style')
      ).toBeFalsy()
    })

    it('outlines a child in its model colour at normal zoom', () => {
      const style = mountNode({ model: 'asset_hardware' })
        .find('.relationship-node__disc')
        .attributes('style')
      expect(style).toContain(MODEL_COLOURS.asset_hardware)
      expect(style).not.toContain('background-color')
    })

    it('falls back to the default colour for an unknown model', () => {
      const style = mountNode({ model: 'mystery' })
        .find('.relationship-node__disc')
        .attributes('style')
      expect(style).toContain(NODE_DEFAULT_COLOUR)
    })

    // Below this zoom an outline is too thin to read, so the disc goes solid.
    it('fills the disc when zoomed far out', () => {
      viewport.value = { zoom: 0.2, x: 0, y: 0 }
      const style = mountNode().find('.relationship-node__disc').attributes('style')
      expect(style).toContain('background-color')
    })

    it('keeps an alerting node solid at every zoom', () => {
      viewport.value = { zoom: 1, x: 0, y: 0 }
      const style = mountNode({ colour: '#ff0000' })
        .find('.relationship-node__disc')
        .attributes('style')
      expect(style).toContain('background-color')
    })
  })

  describe('hover card', () => {
    const CARD = '[data-test="node-card"]'
    const hovered = {
      hovered: true,
      displayId: 'AST-2',
      typeName: 'Windows Desktop',
      relation: 'Depends On',
      count: 3,
    }

    it('stays hidden until the host marks the node hovered', () => {
      expect(mountNode().find(CARD).exists()).toBe(false)
      expect(mountNode(hovered).find(CARD).exists()).toBe(true)
    })

    it('never opens on the centre node', () => {
      expect(
        mountNode({ ...hovered, isCentre: true })
          .find(CARD)
          .exists()
      ).toBe(false)
    })

    it('shows id pill, name and type from node data', () => {
      const text = mountNode(hovered).find(CARD).text()
      expect(text).toContain('AST-2')
      expect(text).toContain('Node 1')
      expect(text).toContain('Windows Desktop')
      expect(text).toContain('asset_type')
    })

    it('labels the type row for the model: asset type, CI type, or plain type', () => {
      expect(
        mountNode({ ...hovered, model: 'cmdb' })
          .find(CARD)
          .text()
      ).toContain('ci_type')
      expect(
        mountNode({ ...hovered, model: 'user' })
          .find(CARD)
          .text()
      ).toContain('type')
    })

    it('asks the host for record rows once open and renders value, dot and user rows', async () => {
      const nodeDetails = vi.fn().mockResolvedValue([
        { key: 'status', label: 'status', value: 'In Use', color: '#0f0' },
        { key: 'managed_by', label: 'managed_by', userId: 7 },
      ])
      const w = mountNode(hovered, { nodeDetails })
      await flushPromises()
      expect(nodeDetails).toHaveBeenCalledWith(expect.objectContaining({ resourceId: 2 }))
      const status = w.find('[data-test="node-card-row-status"]')
      expect(status.text()).toContain('In Use')
      expect(status.findComponent({ name: 'FlotoDot' }).props('bg')).toBe('#0f0')
      const managed = w.find('[data-test="node-card-row-managed_by"]')
      expect(managed.findComponent({ name: 'FlotoUserDrawer' }).props('userId')).toBe(7)
    })

    it('does not fetch while the card is closed', () => {
      const nodeDetails = vi.fn().mockResolvedValue([])
      mountNode({}, { nodeDetails })
      expect(nodeDetails).not.toHaveBeenCalled()
    })

    it('keeps only the type row when the host resolver fails', async () => {
      const nodeDetails = vi.fn().mockRejectedValue(new Error('boom'))
      const w = mountNode(hovered, { nodeDetails })
      await flushPromises()
      expect(w.findAll('[data-test^="node-card-row-"]')).toHaveLength(1)
      expect(w.find('[data-test="node-card-row-type"]').exists()).toBe(true)
      expect(w.find('.fa-spin').exists()).toBe(false)
    })

    it('drops the id pill when it would repeat the label', () => {
      const w = mountNode({ ...hovered, displayId: 'Node 1' })
      expect(w.find(`${CARD} .resource-name-pill`).exists()).toBe(false)
    })

    it('falls back to the model label when no type name was resolved', () => {
      const w = mountNode(
        { ...hovered, typeName: '' },
        { nodeTypes: [{ id: 'asset_hardware', labelKey: 'hardware_asset' }] }
      )
      expect(w.find(CARD).text()).toContain('hardware_asset')
    })

    it('counter-scales against the canvas zoom so it reads at a constant size', () => {
      viewport.value = { zoom: 0.5, x: 0, y: 0 }
      expect(mountNode(hovered).find(CARD).attributes('style')).toContain('scale(2)')
    })

    it('offers open only for models with a detail page, and hands back the node data', async () => {
      const openNode = vi.fn()
      const w = mountNode(hovered, { openNode })
      await w.find('[data-test="node-card-open"]').trigger('click')
      expect(openNode).toHaveBeenCalledWith(expect.objectContaining({ resourceId: 2 }))

      const user = mountNode({ ...hovered, model: 'user' }, { openNode })
      expect(user.find('[data-test="node-card-open"]').exists()).toBe(false)
    })
  })

  describe('handles', () => {
    // opacity 0 rather than removal: Vue Flow needs them in the DOM for edges
    // to attach.
    it('always renders both handles', () => {
      expect(mountNode().findAll('.handle')).toHaveLength(2)
    })

    it('radial keeps the source handle at the top so edges radiate', () => {
      const handles = mountNode({ isTree: false }).findAllComponents({ name: 'Handle' })
      expect(handles[1].props('position')).toBe('top')
    })

    it('tree exits from the bottom so smoothstep routes downward', () => {
      const handles = mountNode({ isTree: true }).findAllComponents({ name: 'Handle' })
      expect(handles[1].props('position')).toBe('bottom')
    })
  })
})
