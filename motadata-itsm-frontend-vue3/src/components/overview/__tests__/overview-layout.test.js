/**
 * Test type: Component
 * Covers: components/overview/overview-layout.vue — section rendering, navigate emits, card slots
 */
import { describe, it, expect, vi } from 'vitest'
import { mount } from '@vue/test-utils'

vi.mock('@/composables/useI18n', () => ({
  useI18n: () => ({ t: (k) => k, tc: (k) => k }),
}))

import OverviewLayout from '../overview-layout.vue'
import { NO_VALUE } from '../overview-helpers'

// The global MCard/MButton stubs render the default slot only and emit nothing,
// so the card head and its "view more" link need local stubs to reach the DOM.
const stubs = {
  MCard: {
    name: 'MCard',
    template: '<div class="card"><slot name="header" /><slot name="extra" /><slot /></div>',
  },
  MButton: {
    name: 'MButton',
    template: '<button class="btn" @click="$emit(\'click\')"><slot /></button>',
  },
  FlotoAnchorLink: {
    name: 'FlotoAnchorLink',
    template: '<a class="anchor" @click="$emit(\'click\')"><slot /></a>',
  },
  FlotoReadMore: { name: 'FlotoReadMore', template: '<div class="readmore"><slot /></div>' },
}

const mountLayout = (sections, options = {}) =>
  mount(OverviewLayout, { props: { sections }, global: { stubs }, ...options })

describe('OverviewLayout — stats section', () => {
  const section = {
    id: 's',
    type: 'stats',
    cards: [
      { id: 'a', label: 'Missing', value: 3, icon: 'x', tone: 'error', tab: 'patches' },
      { id: 'b', label: 'Installed', value: NO_VALUE, icon: 'y' },
    ],
  }

  it('renders one stat card per descriptor with its value and label', () => {
    const wrapper = mountLayout([section])
    expect(wrapper.findAll('.overview-stat')).toHaveLength(2)
    expect(wrapper.text()).toContain('Missing')
    expect(wrapper.text()).toContain('3')
  })

  // The reference's counters are read-only; only the cards below them and the
  // related-record chips navigate.
  it('never navigates from a stat card, even one that names a tab', async () => {
    const wrapper = mountLayout([section])
    const cards = wrapper.findAll('.overview-stat')
    await cards[0].trigger('click')
    await cards[1].trigger('click')
    expect(wrapper.emitted('navigate')).toBeUndefined()
    expect(cards[0].classes()).not.toContain('is-clickable')
  })

  it('places the related-records card after `related.after` counters', () => {
    const related = { title: 'Related', chips: [] }
    const order = (extra) =>
      mountLayout([{ ...section, related: { ...related, ...extra } }])
        .findAll('.overview-stat')
        .map((el) => (el.classes('overview-stat-related') ? 'related' : 'stat'))
    expect(order({})).toEqual(['stat', 'stat', 'related'])
    expect(order({ after: 1 })).toEqual(['stat', 'related', 'stat'])
  })

  it('renders a card action as a button that navigates to its tab', async () => {
    const withAction = {
      ...section,
      cards: [{ ...section.cards[0], action: { label: 'Add Stock', tab: 'stock' } }],
    }
    const wrapper = mountLayout([withAction])
    const button = wrapper.find('.overview-stat-action')
    expect(button.text()).toContain('Add Stock')
    // It sits on the tightened header band, so it takes the small size.
    expect(button.attributes('size')).toBe('small')
    await button.trigger('click')
    expect(wrapper.emitted('navigate')[0]).toEqual(['stock'])
  })

  it('uses the section column count when a stats row sets one', () => {
    const grid = mountLayout([{ ...section, columns: 2 }]).find('.overview-stats')
    expect(grid.classes()).toContain('overview-grid--two')
  })

  it('marks a placeholder value as empty so it renders muted', () => {
    const wrapper = mountLayout([section])
    const values = wrapper.findAll('.overview-stat-value')
    expect(values[0].classes()).not.toContain('is-empty')
    expect(values[1].classes()).toContain('is-empty')
  })
})

describe('OverviewLayout — chips section', () => {
  it('renders a chip per entry and navigates on click', async () => {
    const wrapper = mountLayout([
      {
        id: 'c',
        type: 'chips',
        title: 'Related',
        chips: [{ id: 'p', label: 'Patches', count: 5, tab: 'patches' }],
      },
    ])
    expect(wrapper.text()).toContain('Patches')
    expect(wrapper.text()).toContain('5')
    await wrapper.find('.overview-chips .overview-chip').trigger('click')
    expect(wrapper.emitted('navigate')[0]).toEqual(['patches'])
  })

  it('shows the placeholder when there are no chips', () => {
    const wrapper = mountLayout([{ id: 'c', type: 'chips', title: 'Related', chips: [] }])
    expect(wrapper.find('.overview-empty').text()).toBe(NO_VALUE)
  })
})

