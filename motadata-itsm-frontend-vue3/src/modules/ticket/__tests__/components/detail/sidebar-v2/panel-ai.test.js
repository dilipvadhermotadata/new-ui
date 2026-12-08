import { describe, it, expect, vi, beforeEach } from 'vitest'
import { shallowMount, flushPromises } from '@vue/test-utils'

vi.mock('@/composables/useI18n', () => ({
  useI18n: () => ({
    t: (k) => k,
    tc: (k) => k,
  }),
}))

vi.mock('vue-router', () => ({
  useRouter: () => ({
    resolve: (route) => ({ href: `/resolved${route?.params?.id ?? ''}` }),
  }),
}))

vi.mock('@/state/auth/helpers', () => ({
  useAuthComputed: () => ({ isPortalLogin: { value: false } }),
}))

vi.mock('@/utils/status', () => ({
  KnowledgeStatusOptions: () => [
    { text: 'Published', key: 'published' },
    { text: 'Draft', key: 'draft' },
  ],
}))

vi.mock('@/constants', () => ({
  default: { RELEASE: 'release', KNOWLEDGE: 'knowledge' },
}))

vi.mock('@/modules', () => ({
  default: {
    getModuleRoute: vi.fn((moduleName, routeName, args) => ({
      name: `${moduleName}.${routeName}`,
      params: args?.params,
    })),
  },
}))

const relatedKnowledgeMock = vi.fn()
vi.mock('@/modules/knowledge/knowledge-api', () => ({
  relatedKnowledgeForCreateTicketApi: (...args) => relatedKnowledgeMock(...args),
}))

import PanelAi from '@/modules/ticket/components/detail/sidebar-v2/panel-ai.vue'

const state = (wrapper) => wrapper.vm.$.setupState

// Renders the InsertKnowledge trigger slot so the "card-action" button inside
// it (the real click target) actually mounts under shallowMount.
const insertKnowledgeStub = {
  name: 'InsertKnowledge',
  props: {
    resource: { type: Object, default: () => ({}) },
    disabled: { type: Boolean, default: false },
    title: { type: String, default: '' },
  },
  template: '<div><slot name="trigger" :show-drawer="showDrawer" /></div>',
  methods: {
    showDrawer() {
      this.$emit('drawer-shown')
    },
  },
}

function mountPanel(props = {}) {
  return shallowMount(PanelAi, {
    props: {
      resourceId: 1,
      moduleName: 'request',
      resource: { subject: 'Cannot login', description: 'Password reset fails' },
      ...props,
    },
    global: { stubs: { InsertKnowledge: insertKnowledgeStub } },
  })
}

beforeEach(() => {
  relatedKnowledgeMock.mockReset()
  relatedKnowledgeMock.mockResolvedValue({ items: [] })
})

