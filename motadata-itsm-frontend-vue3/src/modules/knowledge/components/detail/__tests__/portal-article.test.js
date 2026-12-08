import { describe, it, expect, vi } from 'vitest'
import { mount } from '@vue/test-utils'
import PortalArticle from '../portal-article.vue'

vi.mock('@/composables/useI18n', () => ({
  useI18n: () => ({
    // Echo the params so a test can prove the key is parameterised rather
    // than assembled from concatenated fragments.
    t: (k, params) => (params ? `${k}:${JSON.stringify(params)}` : k),
    tc: (k, count, params) => {
      if (params) return `${k}:${count}:${JSON.stringify(params)}`
      return count === undefined ? k : `${k}:${count}`
    },
    __t: (k) => k,
  }),
}))
vi.mock('@/utils/copy-to-clipboard', () => ({ copyToClipboard: vi.fn() }))
vi.mock('@/filters/datetime', () => ({ default: () => '02 Sep 2020' }))
vi.mock('@/filters/timeago', () => ({ default: () => '6 years ago' }))
vi.mock('../tabs/article-tab.vue', () => ({
  default: {
    name: 'ArticleTab',
    props: ['resource', 'loggedIn', 'hideFeedback'],
    template: '<div/>',
  },
}))
vi.mock('../tabs/article-navigator.vue', () => ({
  default: { name: 'ArticleNavigator', props: ['scroller'], template: '<div/>' },
}))
vi.mock('../reviews-drawer.vue', () => ({
  default: { name: 'ReviewsDrawer', props: ['open', 'count', 'isPortal'], template: '<div/>' },
}))
vi.mock('@/modules/knowledge/components/register-feedback.vue', () => ({
  default: { name: 'RegisterFeedback', template: '<div/>' },
}))

const stubs = {
  FlotoFixedView: { template: '<div><slot /></div>' },
  FlotoUserDrawer: { template: '<div><slot :main-user="{ name: \'Zoilo\' }" /></div>' },
  FlotoUserAvatar: true,
  MTooltip: { template: '<div><slot name="trigger" /><slot /></div>' },
  MButton: { template: '<button><slot /></button>' },
  MIcon: true,
}

const article = {
  id: 10,
  name: 'KB-10',
  subject: 'How to Clean Trojan Worm',
  owner: 7,
  status: 'published',
  createdAt: 1,
  totalRead: 557,
  positiveFeedback: 6,
  negativeFeedback: 1,
}

function build(props = {}) {
  return mount(PortalArticle, {
    props: { resource: article, loggedIn: true, ...props },
    global: { stubs },
  })
}

