import { describe, it, expect, vi, beforeEach } from 'vitest'
import { mount, flushPromises } from '@vue/test-utils'

vi.mock('@/composables/useI18n', () => ({
  useI18n: () => ({ t: (k) => k, tc: (k) => k }),
}))

const getAdditionalCommentsApi = vi.fn().mockResolvedValue({ items: [] })
vi.mock('../../user-survey-api', () => ({
  getAdditionalCommentsApi: (...args) => getAdditionalCommentsApi(...args),
}))

import AdditionalCommentsList from '../additional-comments-list.vue'

// FlotoCrudContainer drives the table render — invoke fetchFn on mount and
// render the per-row scoped slots (`additionalComments`, `userId`).
const FlotoCrudContainerStub = {
  name: 'FlotoCrudContainer',
  props: ['fetchFn', 'columns', 'asTable', 'scrollable'],
  data() {
    return { items: [] }
  },
  async mounted() {
    if (this.fetchFn) {
      const res = await this.fetchFn(25, 0)
      this.items = res?.items || []
    }
  },
  template: `
    <div class="stub-FlotoCrudContainer">
      <slot name="before-list" />
      <slot name="form" />
      <template v-for="item in items" :key="item.id">
        <slot name="additionalComments" :item="item" />
        <slot name="userId" :item="item" />
      </template>
    </div>
  `,
}

const mountList = (props = {}) =>
  mount(AdditionalCommentsList, {
    props: { resourceId: 42, ...props },
    global: { stubs: { FlotoCrudContainer: FlotoCrudContainerStub } },
  })

describe('AdditionalCommentsList', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    getAdditionalCommentsApi.mockResolvedValue({ items: [] })
  })

  it('renders without errors', () => {
    const wrapper = mountList()
    expect(wrapper.exists()).toBe(true)
  })

  it('renders the "additional_comments" header in the before-list slot', () => {
    const wrapper = mountList()
    expect(wrapper.text()).toContain('additional_comments')
  })

  it('forwards resourceId to getAdditionalCommentsApi when fetchFn is invoked', async () => {
    mountList({ resourceId: 99 })
    await flushPromises()
    expect(getAdditionalCommentsApi).toHaveBeenCalledWith(99, 25, 0)
  })

  it('renders one row per comment with additionalComments cell text', async () => {
    getAdditionalCommentsApi.mockResolvedValueOnce({
      items: [
        { id: 1, additionalComments: 'Great survey!' },
        { id: 2, additionalComments: 'Could be better' },
      ],
    })
    const wrapper = mountList()
    await flushPromises()
    expect(wrapper.text()).toContain('Great survey!')
    expect(wrapper.text()).toContain('Could be better')
  })

  it('shows --- placeholder when additionalComments is missing', async () => {
    getAdditionalCommentsApi.mockResolvedValueOnce({
      items: [{ id: 1, additionalComments: null }],
    })
    const wrapper = mountList()
    await flushPromises()
    expect(wrapper.text()).toContain('---')
  })

  it('renders FlotoUserDrawer for items with userId', async () => {
    getAdditionalCommentsApi.mockResolvedValueOnce({
      items: [{ id: 1, additionalComments: 'x', userId: 5 }],
    })
    const wrapper = mountList()
    await flushPromises()
    const userDrawer = wrapper.findComponent({ name: 'FlotoUserDrawer' })
    expect(userDrawer.exists()).toBe(true)
    expect(userDrawer.attributes('user-id')).toBe('5')
  })

  it('does NOT render FlotoUserDrawer when userId is missing', async () => {
    getAdditionalCommentsApi.mockResolvedValueOnce({
      items: [{ id: 1, additionalComments: 'x' }],
    })
    const wrapper = mountList()
    await flushPromises()
    expect(wrapper.findComponent({ name: 'FlotoUserDrawer' }).exists()).toBe(false)
  })

  it('renders externalEmail when userId is 0', async () => {
    getAdditionalCommentsApi.mockResolvedValueOnce({
      items: [
        { id: 1, additionalComments: 'x', userId: 0, externalEmail: 'smit.nakrani@motadata.com' },
      ],
    })
    const wrapper = mountList()
    await flushPromises()
    expect(wrapper.findComponent({ name: 'FlotoUserDrawer' }).exists()).toBe(false)
    expect(wrapper.text()).toContain('smit.nakrani@motadata.com')
  })

  it('shows --- placeholder when neither userId nor externalEmail is set', async () => {
    getAdditionalCommentsApi.mockResolvedValueOnce({
      items: [{ id: 1, additionalComments: 'x' }],
    })
    const wrapper = mountList()
    await flushPromises()
    expect(wrapper.text()).toContain('---')
  })

  it('declares resourceId as required Number', () => {
    expect(AdditionalCommentsList.props.resourceId.required).toBe(true)
    expect(AdditionalCommentsList.props.resourceId.type).toBe(Number)
  })

  it('uses defineOptions name = AdditionalCommentsList', () => {
    expect(AdditionalCommentsList.name).toBe('AdditionalCommentsList')
  })
})
