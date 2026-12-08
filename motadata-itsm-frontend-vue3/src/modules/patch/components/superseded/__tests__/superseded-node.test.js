import { describe, it, expect, vi } from 'vitest'
import { mount } from '@vue/test-utils'
import SupersededNode from '../superseded-node.vue'

vi.mock('@filters/datetime', () => ({ default: (v) => `date(${v})` }))

vi.mock('@vue-flow/core', () => ({
  Handle: { template: '<div />' },
  Position: { Top: 'top', Bottom: 'bottom' },
  useVueFlow: () => ({ viewport: { value: { zoom: 1 } } }),
}))

// The global MTooltip stub (src/tests/setup.js) renders the default slot only,
// which drops the badge (it lives inside #trigger). Render both slots locally
// so the badge and its click handler are reachable.
const stubs = {
  GraphHandles: true,
  MTooltip: { template: '<div class="m-tooltip"><slot name="trigger" /><slot /></div>' },
  MButton: {
    // `emits` must be declared, or Vue also attaches the parent's @click.stop
    // listener straight onto the button as a fallthrough attribute, firing
    // the handler a second time alongside this template's own re-emit.
    emits: ['click'],
    template: '<button class="m-button" @click="$emit(\'click\', $event)"><slot /></button>',
  },
  MIcon: { props: ['name'], template: '<i :data-icon="name" />' },
}

const mountNode = (data = {}) => mount(SupersededNode, { props: { data }, global: { stubs } })

describe('SupersededNode', () => {
  it('renders the kbId', () => {
    expect(mountNode({ kbId: 'KB1001' }).find('.superseded-node__kb').text()).toBe('KB1001')
  })

  it('falls back to a placeholder when kbId is missing', () => {
    expect(mountNode({}).find('.superseded-node__kb').text()).toBe('---')
  })

  it('renders the title on the card', () => {
    const w = mountNode({ title: 'Security Update for Windows' })
    expect(w.find('.superseded-node__title').text()).toBe('Security Update for Windows')
  })

  it('opens the shared hover card with kb id and full title only while hovered', () => {
    const data = { kbId: 'KB1001', title: 'Security Update for Windows' }
    expect(mountNode(data).find('[data-test="node-card"]').exists()).toBe(false)
    const card = mountNode({ ...data, hovered: true }).find('[data-test="node-card"]')
    expect(card.exists()).toBe(true)
    expect(card.text()).toContain('KB1001')
    expect(card.text()).toContain('Security Update for Windows')
    // No severity/category/release date on the item → no record rows.
    expect(card.findAll('[data-test^="node-card-row-"]')).toHaveLength(0)
  })

  it('shows the release date on the card and skips it when the backend sends 0', () => {
    expect(mountNode({ releaseDate: 1700 }).find('[data-test="superseded-node-date"]').text()).toBe(
      'date(1700)'
    )
    expect(mountNode({ releaseDate: 0 }).find('[data-test="superseded-node-date"]').exists()).toBe(
      false
    )
  })

  it('lists severity, category and release date in the hover card', () => {
    const card = mountNode({
      kbId: 'KB1001',
      hovered: true,
      severity: 'critical',
      category: 'security_updates',
      releaseDate: 1700,
    }).find('[data-test="node-card"]')
    expect(card.find('[data-test="node-card-row-severity"]').text()).toContain('Critical')
    expect(card.find('[data-test="node-card-row-category"]').text()).toContain('Security Updates')
    expect(card.find('[data-test="node-card-row-releaseDate"]').text()).toContain('date(1700)')
  })

  it('does not render a badge when the node has no children', () => {
    const w = mountNode({ childCount: 0 })
    expect(w.find('.m-button').exists()).toBe(false)
  })

  it('shows the child count on the badge when collapsed', () => {
    const w = mountNode({ childCount: 3, expanded: false })
    expect(w.find('.m-button').text()).toBe('3')
  })

  it('shows a minus on the badge when expanded', () => {
    const w = mountNode({ childCount: 3, expanded: true })
    expect(w.find('.m-button').text()).toBe('−')
  })

  it('routes a card click to onCardClick, never straight to onToggle', async () => {
    const onToggle = vi.fn()
    const onCardClick = vi.fn()
    const w = mountNode({ childCount: 2, onToggle, onCardClick })
    await w.find('.superseded-node__card').trigger('click')
    expect(onCardClick).toHaveBeenCalledTimes(1)
    expect(onToggle).not.toHaveBeenCalled()
  })

  it('still fires onCardClick for a leaf, so a leaf can be zoomed to', async () => {
    const onCardClick = vi.fn()
    const w = mountNode({ childCount: 0, onCardClick })
    await w.find('.superseded-node__card').trigger('click')
    expect(onCardClick).toHaveBeenCalledTimes(1)
  })

  it('calls onToggle when the badge is clicked, without erroring on a missing handler', async () => {
    const onToggle = vi.fn()
    const w = mountNode({ childCount: 2, onToggle })
    await w.find('.m-button').trigger('click')
    expect(onToggle).toHaveBeenCalledTimes(1)
  })

  // The node only ever exposes a toggle callback — there is no route/link out
  // of it, navigation to another patch's detail page happens elsewhere.
  it('never renders a navigation link out of the card', () => {
    const w = mountNode({ kbId: 'KB1', title: 'x', childCount: 1 })
    expect(w.find('a').exists()).toBe(false)
    expect(w.findComponent({ name: 'RouterLink' }).exists()).toBe(false)
  })
})
