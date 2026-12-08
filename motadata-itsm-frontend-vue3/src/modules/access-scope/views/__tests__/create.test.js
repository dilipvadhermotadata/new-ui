import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest'
import { mount, flushPromises, config } from '@vue/test-utils'

const { getAccessScopeApi, createAccessScopeApi, routerPush, getModuleRoute } = vi.hoisted(() => ({
  getAccessScopeApi: vi.fn(),
  createAccessScopeApi: vi.fn(),
  routerPush: vi.fn(),
  getModuleRoute: vi.fn((_, action, opts) =>
    action ? { name: action, ...opts } : { name: 'custom-scope-list' }
  ),
}))

vi.mock('@/composables/useI18n', () => ({
  useI18n: () => ({ t: (k, p) => (p ? `${k}:${JSON.stringify(p)}` : k), tc: (k) => k }),
}))

vi.mock('vue-router', () => ({
  useRouter: () => ({ push: routerPush }),
}))

vi.mock('@/composables/useModules', () => ({
  useModules: () => ({ getModuleRoute }),
}))

vi.mock('../../access-scope-api.js', () => ({
  getAccessScopeApi,
  createAccessScopeApi,
}))

vi.mock('../../components/access-scope-assign-form.vue', () => ({
  default: {
    name: 'AccessScopeAssignForm',
    props: ['modelValue'],
    emits: ['update:modelValue'],
    template: '<div class="stub-AccessScopeAssignForm" />',
    setup(_, { emit }) {
      return { add: (holders) => emit('update:modelValue', holders) }
    },
  },
}))

vi.mock('../../components/access-scope-configuration-form.vue', () => ({
  default: {
    name: 'AccessScopeConfigurationForm',
    props: ['defaultValue'],
    emits: ['save'],
    template: '<div class="stub-AccessScopeConfigurationForm" />',
    setup(_, { expose, emit }) {
      expose({ submit: vi.fn() })
      return { fire: (data) => emit('save', data) }
    },
  },
}))

import Create from '../create.vue'

// The real scroll view exposes scrollToTop, which a tab change calls; the shared stub doesn't.
const scrollToTop = vi.fn()
// The Name/Description form submits on Create; like the real one, it emits only when valid.
let detailsValid = true
config.global.stubs = {
  ...config.global.stubs,
  FlotoScrollView: {
    template: '<div><slot /></div>',
    setup: (_, { expose }) => expose({ scrollToTop }),
  },
  FlotoForm: {
    name: 'FlotoForm',
    emits: ['submit'],
    template: '<form><slot /></form>',
    setup: (_, { expose, emit }) => expose({ submit: () => detailsValid && emit('submit') }),
  },
}

// create.vue reads window.history.state during setup, which is how the list passes a clone id.
const setHistoryState = (state) => window.history.replaceState(state, '')

const mountCreate = async () => {
  const wrapper = mount(Create)
  await flushPromises()
  return wrapper
}

const state = (wrapper) => wrapper.vm.$.setupState
const form = (wrapper) => wrapper.findComponent({ name: 'AccessScopeConfigurationForm' })
const assignForm = (wrapper) => wrapper.findComponent({ name: 'AccessScopeAssignForm' })
const openAssignTab = async (wrapper) => {
  wrapper.findComponent({ name: 'MTab' }).vm.$emit('update:activeKey', 'assign')
  await wrapper.vm.$nextTick()
}
const picked = { technicianIds: [4, 5], technicianGroupIds: [8] }
const formItem = (wrapper, id) =>
  wrapper.findAllComponents({ name: 'FlotoFormItem' }).find((item) => item.attributes('id') === id)

