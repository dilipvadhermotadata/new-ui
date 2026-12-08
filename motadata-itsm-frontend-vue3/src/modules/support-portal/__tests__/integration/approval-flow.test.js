import { describe, it, expect, vi, beforeEach } from 'vitest'
import { shallowMount } from '@vue/test-utils'
import { computed, ref } from 'vue'

/**
 * Integration test: Approval Flow
 *
 * Tests the complete approval flow:
 * 1. Approval list renders wrapper component
 * 2. Approval detail renders with back link
 * 3. Props and computed properties work correctly
 */

// Mock external dependencies
vi.mock('vue-router', () => ({
  useRouter: () => ({
    push: vi.fn(),
    replace: vi.fn(),
    currentRoute: { value: { params: {} } },
  }),
  useRoute: () => ({
    params: { id: '1' },
    query: {},
    name: 'support-portal.view-approval',
  }),
}))

vi.mock('@/state/modulesStore', () => ({
  useModulesStore: () => ({
    getRoute: vi.fn((routeName) => ({
      name: `support-portal.${routeName}`,
    })),
  }),
}))

vi.mock('@modules/my-approval/views/list.vue', () => ({
  default: {
    name: 'MyApproval',
    template: '<div class="mock-my-approval"><slot /></div>',
    props: ['viewRouteName'],
  },
}))

vi.mock('@modules/my-approval/views/detail.vue', () => ({
  default: {
    name: 'ApprovalDetail',
    template: '<div class="mock-approval-detail"><slot /></div>',
    props: ['backLink'],
  },
}))

import MyApprovalList from '../../views/my-approval-list.vue'
import ApprovalDetail from '../../views/approval-detail.vue'

describe('Integration: Approval Flow', () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  const globalStubs = {
    FlotoFixedView: { template: '<div><slot /></div>' },
    FlotoPageHeader: { template: '<div />' },
    FlotoContentLoader: { template: '<div><slot /></div>' },
    MCol: { template: '<div><slot /></div>' },
    MButton: { template: '<button><slot /></button>' },
  }

  describe('Approval List', () => {
    it('renders the MyApproval wrapper component', () => {
      const wrapper = shallowMount(MyApprovalList, {
        global: {
          stubs: {
            ...globalStubs,
            MyApproval: {
              name: 'MyApproval',
              template: '<div class="mock-my-approval" />',
              props: ['viewRouteName'],
            },
          },
        },
      })
      expect(wrapper.findComponent({ name: 'MyApproval' }).exists()).toBe(true)
    })

    it('passes view-route-name prop as "view-approval"', () => {
      const wrapper = shallowMount(MyApprovalList, {
        global: {
          stubs: {
            ...globalStubs,
            MyApproval: {
              name: 'MyApproval',
              template: '<div class="mock-my-approval" />',
              props: ['viewRouteName'],
            },
          },
        },
      })
      const myApproval = wrapper.findComponent({ name: 'MyApproval' })
      expect(myApproval.props('viewRouteName')).toBe('view-approval')
    })

    it('has the correct component name', () => {
      expect(MyApprovalList.__name || MyApprovalList.name).toBeDefined()
    })
  })

  describe('Approval Detail', () => {
    it('renders the ApprovalDetail component', () => {
      const wrapper = shallowMount(ApprovalDetail, {
        global: {
          stubs: {
            ...globalStubs,
            ApprovalDetail: {
              name: 'ApprovalDetail',
              template: '<div class="mock-approval-detail" />',
              props: ['backLink'],
            },
          },
        },
      })
      expect(wrapper.findComponent({ name: 'ApprovalDetail' }).exists()).toBe(true)
    })

    it('computes backLink as route to my-approvals', () => {
      const wrapper = shallowMount(ApprovalDetail, {
        global: {
          stubs: {
            ...globalStubs,
            ApprovalDetail: {
              name: 'ApprovalDetail',
              template: '<div class="mock-approval-detail" />',
              props: ['backLink'],
            },
          },
        },
      })
      const detail = wrapper.findComponent({ name: 'ApprovalDetail' })
      expect(detail.props('backLink')).toEqual({
        name: 'support-portal.my-approvals',
      })
    })

    it('has the correct component name', () => {
      expect(ApprovalDetail.__name || ApprovalDetail.name).toBeDefined()
    })

    it('passes backLink prop to child ApprovalDetail component', () => {
      const wrapper = shallowMount(ApprovalDetail, {
        global: {
          stubs: {
            ...globalStubs,
            ApprovalDetail: {
              name: 'ApprovalDetail',
              template: '<div class="mock-approval-detail" />',
              props: ['backLink'],
            },
          },
        },
      })
      const detail = wrapper.findComponent({ name: 'ApprovalDetail' })
      const backLink = detail.props('backLink')
      expect(backLink).toBeTruthy()
      expect(backLink.name).toContain('my-approvals')
    })
  })

  describe('Full flow: list -> detail -> back', () => {
    it('completes the approval navigation cycle', () => {
      // Step 1: Render approval list
      const listWrapper = shallowMount(MyApprovalList, {
        global: {
          stubs: {
            ...globalStubs,
            MyApproval: {
              name: 'MyApproval',
              template: '<div class="mock-my-approval" />',
              props: ['viewRouteName'],
            },
          },
        },
      })
      const myApproval = listWrapper.findComponent({ name: 'MyApproval' })
      expect(myApproval.exists()).toBe(true)
      expect(myApproval.props('viewRouteName')).toBe('view-approval')

      // Step 2: Render approval detail
      const detailWrapper = shallowMount(ApprovalDetail, {
        global: {
          stubs: {
            ...globalStubs,
            ApprovalDetail: {
              name: 'ApprovalDetail',
              template: '<div class="mock-approval-detail" />',
              props: ['backLink'],
            },
          },
        },
      })
      const detail = detailWrapper.findComponent({ name: 'ApprovalDetail' })
      expect(detail.exists()).toBe(true)

      // Step 3: Verify back link points to approval list
      const backLink = detail.props('backLink')
      expect(backLink.name).toBe('support-portal.my-approvals')
    })
  })
})
