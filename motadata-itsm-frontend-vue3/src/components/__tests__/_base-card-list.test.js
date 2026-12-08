import { describe, it, expect } from 'vitest'
import { mount } from '@vue/test-utils'

// Component under test — a test must import its subject to mount it. The
// "no global Floto imports" rule targets app code, not specs.
// nosemgrep: no-import-floto-components
import FlotoCardList from '../_base-card-list.vue'

// MList isn't in the global test stubs list — stub it locally, rendering
// #item once per data entry the way Ant's real MList would.
const stubs = {
  MList: {
    name: 'MList',
    props: ['data'],
    template:
      '<div class="stub-MList"><template v-for="item in data" :key="item.id"><slot name="item" :item="item" /></template></div>',
  },
  ResourceRowCard: {
    name: 'ResourceRowCard',
    props: ['icon', 'iconTone', 'title', 'subtitle', 'titleWrap', 'noBorder'],
    template: '<div class="stub-ResourceRowCard">{{ title }}<slot name="actions" /></div>',
  },
  DetailEmptyState: {
    name: 'DetailEmptyState',
    props: ['icon', 'title', 'subtitle'],
    template: '<div class="stub-DetailEmptyState">{{ title }}</div>',
  },
}

const ITEMS = [
  { id: 1, icon: 'file', title: 'report.pdf', subtitle: '2.4 MB' },
  { id: 2, icon: 'file', title: 'notes.txt', subtitle: '1 KB' },
]

describe('FlotoCardList', () => {
  it("passes each item's iconTone through to its row card", () => {
    const wrapper = mount(FlotoCardList, {
      props: { items: [{ ...ITEMS[0], iconTone: 'info' }, ITEMS[1]], emptyTitle: 'No items' },
      global: { stubs },
    })
    const tones = wrapper
      .findAllComponents({ name: 'ResourceRowCard' })
      .map((c) => c.props('iconTone'))
    expect(tones).toEqual(['info', undefined])
  })

  it('renders one ResourceRowCard per item by default', () => {
    const wrapper = mount(FlotoCardList, {
      props: { items: ITEMS, emptyTitle: 'No items' },
      global: { stubs },
    })
    const cards = wrapper.findAll('.stub-ResourceRowCard')
    expect(cards).toHaveLength(2)
    expect(cards[0].text()).toContain('report.pdf')
    expect(cards[1].text()).toContain('notes.txt')
  })

  it('renders the empty state with emptyTitle/emptySubtitle when items is empty', () => {
    const wrapper = mount(FlotoCardList, {
      props: {
        items: [],
        emptyTitle: 'Nothing here',
        emptySubtitle: 'Try adding an item',
      },
      global: { stubs },
    })
    expect(wrapper.find('.stub-ResourceRowCard').exists()).toBe(false)
    const empty = wrapper.findComponent({ name: 'DetailEmptyState' })
    expect(empty.exists()).toBe(true)
    expect(empty.props('title')).toBe('Nothing here')
    expect(empty.props('subtitle')).toBe('Try adding an item')
  })

  it('uses the custom #item slot instead of the default ResourceRowCard when provided', () => {
    const wrapper = mount(FlotoCardList, {
      props: { items: ITEMS, emptyTitle: 'No items' },
      slots: {
        item: '<template #item="{ item }"><span class="custom-item">{{ item.title }}</span></template>',
      },
      global: { stubs },
    })
    expect(wrapper.find('.stub-ResourceRowCard').exists()).toBe(false)
    const customItems = wrapper.findAll('.custom-item')
    expect(customItems).toHaveLength(2)
    expect(customItems[0].text()).toBe('report.pdf')
  })

  it('uses the custom #empty slot instead of the default DetailEmptyState when provided', () => {
    const wrapper = mount(FlotoCardList, {
      props: { items: [], emptyTitle: 'No items' },
      slots: { empty: '<div class="custom-empty">Nothing to see</div>' },
      global: { stubs },
    })
    expect(wrapper.findComponent({ name: 'DetailEmptyState' }).exists()).toBe(false)
    expect(wrapper.find('.custom-empty').text()).toBe('Nothing to see')
  })

  it('renders the header slot content when provided', () => {
    const wrapper = mount(FlotoCardList, {
      props: { items: ITEMS, emptyTitle: 'No items' },
      slots: { header: '<span class="my-header">Files</span>' },
      global: { stubs },
    })
    expect(wrapper.find('.my-header').text()).toBe('Files')
  })

  it('does not render the header/actions row when neither slot is provided', () => {
    const wrapper = mount(FlotoCardList, {
      props: { items: ITEMS, emptyTitle: 'No items' },
      global: { stubs },
    })
    expect(wrapper.find('.my-header').exists()).toBe(false)
    expect(wrapper.find('.my-actions').exists()).toBe(false)
  })

  it('renders the actions slot content only when the actions slot is present', () => {
    const wrapper = mount(FlotoCardList, {
      props: { items: ITEMS, emptyTitle: 'No items' },
      slots: { actions: '<span class="my-actions">Upload</span>' },
      global: { stubs },
    })
    expect(wrapper.find('.my-actions').text()).toBe('Upload')
  })

  it('passes titleWrap through to ResourceRowCard', () => {
    const wrapper = mount(FlotoCardList, {
      props: { items: ITEMS, emptyTitle: 'No items', titleWrap: true },
      global: { stubs },
    })
    const card = wrapper.findComponent({ name: 'ResourceRowCard' })
    expect(card.props('titleWrap')).toBe(true)
  })

  it('passes noBorder through to ResourceRowCard', () => {
    const wrapper = mount(FlotoCardList, {
      props: { items: ITEMS, emptyTitle: 'No items', noBorder: true },
      global: { stubs },
    })
    const card = wrapper.findComponent({ name: 'ResourceRowCard' })
    expect(card.props('noBorder')).toBe(true)
  })
})