describe('knowledge portal article', () => {
  describe('review banner', () => {
    // Only the assigned reviewers see it; ableToAddReview is canCreateReview.
    it('is hidden for a reader who cannot review', () => {
      const w = build({ resource: article, fetchConversations: vi.fn(), reviewCount: 0 })
      expect(w.vm.reviewBanner).toBeNull()
    })

    it('is hidden until the review count has loaded', () => {
      const w = build({
        resource: { ...article, ableToAddReview: true },
        fetchConversations: vi.fn(),
        reviewCount: undefined,
      })
      expect(w.vm.reviewBanner).toBeNull()
    })

    it('prompts a reviewer who has not reviewed yet', () => {
      const w = build({
        resource: { ...article, ableToAddReview: true },
        fetchConversations: vi.fn(),
        reviewCount: 0,
      })
      expect(w.vm.reviewBanner.tone).toBe('pending')
      expect(w.vm.reviewBanner.cta).toBeTruthy()
    })

    // On the portal the query is scoped to the current user, so a non-zero
    // count means THIS reader has reviewed — not that the article has reviews.
    it('acknowledges a reviewer who has already reviewed', () => {
      const w = build({
        resource: { ...article, ableToAddReview: true },
        fetchConversations: vi.fn(),
        reviewCount: 1,
      })
      expect(w.vm.reviewBanner.tone).toBe('done')
      expect(w.vm.reviewBanner.cta).toBeUndefined()
    })

    it('omits the cadence line when the article has no review schedule', () => {
      const w = build({
        resource: { ...article, ableToAddReview: true },
        fetchConversations: vi.fn(),
        reviewCount: 0,
      })
      expect(w.vm.reviewBanner.subtitle).toBe('')
    })

    it('passes the grace period as a number so the plural form is the catalogue’s', () => {
      const w = build({
        resource: { ...article, ableToAddReview: true },
        fetchConversations: vi.fn(),
        reviewCount: 0,
        reviewSchedule: { frequency: 'once', gracePeriod: 1 },
      })
      expect(w.vm.reviewBanner.subtitle).toContain('review_cadence_summary')
      expect(w.vm.reviewBanner.subtitle).toContain('"days":1')
    })
  })

  describe('stats strip', () => {
    it('offers reads, helpful and not-helpful without a conversation fetcher', () => {
      expect(build().vm.stats.map((s) => s.key)).toEqual(['reads', 'helpful', 'not-helpful'])
    })

    it('adds the reviews stat once the count has loaded', () => {
      const w = build({ fetchConversations: vi.fn(), reviewCount: 3 })
      expect(w.vm.stats.map((s) => s.key)).toContain('reviews')
    })

    // Only the reviews stat is a control; the rest are read-outs.
    it('makes only the reviews stat clickable, and it opens the drawer', async () => {
      const w = build({ fetchConversations: vi.fn(), reviewCount: 3 })
      const actionable = w.vm.stats.filter((s) => s.onClick)
      expect(actionable).toHaveLength(1)
      expect(actionable[0].key).toBe('reviews')
      expect(w.vm.reviewsOpen).toBe(false)
      actionable[0].onClick()
      expect(w.vm.reviewsOpen).toBe(true)
    })

    // Semgrep's no-value-in-template forced this away from `value`; the rename
    // has to stay in step with the template.
    it('exposes the number as `count`, never `value`', () => {
      build().vm.stats.forEach((s) => {
        expect(s).toHaveProperty('count')
        expect(s).not.toHaveProperty('value')
      })
    })

    it('reports zero rather than blank when feedback is absent', () => {
      const w = build({ resource: { ...article, positiveFeedback: undefined } })
      expect(w.vm.stats.find((s) => s.key === 'helpful').count).toBe(0)
    })
  })

  describe('meta line', () => {
    it('shows only what the record carries', () => {
      expect(build().vm.metaEntries.map((e) => e.key)).toEqual(['created'])
    })

    it('adds updated, read time and folder when present', () => {
      const w = build({
        resource: { ...article, updatedAt: 2, readTimeMin: 7, folderName: 'Troubleshooting' },
      })
      expect(w.vm.metaEntries.map((e) => e.key)).toEqual([
        'created',
        'updated',
        'read-time',
        'folder',
      ])
    })

    // Interpolated, not concatenated — word order has to stay the translator's.
    it('parameterises the read time instead of joining separate keys', () => {
      const w = build({ resource: { ...article, readTimeMin: 7 } })
      const entry = w.vm.metaEntries.find((e) => e.key === 'read-time')
      expect(entry.text).toBe('min_read_time:{"time":7}')
    })

    it('parameterises the updated date', () => {
      const w = build({ resource: { ...article, updatedAt: 2 } })
      const entry = w.vm.metaEntries.find((e) => e.key === 'updated')
      expect(entry.text).toBe('updated_on_date:{"date":"02 Sep 2020"}')
    })

    // A zero-minute estimate is not a real one — readTimeMin is null when absent.
    it('drops the read time when the backend has no estimate', () => {
      const w = build({ resource: { ...article, readTimeMin: null } })
      expect(w.vm.metaEntries.some((e) => e.key === 'read-time')).toBe(false)
    })
  })

  describe('feedback footer', () => {
    it('is offered on a published article to a signed-in reader', () => {
      expect(build().vm.showFeedback).toBe(true)
    })

    it('is withheld from an anonymous reader', () => {
      expect(build({ loggedIn: false }).vm.showFeedback).toBe(false)
    })

    it('is withheld on a draft and on a trashed article', () => {
      expect(build({ resource: { ...article, status: 'draft' } }).vm.showFeedback).toBe(false)
      expect(build({ resource: { ...article, trashed: true } }).vm.showFeedback).toBe(false)
    })
  })
})
