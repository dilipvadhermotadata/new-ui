import { describe, it, expect, vi, beforeEach } from 'vitest'
import { shallowMount } from '@vue/test-utils'

// ── Hoisted mocks ──
const { mockGetUnAnswerBotResponseApi } = vi.hoisted(() => ({
  mockGetUnAnswerBotResponseApi: vi.fn().mockResolvedValue({ items: [], total: 0 }),
}))

vi.mock('@/composables/useI18n', () => ({
  useI18n: () => ({ t: (k) => k, tc: (k) => k }),
}))

vi.mock('@/components/chat/chat-api', () => ({
  getUnAnswerBotResponseApi: mockGetUnAnswerBotResponseApi,
}))

vi.mock('../un-answer-bot-response-drawer.vue', () => ({
  default: {
    name: 'UnAnswerBotResponseDrawer',
    props: ['item'],
    template: '<div class="un-answer-drawer-stub" />',
  },
}))

import UnAnswerBotResponse from '../un-answer-bot-response.vue'

const mockCrudItem = {
  id: 1,
  message: 'Why is the sky blue?',
  chatInfoIds: [10, 20, 30],
}

const CrudStub = {
  name: 'FlotoCrudContainer',
  props: ['fetchFn', 'columns', 'asTable'],
  template: `<div class="crud-container">
    <slot name="message" :item="mockItem" />
    <slot name="chatInfoIds" :item="mockItem" />
  </div>`,
  data() {
    return { mockItem: mockCrudItem }
  },
  methods: {
    refresh() {},
  },
}

describe('components/un-answer-bot-response.vue (colocated)', () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  const mount = () =>
    shallowMount(UnAnswerBotResponse, {
      global: { stubs: { FlotoCrudContainer: CrudStub } },
    })

  describe('component identity', () => {
    it('renders without errors', () => {
      const wrapper = mount()
      expect(wrapper.exists()).toBe(true)
    })

    it('has the component name UnAnswerBotResponse', () => {
      expect(UnAnswerBotResponse.name || UnAnswerBotResponse.__name).toBe('UnAnswerBotResponse')
    })
  })

  describe('columns', () => {
    it('passes 2 columns to FlotoCrudContainer', () => {
      const wrapper = mount()
      const crud = wrapper.findComponent({ name: 'FlotoCrudContainer' })
      const columns = crud.props('columns')
      expect(columns.length).toBe(2)
    })

    it('has "message" as first column key', () => {
      const wrapper = mount()
      const crud = wrapper.findComponent({ name: 'FlotoCrudContainer' })
      expect(crud.props('columns')[0].key).toBe('message')
    })

    it('has "chatInfoIds" as second column key', () => {
      const wrapper = mount()
      const crud = wrapper.findComponent({ name: 'FlotoCrudContainer' })
      expect(crud.props('columns')[1].key).toBe('chatInfoIds')
    })

    it('"chatInfoIds" column has width 120px', () => {
      const wrapper = mount()
      const crud = wrapper.findComponent({ name: 'FlotoCrudContainer' })
      expect(crud.props('columns')[1].width).toBe('120px')
    })
  })

  describe('fetchFn', () => {
    it('calls getUnAnswerBotResponseApi with limit and offset', async () => {
      const wrapper = mount()
      const crud = wrapper.findComponent({ name: 'FlotoCrudContainer' })
      const fetchFn = crud.props('fetchFn')
      await fetchFn(25, 10)
      expect(mockGetUnAnswerBotResponseApi).toHaveBeenCalledWith(25, 10)
    })

    it('passes through pagination params correctly', async () => {
      const wrapper = mount()
      const crud = wrapper.findComponent({ name: 'FlotoCrudContainer' })
      const fetchFn = crud.props('fetchFn')
      await fetchFn(50, 0)
      expect(mockGetUnAnswerBotResponseApi).toHaveBeenCalledWith(50, 0)
    })

    it('returns the API result', async () => {
      const expected = { items: [mockCrudItem], total: 1 }
      mockGetUnAnswerBotResponseApi.mockResolvedValueOnce(expected)
      const wrapper = mount()
      const crud = wrapper.findComponent({ name: 'FlotoCrudContainer' })
      const result = await crud.props('fetchFn')(10, 0)
      expect(result).toEqual(expected)
    })
  })

  describe('message slot', () => {
    it('renders message text in the message slot', () => {
      const wrapper = mount()
      expect(wrapper.text()).toContain('Why is the sky blue?')
    })
  })

  describe('chatInfoIds slot', () => {
    it('renders UnAnswerBotResponseDrawer in the chatInfoIds slot', () => {
      const wrapper = mount()
      expect(wrapper.findComponent({ name: 'UnAnswerBotResponseDrawer' }).exists()).toBe(true)
    })

    it('passes the item to UnAnswerBotResponseDrawer', () => {
      const wrapper = mount()
      const drawer = wrapper.findComponent({ name: 'UnAnswerBotResponseDrawer' })
      if (drawer.exists()) {
        expect(drawer.props('item')).toEqual(mockCrudItem)
      }
    })
  })

  describe('paginatedCrudRef', () => {
    it('FlotoCrudContainer receives a fetchFn prop', () => {
      const wrapper = mount()
      const crud = wrapper.findComponent({ name: 'FlotoCrudContainer' })
      expect(typeof crud.props('fetchFn')).toBe('function')
    })
  })
})