describe('OverviewLayout — cards section', () => {
  const section = {
    id: 'k',
    type: 'cards',
    columns: 2,
    cards: [
      {
        id: 'info',
        title: 'System',
        tab: 'endpoint',
        rows: [{ label: 'OS', value: 'Windows' }],
      },
      { id: 'tiles', title: 'Counts', tiles: [{ label: 'Total', value: NO_VALUE }] },
    ],
  }

  it('renders label/value rows and big-number tiles', () => {
    const wrapper = mountLayout([section])
    expect(wrapper.find('.overview-row-label').text()).toBe('OS')
    expect(wrapper.find('.overview-row-value').text()).toBe('Windows')
    expect(wrapper.find('.overview-tile-label').text()).toBe('Total')
  })

  it('applies the column count the section asks for', () => {
    expect(mountLayout([section]).find('.overview-grid').classes()).toContain('overview-grid--two')
  })

  // `view_more` is a real locale key now; it used to render as the raw literal.
  it('links out only from a card that names a tab, defaulting the link label', async () => {
    const wrapper = mountLayout([section])
    const links = wrapper.findAll('.anchor')
    expect(links).toHaveLength(1)
    expect(links[0].text()).toContain('view_more')
    await links[0].trigger('click')
    expect(wrapper.emitted('navigate')[0]).toEqual(['endpoint'])
  })

  it('uses a card’s own link label when it supplies one', () => {
    const wrapper = mountLayout([
      { id: 'k', type: 'cards', cards: [{ id: 'i', title: 'T', tab: 'x', linkLabel: 'See all' }] },
    ])
    expect(wrapper.find('.anchor').text()).toContain('See all')
  })
})

describe('OverviewLayout — breakdown section', () => {
  const donutCard = {
    id: 'patches',
    title: 'Patches',
    icon: 'p',
    color: '#f00',
    variant: 'donut',
    total: 12,
    tab: 'patches',
    legend: [{ label: 'Missing', count: 7, color: '#f00' }],
  }

  it('renders the donut total and its legend', () => {
    const wrapper = mountLayout([{ id: 'b', type: 'breakdown', cards: [donutCard] }])
    expect(wrapper.find('.ob-donut-total').text()).toBe('12')
    expect(wrapper.find('.ob-legend-label').text()).toBe('Missing')
    expect(wrapper.find('.ob-legend-count').text()).toBe('7')
  })

  it('falls back to the linear body with a stat box for a non-donut card', () => {
    const wrapper = mountLayout([
      {
        id: 'b',
        type: 'breakdown',
        cards: [{ ...donutCard, variant: 'bar', totalLabel: 'Endpoints' }],
      },
    ])
    expect(wrapper.find('.ob-body--linear').exists()).toBe(true)
    expect(wrapper.find('.ob-stat-box-value').text()).toBe('12')
    expect(wrapper.find('.ob-stat-box-label').text()).toBe('Endpoints')
  })

  it('holds a skeleton instead of the chart while a card is loading', () => {
    const wrapper = mountLayout([
      { id: 'b', type: 'breakdown', cards: [{ ...donutCard, total: null, loading: true }] },
    ])
    expect(wrapper.find('[aria-busy="true"]').exists()).toBe(true)
    expect(wrapper.find('.overview-empty').exists()).toBe(false)
    expect(wrapper.find('.ob-donut').exists()).toBe(false)
  })

  it('drops the skeleton once the card has loaded', () => {
    const wrapper = mountLayout([
      { id: 'b', type: 'breakdown', cards: [{ ...donutCard, loading: false }] },
    ])
    expect(wrapper.find('[aria-busy="true"]').exists()).toBe(false)
  })

  it('shows the placeholder when a card has no total to chart', () => {
    const wrapper = mountLayout([
      { id: 'b', type: 'breakdown', cards: [{ ...donutCard, total: null }] },
    ])
    expect(wrapper.find('.overview-empty').text()).toBe(NO_VALUE)
  })

  // `custom`: the module renders the body itself while keeping this card's head
  // chrome, so it can sit in the same grid row as a donut card.
  it('renders the module’s own body for a custom card, keeping the card head', () => {
    const wrapper = mountLayout(
      [
        {
          id: 'b',
          type: 'breakdown',
          cards: [{ ...donutCard, id: 'endpoints', variant: 'custom' }],
        },
      ],
      { slots: { endpoints: '<div class="own-body">preview</div>' } }
    )
    expect(wrapper.find('.own-body').exists()).toBe(true)
    expect(wrapper.find('.ob-card-title').text()).toBe('Patches')
    expect(wrapper.find('.ob-donut').exists()).toBe(false)
  })

  it('still navigates from a custom card’s head link', async () => {
    const wrapper = mountLayout([
      {
        id: 'b',
        type: 'breakdown',
        cards: [{ ...donutCard, id: 'endpoints', variant: 'custom' }],
      },
    ])
    await wrapper.find('.ob-card-head .anchor').trigger('click')
    expect(wrapper.emitted('navigate')[0]).toEqual(['patches'])
  })
})

describe('OverviewLayout — module slots', () => {
  it('hands an unrecognised section straight to the module’s own slot', () => {
    const wrapper = mountLayout([{ id: 'users', type: 'whatever' }], {
      slots: { users: '<div class="own-section" />' },
    })
    expect(wrapper.find('.own-section').exists()).toBe(true)
  })

  // One card chrome across every Overview tab; a caller can still opt out.
  it('wears the section-card chrome unless a caller turns it off', () => {
    expect(mountLayout([]).classes()).toContain('asset-overview--banded')
    const plain = mount(OverviewLayout, {
      props: { sections: [], banded: false },
      global: { stubs },
    })
    expect(plain.classes()).not.toContain('asset-overview--banded')
  })
})
