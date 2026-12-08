import { describe, it, expect, vi } from 'vitest'
import { mount } from '@vue/test-utils'
import { ref } from 'vue'
import PanelProperties from '../panel-properties.vue'

vi.mock('@/composables/useI18n', () => ({
  useI18n: () => ({ t: (k) => k, tc: (k) => k, __t: (k) => k }),
}))

vi.mock('@/composables/usePinnedFields', () => ({
  usePinnedFields: () => ({ isPinned: (k) => k === 'status', togglePin: vi.fn() }),
}))

vi.mock('@/modules/knowledge/composables/useKnowledgeFields', () => ({
  useKnowledgeFields: () => ({
    pinnedFieldKeys: ref(['status']),
    unpinnedFieldKeys: ref(['createdDate', 'lastUpdatedBy']),
    fieldLabel: (k) => k,
    fieldComponent: () => 'span',
    fieldProps: () => ({}),
  }),
}))

vi.mock('@/components/detail-field-row/pinnable-field-row.vue', () => ({
  default: {
    name: 'PinnableFieldRow',
    props: {
      label: String,
      component: [String, Object],
      componentProps: Object,
      pinned: Boolean,
      variant: String,
    },
    template: '<div class="row" />',
  },
}))

vi.mock('@/components/detail-card/detail-card.vue', () => ({
  default: {
    name: 'DetailCard',
    props: ['title', 'icon'],
    template: '<section><slot /></section>',
  },
}))

vi.mock('@/filters/timeago', () => ({ default: (v) => `ago(${v})` }))

function build(props = {}) {
  return mount(PanelProperties, {
    props: { resource: { id: 1 }, isPortal: true, ...props },
    global: {
      stubs: {
        FlotoScrollView: { template: '<div><slot /></div>' },
        FlotoAttachment: true,
        MButton: {
          name: 'MButton',
          props: ['variant'],
          emits: ['click'],
          template: '<div class="mbutton" @click="$emit(\'click\')"><slot /></div>',
        },
        MIcon: { name: 'MIcon', props: ['name'], template: '<i />' },
      },
    },
  })
}

const agentView = (props = {}) =>
  build({
    isPortal: false,
    reviewCount: 3,
    resource: { id: 1, totalRead: 12 },
    ...props,
  })

describe('knowledge panel-properties', () => {
  // The reference's rows: a fixed 120px label beside a padded value, which is
  // the default 'boxed' variant — ticket's 'compact' 40/60 split is narrower
  // and drops both the row gap and the value padding.
  it('renders every field row in the reference layout', () => {
    const rows = build().findAllComponents({ name: 'PinnableFieldRow' })
    expect(rows).toHaveLength(3)
    // No variant passed, so the row keeps its 'boxed' default: a fixed 120px
    // label beside a padded value.
    rows.forEach((row) => expect(row.props('variant')).toBeUndefined())
  })

  it('puts pinned fields in their own card, marked pinned', () => {
    const cards = build().findAllComponents({ name: 'DetailCard' })
    const pinnedCard = cards.find((c) => c.props('title') === 'pinned_fields')
    const pinnedRows = pinnedCard.findAllComponents({ name: 'PinnableFieldRow' })
    expect(pinnedRows.map((r) => r.props('label'))).toEqual(['status'])
    expect(pinnedRows[0].props('pinned')).toBe(true)
  })

  it('lists the unpinned fields under key information', () => {
    const cards = build().findAllComponents({ name: 'DetailCard' })
    const keyInfo = cards.find((c) => c.props('title') === 'key_information')
    const labels = keyInfo
      .findAllComponents({ name: 'PinnableFieldRow' })
      .map((r) => r.props('label'))
    expect(labels).toEqual(['createdDate', 'lastUpdatedBy'])
  })

  // The reference draws these cards with lucide glyphs; the FA names they
  // replaced (chart-line / thumbtack / file-alt / paperclip) rendered a
  // fallback icon instead.
  it('titles each card with the prototype lucide icon', () => {
    const icons = Object.fromEntries(
      build()
        .findAllComponents({ name: 'DetailCard' })
        .map((c) => [c.props('title'), c.props('icon')])
    )
    expect(icons).toMatchObject({
      pinned_fields: 'lucide-pin',
      key_information: 'lucide-file-text',
    })
  })

  it('titles the agent-only analytics card with lucide-activity', () => {
    const analytics = agentView()
      .findAllComponents({ name: 'DetailCard' })
      .find((c) => c.props('title') === 'analytics')
    expect(analytics.props('icon')).toBe('lucide-activity')
  })

  describe('reviews card', () => {
    const reviewsCard = (wrapper) => wrapper.findComponent({ name: 'MButton' })

    it('is hidden on the portal and until the review count is known', () => {
      expect(reviewsCard(build({ reviewCount: 3 })).exists()).toBe(false)
      expect(reviewsCard(agentView({ reviewCount: undefined })).exists()).toBe(false)
    })

    // Its look comes from the transparent variant, not the btn-unstyled override
    // that also killed the hover background.
    it('takes its look from the transparent variant', () => {
      const card = reviewsCard(agentView())
      expect(card.props('variant')).toBe('transparent')
      expect(card.classes()).not.toContain('btn-unstyled')
    })

    it('shows the count and the newest reviewer with relative time', () => {
      const card = reviewsCard(
        agentView({ latestReview: { createdByName: 'Ann', createdAt: 5000 } })
      )
      expect(card.text()).toContain('3')
      expect(card.text()).toContain('Ann · ago(5000)')
    })

    it('uses lucide glyphs for the badge and chevron', () => {
      const names = reviewsCard(agentView())
        .findAllComponents({ name: 'MIcon' })
        .map((i) => i.props('name'))
      expect(names).toEqual(['lucide-message-square', 'lucide-chevron-right'])
    })

    it('emits open-reviews on click', async () => {
      const wrapper = agentView()
      await reviewsCard(wrapper).trigger('click')
      expect(wrapper.emitted('open-reviews')).toHaveLength(1)
    })
  })

  describe('analytics stat tiles', () => {
    const tileIcons = (wrapper) =>
      wrapper
        .findAll('.kb-stat-tile')
        .map((tile) => tile.findComponent({ name: 'MIcon' }).props('name'))

    it('draws total reads and reviews with lucide glyphs', () => {
      expect(tileIcons(agentView())).toEqual(['lucide-book-open', 'lucide-message-square'])
    })

    it('shows the read count and a placeholder when reviews are not loaded', () => {
      const tiles = agentView({ reviewCount: undefined }).findAll('.kb-stat-tile')
      expect(tiles[0].text()).toContain('12')
      expect(tiles[1].text()).toContain('---')
    })
  })
})