describe('PanelAi — suggested knowledge', () => {
  it('fetches and renders a SuggestionRow per suggested article', async () => {
    relatedKnowledgeMock.mockResolvedValue({
      items: [{ id: 1, name: 'KB-1', subject: 'Reset password', status: 'published', owner: 9 }],
    })
    const wrapper = mountPanel()
    await flushPromises()
    expect(wrapper.findAllComponents({ name: 'SuggestionRow' })).toHaveLength(1)
    expect(state(wrapper).loadingKnowledge).toBe(false)
  })

  it('shows the empty state when the search returns nothing', async () => {
    const wrapper = mountPanel()
    await flushPromises()
    expect(wrapper.findAllComponents({ name: 'SuggestionRow' })).toHaveLength(0)
    expect(wrapper.findComponent({ name: 'DetailEmptyState' }).exists()).toBe(true)
  })

  it('skips the API call, and clears loading, when the ticket has no subject/description', async () => {
    const wrapper = mountPanel({ resource: {} })
    await flushPromises()
    expect(relatedKnowledgeMock).not.toHaveBeenCalled()
    expect(state(wrapper).loadingKnowledge).toBe(false)
  })

  it('passes the suggested count to the SidebarCard', async () => {
    relatedKnowledgeMock.mockResolvedValue({
      items: [
        { id: 1, name: 'KB-1', subject: 'A', status: 'published', owner: 1 },
        { id: 2, name: 'KB-2', subject: 'B', status: 'draft', owner: 2 },
      ],
    })
    const wrapper = mountPanel()
    await flushPromises()
    const card = wrapper.findAllComponents({ name: 'SidebarCard' })[0]
    expect(card.props('count')).toBe(2)
  })

  it('opens the article in a new tab from a SuggestionRow activate', async () => {
    relatedKnowledgeMock.mockResolvedValue({
      items: [{ id: 42, name: 'KB-1', subject: 'A', status: 'published', owner: 1 }],
    })
    const wrapper = mountPanel()
    await flushPromises()
    const openSpy = vi.spyOn(window, 'open').mockImplementation(() => null)
    await wrapper.findComponent({ name: 'SuggestionRow' }).vm.$emit('activate')
    expect(openSpy).toHaveBeenCalledWith('/resolved42', '_blank', 'noopener')
    openSpy.mockRestore()
  })
})

describe('PanelAi — similar tickets gating', () => {
  it('shows SimilarTicketsCard only when enabled, not a release, and not from the service catalog', async () => {
    const enabled = mountPanel({ isSimilarityEnabled: true, moduleName: 'request' })
    await flushPromises()
    expect(enabled.findComponent({ name: 'SimilarTicketsCard' }).exists()).toBe(true)

    const disabled = mountPanel({ isSimilarityEnabled: false, moduleName: 'request' })
    await flushPromises()
    expect(disabled.findComponent({ name: 'SimilarTicketsCard' }).exists()).toBe(false)

    const release = mountPanel({ isSimilarityEnabled: true, moduleName: 'release' })
    await flushPromises()
    expect(release.findComponent({ name: 'SimilarTicketsCard' }).exists()).toBe(false)

    const fromCatalog = mountPanel({
      isSimilarityEnabled: true,
      moduleName: 'request',
      resource: { serviceCatalogId: 5 },
    })
    await flushPromises()
    expect(fromCatalog.findComponent({ name: 'SimilarTicketsCard' }).exists()).toBe(false)
  })

  it('forwards relation-added from SimilarTicketsCard', async () => {
    const wrapper = mountPanel({ isSimilarityEnabled: true })
    await flushPromises()
    wrapper.findComponent({ name: 'SimilarTicketsCard' }).vm.$emit('relation-added', { id: 3 })
    expect(wrapper.emitted('relation-added')).toEqual([[{ id: 3 }]])
  })
})

describe('PanelAi — InsertKnowledge trigger / card-action button', () => {
  it('renders the "view_all_knowledge" card-action button from the InsertKnowledge trigger slot', async () => {
    const wrapper = mountPanel()
    await flushPromises()
    const button = wrapper
      .findAllComponents({ name: 'MButton' })
      .find((b) => b.text() === 'view_all_knowledge')
    expect(button).toBeTruthy()
    expect(button.attributes('variant')).toBe('card-action')
  })

  it('clicking it invokes the showDrawer function handed down by InsertKnowledge', async () => {
    const wrapper = mountPanel()
    await flushPromises()
    const insertKnowledge = wrapper.findComponent({ name: 'InsertKnowledge' })
    const button = wrapper
      .findAllComponents({ name: 'MButton' })
      .find((b) => b.text() === 'view_all_knowledge')
    await button.trigger('click')
    expect(insertKnowledge.emitted('drawer-shown')).toBeTruthy()
  })

  it('marks the InsertKnowledge drawer disabled (read-only view)', async () => {
    const wrapper = mountPanel()
    await flushPromises()
    expect(wrapper.findComponent({ name: 'InsertKnowledge' }).props('disabled')).toBe(true)
  })
})
