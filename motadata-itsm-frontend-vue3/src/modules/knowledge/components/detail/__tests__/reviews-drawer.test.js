import { describe, it, expect, vi } from 'vitest'
import { mount } from '@vue/test-utils'
import ReviewsDrawer from '../reviews-drawer.vue'

vi.mock('@/composables/useI18n', () => ({
  useI18n: () => ({ t: (k) => k, tc: (k) => k }),
}))

// Defined inside the factory: vi.mock is hoisted above any const above it.
vi.mock('@components/conversation/v2/conversation-container-v2.vue', () => ({
  default: {
    name: 'ConversationContainerV2',
    // Typed as the real component declares them: an untyped array would turn a
    // valueless `compact` attribute into '' rather than true.
    props: {
      moduleName: String,
      resource: Object,
      resourceId: Number,
      canAddReview: Boolean,
      applyAddedByFilter: Boolean,
      fetchFn: Function,
      compact: Boolean,
      autoOpenEditor: Boolean,
      richBoxRows: Number,
      emptyTitle: String,
      emptySubtitle: String,
    },
    template: '<div class="cv2" />',
  },
}))

const stubs = {
  FlotoDrawer: { template: '<div><slot name="title" /><slot /></div>' },
}

function build(props = {}) {
  return mount(ReviewsDrawer, {
    props: {
      open: true,
      resource: { id: 10, ableToAddReview: true },
      moduleName: 'knowledge',
      fetchFn: vi.fn(),
      ...props,
    },
    global: { stubs },
  })
}

const conv = (w) => w.findComponent({ name: 'ConversationContainerV2' }).props()

describe('knowledge reviews drawer', () => {
  // Ticket's new detail UI uses V2; the v1 container has no empty state and no
  // always-open composer.
  it('renders the V2 conversation container', () => {
    expect(build().findComponent({ name: 'ConversationContainerV2' }).exists()).toBe(true)
  })

  // A review thread has a single type, so there is no quick-action bar to open
  // the composer from, and the drawer — not the viewport — bounds the thread.
  it('asks for the drawer presentation and an open composer', () => {
    const p = conv(build())
    expect(p.compact).toBe(true)
    expect(p.autoOpenEditor).toBe(true)
  })

  it('passes the required resource, not just its id', () => {
    const p = conv(build())
    expect(p.resource).toEqual({ id: 10, ableToAddReview: true })
    expect(p.resourceId).toBe(10)
  })

  // The composer's Review option is gated on this; the backend decides.
  it('forwards the backend review permission', () => {
    expect(conv(build()).canAddReview).toBe(true)
    expect(conv(build({ resource: { id: 10, ableToAddReview: false } })).canAddReview).toBe(false)
  })

  // The portal already scopes its query to the current user, so filtering again
  // would hide the reader's own reviews.
  it('applies the added-by filter for technicians only', () => {
    expect(conv(build()).applyAddedByFilter).toBe(true)
    expect(conv(build({ isPortal: true })).applyAddedByFilter).toBe(false)
  })

  it('gives the empty state knowledge wording rather than the ticket default', () => {
    const p = conv(build())
    expect(p.emptyTitle).toBe('no_reviews_yet')
    expect(p.emptySubtitle).toBe('no_reviews_yet_subtitle')
  })
})
