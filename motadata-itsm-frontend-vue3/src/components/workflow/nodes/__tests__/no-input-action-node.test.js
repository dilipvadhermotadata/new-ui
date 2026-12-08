import { describe, it, expect, vi, afterEach } from 'vitest'
import { shallowMount } from '@vue/test-utils'

vi.mock('vue-router', () => ({
  useRouter: () => ({ push: vi.fn() }),
  useRoute: () => ({ params: {} }),
}))
vi.mock('@/composables/useI18n', () => ({
  useI18n: () => ({ t: (k) => k, tc: (k) => k, __t: (k) => k }),
}))
vi.mock('@/constants', () => ({
  default: { ADMIN: 'admin', AUTO_TICKET_CREATE: 'auto_ticket_create' },
}))

import NoInputActionNode from '../action/no-input-action-node/no-input-action-node.vue'

function createWrapper(propsOverrides = {}, canvasCtxOverrides = {}) {
  return shallowMount(NoInputActionNode, {
    props: {
      modelValue: {},
      ...propsOverrides,
    },
    global: {
      provide: {
        canvasContext: {
          selectedNode: {
            id: 'n1',
            attributes: {
              nodeActionPropKey: 'approval_reminder',
              nodeActionCategory: { key: 'request' },
            },
          },
          actionNodeSupportedActions: {
            request: [
              {
                type: 'approval_reminder',
                supportedGroupTypes: ['approval_reminder'],
              },
            ],
          },
          ...canvasCtxOverrides,
        },
      },
    },
  })
}

describe('NoInputActionNode', () => {
  afterEach(() => vi.restoreAllMocks())

  it('renders nothing for action types other than archive_user', () => {
    const wrapper = createWrapper()
    expect(wrapper.find('span').exists()).toBe(false)
    expect(wrapper.html()).toBe('<!--v-if-->')
  })

  it('renders the clear-details-on-archive checkbox group for archive_user', () => {
    const wrapper = createWrapper(
      {},
      {
        selectedNode: {
          id: 'n1',
          attributes: {
            nodeActionPropKey: 'archive_user',
            nodeActionCategory: { key: 'request' },
          },
        },
      }
    )
    expect(wrapper.find('.stub-FlotoFormItem').exists()).toBe(true)
  })

  it('has the correct component name', () => {
    expect(NoInputActionNode.name || NoInputActionNode.__name).toMatch(/NoInputActionNode/i)
  })

  it('emits description-change on mount', async () => {
    const wrapper = createWrapper()
    await wrapper.vm.$nextTick()
    const emitted = wrapper.emitted('description-change')
    expect(emitted).toBeTruthy()
  })

  it('emits output-change on mount', async () => {
    const wrapper = createWrapper()
    await wrapper.vm.$nextTick()
    const emitted = wrapper.emitted('output-change')
    expect(emitted).toBeTruthy()
  })
})
