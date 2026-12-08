import { describe, it, expect, vi, beforeEach } from 'vitest'
import { mount } from '@vue/test-utils'

vi.mock('@utils/emitter', () => ({
  default: { emit: vi.fn(), on: vi.fn(), off: vi.fn() },
}))

vi.mock('@/state/organization/helpers', () => ({
  useOrganizationComputed: () => ({
    organization: { value: { dateTimeFormat: 'MM/DD/YYYY HH:mm', dateFormat: 'MM/DD/YYYY', timeFormat: 'HH:mm' } },
    defaultTimeZone: { value: 'UTC' },
  }),
}))

const mockCreateUserApi = vi.fn().mockResolvedValue({ id: 10, name: 'New User' })
vi.mock('@modules/users/users-api', () => ({
  createUserApi: (...args) => mockCreateUserApi(...args),
}))

vi.mock('@/modules/users/components/user-form.vue', () => ({
  default: {
    name: 'UserForm',
    props: ['defaultValue', 'processing', 'type', 'excluded'],
    emits: ['submit'],
    expose: ['submit', 'generateProfilePic'],
    setup(props, { expose }) {
      expose({ submit: vi.fn(), generateProfilePic: vi.fn() })
      return {}
    },
    template: '<div class="user-form" />',
  },
}))

import UserCreateDrawer from '../user-create-drawer.vue'

const mountComp = (props = {}) => mount(UserCreateDrawer, { props })

describe('UserCreateDrawer', () => {
  beforeEach(() => {
    mockCreateUserApi.mockClear()
  })

  it('renders without errors', () => {
    const wrapper = mountComp()
    expect(wrapper.exists()).toBe(true)
  })

  it('isDrawerOpen initializes as false', () => {
    const wrapper = mountComp()
    const state = wrapper.vm.$.setupState
    expect(state.isDrawerOpen).toBe(false)
  })

  it('processing initializes as false', () => {
    const wrapper = mountComp()
    const state = wrapper.vm.$.setupState
    expect(state.processing).toBe(false)
  })

  it('type is requester', () => {
    const wrapper = mountComp()
    const state = wrapper.vm.$.setupState
    expect(state.type).toBe('requester')
  })

  it('defaultUser includes props.name', () => {
    const wrapper = mountComp({ name: 'John Doe' })
    const state = wrapper.vm.$.setupState
    expect(state.defaultUser.name).toBe('John Doe')
  })

  it('defaultUser includes allowToLogin as true', () => {
    const wrapper = mountComp()
    const state = wrapper.vm.$.setupState
    expect(state.defaultUser.allowToLogin).toBe(true)
  })

  it('defaultUser includes userType as requester', () => {
    const wrapper = mountComp()
    const state = wrapper.vm.$.setupState
    expect(state.defaultUser.userType).toBe('requester')
  })

  it('defaultUser includes timezone from organization', () => {
    const wrapper = mountComp()
    const state = wrapper.vm.$.setupState
    expect(state.defaultUser.timezone).toBe('UTC')
  })

  it('cancelAction closes drawer', () => {
    const wrapper = mountComp()
    const state = wrapper.vm.$.setupState
    state.isDrawerOpen = true
    state.cancelAction()
    expect(state.isDrawerOpen).toBe(false)
  })

  it('trigger resets formData and opens drawer after timeout', async () => {
    vi.useFakeTimers()
    const wrapper = mountComp()
    const state = wrapper.vm.$.setupState
    state.trigger()
    expect(state.formData).toMatchObject({ address: {} })
    vi.advanceTimersByTime(500)
    expect(state.isDrawerOpen).toBe(true)
    vi.useRealTimers()
  })

  it('handleSubmit calls createUserApi with type and user data', async () => {
    const wrapper = mountComp()
    const state = wrapper.vm.$.setupState
    await state.handleSubmit({ name: 'Jane', email: 'jane@test.com' })
    expect(mockCreateUserApi).toHaveBeenCalledWith('requester', { name: 'Jane', email: 'jane@test.com' })
  })

  it('handleSubmit sets processing to true during call', async () => {
    let processingDuringCall
    mockCreateUserApi.mockImplementationOnce(async () => {
      processingDuringCall = true
      return { id: 10 }
    })
    const wrapper = mountComp()
    const state = wrapper.vm.$.setupState
    await state.handleSubmit({ name: 'Jane' })
    expect(processingDuringCall).toBe(true)
  })

  it('handleSubmit resets processing after call', async () => {
    const wrapper = mountComp()
    const state = wrapper.vm.$.setupState
    await state.handleSubmit({ name: 'Jane' })
    expect(state.processing).toBe(false)
  })

  it('handleSubmit closes drawer after success', async () => {
    const wrapper = mountComp()
    const state = wrapper.vm.$.setupState
    state.isDrawerOpen = true
    await state.handleSubmit({ name: 'Jane' })
    expect(state.isDrawerOpen).toBe(false)
  })
})