describe('views/create.vue', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    detailsValid = true
    setHistoryState(null)
    getAccessScopeApi.mockResolvedValue({
      id: 9,
      name: 'Ops',
      description: 'desc',
      defaultScope: true,
      technicianCount: 4,
      modules: [{ moduleName: 'request' }],
    })
    createAccessScopeApi.mockResolvedValue({ id: 61 })
  })

  afterEach(() => setHistoryState(null))

  describe('a blank scope', () => {
    it('renders without errors', async () => {
      expect((await mountCreate()).exists()).toBe(true)
    })

    it('starts from empty defaults and reads nothing', async () => {
      const wrapper = await mountCreate()

      expect(state(wrapper).details).toEqual({ name: '', description: '' })
      expect(state(wrapper).defaultData).toEqual({ defaultScope: false, modules: [] })
      expect(getAccessScopeApi).not.toHaveBeenCalled()
    })

    it('is not loading, so the form shows straight away', async () => {
      const wrapper = await mountCreate()

      expect(state(wrapper).loading).toBe(false)
      expect(form(wrapper).exists()).toBe(true)
    })
  })

  describe('cloning', () => {
    beforeEach(() => setHistoryState({ cloningId: 9 }))

    it('reads the scope it was asked to clone', async () => {
      await mountCreate()

      expect(getAccessScopeApi).toHaveBeenCalledWith(9)
    })

    it('loads first, then shows the form', async () => {
      const wrapper = mount(Create)
      expect(state(wrapper).loading).toBe(true)

      await flushPromises()

      expect(state(wrapper).loading).toBe(false)
    })

    it('marks the name as a copy', async () => {
      const wrapper = await mountCreate()

      expect(state(wrapper).details.name).toBe('copy_of_name:{"name":"Ops"}')
    })

    it('carries over the description and the module entries', async () => {
      const wrapper = await mountCreate()

      expect(state(wrapper).details.description).toBe('desc')
      expect(state(wrapper).defaultData.modules).toEqual([{ moduleName: 'request' }])
    })

    // A clone is a new scope: it must not inherit default status or the holders.
    it('never inherits default status', async () => {
      const wrapper = await mountCreate()

      expect(state(wrapper).defaultData.defaultScope).toBe(false)
    })

    it('leaves the holders behind', async () => {
      const wrapper = await mountCreate()

      expect(state(wrapper).defaultData).not.toHaveProperty('technicianCount')
      expect(state(wrapper).defaultData).not.toHaveProperty('id')
    })

    it('stops loading even when the read rejects', async () => {
      getAccessScopeApi.mockRejectedValueOnce(new Error('boom'))
      const wrapper = mount(Create)
      await flushPromises()

      expect(state(wrapper).loading).toBe(false)
    })
  })

  describe('saving', () => {
    // One call creates the scope with its holders, as a role is saved with its users.
    it('POSTs the form payload with empty holders when none was picked, then navigates back', async () => {
      const wrapper = await mountCreate()
      formItem(wrapper, 'name-input').vm.$emit('update:modelValue', 'New')
      formItem(wrapper, 'description-input').vm.$emit('update:modelValue', 'For ops')

      form(wrapper).vm.fire({ modules: [] })
      await flushPromises()

      expect(createAccessScopeApi).toHaveBeenCalledTimes(1)
      expect(createAccessScopeApi).toHaveBeenCalledWith(
        { name: 'New', description: 'For ops', modules: [] },
        { technicianIds: [], technicianGroupIds: [] }
      )
      expect(routerPush).toHaveBeenCalledWith({ name: 'custom-scope-list' })
    })

    it('sends the picked holders with the scope in the same call, then navigates back', async () => {
      const wrapper = await mountCreate()
      await openAssignTab(wrapper)
      assignForm(wrapper).vm.add(picked)

      form(wrapper).vm.fire({ modules: [] })
      await flushPromises()

      expect(createAccessScopeApi).toHaveBeenCalledTimes(1)
      expect(createAccessScopeApi).toHaveBeenCalledWith(expect.anything(), picked)
      expect(routerPush).toHaveBeenCalledWith({ name: 'custom-scope-list' })
    })

    // Holders are saved only by Create.
    it('saves nothing on an Add', async () => {
      const wrapper = await mountCreate()
      await openAssignTab(wrapper)

      assignForm(wrapper).vm.add(picked)
      await flushPromises()

      expect(form(wrapper).vm.submit).not.toHaveBeenCalled()
      expect(createAccessScopeApi).not.toHaveBeenCalled()
    })

    it('clears processing even when the save rejects', async () => {
      const wrapper = await mountCreate()
      createAccessScopeApi.mockRejectedValueOnce(new Error('boom'))

      form(wrapper).vm.fire({ name: 'New' })
      await flushPromises()

      expect(state(wrapper).processing).toBe(false)
      expect(routerPush).not.toHaveBeenCalled()
    })

    it('submits through the form rather than posting directly', async () => {
      const wrapper = await mountCreate()

      state(wrapper).submitForm()

      expect(form(wrapper).vm.submit).toHaveBeenCalled()
      expect(createAccessScopeApi).not.toHaveBeenCalled()
    })

    it('stops at a failing Name or Description, before the configuration form', async () => {
      detailsValid = false
      const wrapper = await mountCreate()

      state(wrapper).submitForm()

      expect(form(wrapper).vm.submit).not.toHaveBeenCalled()
    })
  })

  // Above the tabs, so the scope stays in view while it is assigned.
  it('shows Name and Description on the Assign tab too', async () => {
    const wrapper = await mountCreate()

    await openAssignTab(wrapper)

    expect(wrapper.find('#name-input').isVisible()).toBe(true)
    expect(wrapper.find('#description-input').isVisible()).toBe(true)
  })

  // The page scrolls as a whole; a rail pick starts the next module at the top.
  it('resets the page scroll when the form switches module', async () => {
    const scrollToTop = vi.fn()
    const wrapper = mount(Create, {
      global: {
        stubs: {
          FlotoScrollView: {
            template: '<div><slot /></div>',
            setup: (_, { expose }) => expose({ scrollToTop }),
          },
        },
      },
    })
    await flushPromises()

    form(wrapper).vm.$emit('module-change')

    expect(scrollToTop).toHaveBeenCalledTimes(1)
  })

  it('resets the page scroll when the tab changes, either way', async () => {
    const wrapper = mount(Create)
    await flushPromises()
    const tabs = wrapper.findComponent({ name: 'MTab' })

    tabs.vm.$emit('update:activeKey', 'assign')
    await wrapper.vm.$nextTick()
    tabs.vm.$emit('update:activeKey', 'configuration')
    await wrapper.vm.$nextTick()

    expect(scrollToTop).toHaveBeenCalledTimes(2)
  })

  // The scroll view re-measures only when its child resizes, so the configuration must grow;
  // the Assign list fills the page and collapses without the full height.
  it('pins the content height only on the Assign tab', async () => {
    const wrapper = mount(Create)
    await flushPromises()
    const loader = () => wrapper.findComponent({ name: 'FlotoContentLoader' })

    expect(loader().classes()).not.toContain('h-full')
    wrapper.findComponent({ name: 'MTab' }).vm.$emit('update:activeKey', 'assign')
    await wrapper.vm.$nextTick()
    expect(loader().classes()).toContain('h-full')
  })

  // The global page-header stub drops its slots, so the header buttons need a local one.
  describe('header buttons', () => {
    const mountWithHeader = async () => {
      const wrapper = mount(Create, {
        global: {
          stubs: {
            FlotoPageHeader: { template: '<div><slot /><slot name="after-title" /></div>' },
          },
        },
      })
      await flushPromises()
      return wrapper
    }

    it('submits the form from the Create button', async () => {
      const wrapper = await mountWithHeader()

      await wrapper.find('#create-btn').trigger('click')

      expect(form(wrapper).vm.submit).toHaveBeenCalled()
    })

    it('labels the button Create and sends Cancel back to the list', async () => {
      const wrapper = await mountWithHeader()

      expect(wrapper.find('#create-btn').text()).toBe('create')
      const cancel = wrapper
        .findAllComponents({ name: 'FlotoLink' })
        .find((link) => link.attributes('id') === 'cancel-btn')
      expect(cancel.text()).toBe('cancel')
      expect(cancel.vm.$attrs.to).toEqual({ name: 'custom-scope-list' })
    })
  })

  describe('tabs', () => {
    it('opens on Scope Configuration with Assign Scope beside it', async () => {
      const wrapper = await mountCreate()

      expect(state(wrapper).activeTab).toBe('configuration')
      expect(wrapper.findAllComponents({ name: 'MTabPane' })).toHaveLength(2)
      expect(assignForm(wrapper).exists()).toBe(false)
    })

    it('starts the Assign tab with nobody picked', async () => {
      const wrapper = await mountCreate()

      await openAssignTab(wrapper)

      expect(assignForm(wrapper).props('modelValue')).toEqual({
        technicianIds: [],
        technicianGroupIds: [],
      })
    })

    // The configuration form seeds itself once, so unmounting it would drop what was typed.
    it('keeps the configuration form mounted, only hidden, on the Assign tab', async () => {
      const wrapper = await mountCreate()
      const before = form(wrapper).vm.$.uid

      await openAssignTab(wrapper)

      expect(form(wrapper).exists()).toBe(true)
      expect(form(wrapper).isVisible()).toBe(false)
      expect(form(wrapper).vm.$.uid).toBe(before)
    })

    it('keeps what was picked across a round trip through the tabs', async () => {
      const wrapper = await mountCreate()
      await openAssignTab(wrapper)
      assignForm(wrapper).vm.add(picked)

      wrapper.findComponent({ name: 'MTab' }).vm.$emit('update:activeKey', 'configuration')
      await wrapper.vm.$nextTick()
      await openAssignTab(wrapper)

      expect(assignForm(wrapper).props('modelValue')).toEqual(picked)
    })

    // Each mount of the Assign form reloads every role and scope for its pills.
    it('keeps the Assign form across a round trip instead of remounting it', async () => {
      const wrapper = await mountCreate()
      await openAssignTab(wrapper)
      const before = assignForm(wrapper).vm.$.uid

      wrapper.findComponent({ name: 'MTab' }).vm.$emit('update:activeKey', 'configuration')
      await wrapper.vm.$nextTick()
      await openAssignTab(wrapper)

      expect(assignForm(wrapper).vm.$.uid).toBe(before)
    })

    // A failed check already shows "Validation failed", so the page needn't jump tabs.
    it('submits from the Assign tab without leaving it', async () => {
      const wrapper = await mountCreate()
      await openAssignTab(wrapper)

      state(wrapper).submitForm()
      await wrapper.vm.$nextTick()

      expect(state(wrapper).activeTab).toBe('assign')
      expect(form(wrapper).vm.submit).toHaveBeenCalled()
    })
  })

  describe('back route', () => {
    it('resolves the list route from the module registry', async () => {
      const wrapper = await mountCreate()

      // Read first: the computed is lazy, and the stubbed header renders no slot that reads it.
      expect(state(wrapper).backRoute).toEqual({ name: 'custom-scope-list' })
      expect(getModuleRoute).toHaveBeenCalledWith('access-scope')
    })
  })
})

// Bug 50369: this page's condition pickers mount at document.body, and Ant never
// repositions a body-mounted overlay when an inner scroll region scrolls.
describe('scroll viewport popup tracking (Bug 50369)', () => {
  it('keeps v-floto-popup-scroll on the scroll view', () => {
    const source = readFileSync(
      resolve(process.cwd(), 'src/modules/access-scope/views/create.vue'),
      'utf-8'
    )
    expect(source).toMatch(/<FlotoScrollView[^>]*v-floto-popup-scroll/)
  })
})
