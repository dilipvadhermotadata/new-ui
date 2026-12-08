import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { describe, it, expect, vi, beforeEach } from 'vitest'
import { mount, flushPromises, config } from '@vue/test-utils'

const { getAccessScopeApi, updateAccessScopeApi, routerPush, getModuleRoute, routeRef } =
  vi.hoisted(() => ({
    getAccessScopeApi: vi.fn(),
    updateAccessScopeApi: vi.fn(),
    routerPush: vi.fn(),
    getModuleRoute: vi.fn(() => ({ name: 'custom-scope-list' })),
    routeRef: { params: { id: '52' }, query: {} },
  }))

vi.mock('@/composables/useI18n', () => ({
  useI18n: () => ({ t: (k, p) => (p ? `${k}:${JSON.stringify(p)}` : k), tc: (k) => k }),
}))

vi.mock('vue-router', () => ({
  useRoute: () => routeRef,
  useRouter: () => ({ push: routerPush }),
}))

vi.mock('@/composables/useModules', () => ({
  useModules: () => ({ getModuleRoute }),
}))

vi.mock('../../access-scope-api.js', () => ({
  getAccessScopeApi,
  updateAccessScopeApi,
}))

// The configuration form exposes submit() for the page's Update button; the assign form changes
// the holders through its v-model.
vi.mock('../../components/access-scope-configuration-form.vue', () => ({
  default: {
    name: 'AccessScopeConfigurationForm',
    props: ['defaultValue'],
    emits: ['save', 'invalid'],
    template: '<div class="stub-AccessScopeConfigurationForm" />',
    setup(_, { expose, emit }) {
      expose({ submit: vi.fn() })
      return { fire: (data) => emit('save', data) }
    },
  },
}))
vi.mock('../../components/access-scope-assign-form.vue', () => ({
  default: {
    name: 'AccessScopeAssignForm',
    props: { modelValue: Object, scopeDisabled: Boolean },
    emits: ['update:modelValue'],
    template: '<div class="stub-AccessScopeAssignForm" />',
    setup(_, { emit }) {
      // An Add or Remove, as the real form hands it on.
      return { change: (holders) => emit('update:modelValue', holders) }
    },
  },
}))

import Edit from '../edit.vue'

const scopeResponse = (overrides = {}) => ({
  id: 52,
  name: 'Ops',
  technicianIds: [1, 2],
  technicianGroupIds: [7],
  technicianCount: 2,
  groupCount: 1,
  modules: [],
  ...overrides,
})

// The real scroll view exposes scrollToTop, which a tab change calls; the shared stub doesn't.
const scrollToTop = vi.fn()
// The Name/Description form submits on Update; like the real one, it emits only when valid.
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

// The global page-header stub drops its slots, so the Update/Cancel buttons need a local one.
const mountEdit = async () => {
  const wrapper = mount(Edit, {
    global: {
      stubs: {
        FlotoPageHeader: { template: '<div><slot /><slot name="after-title" /></div>' },
      },
    },
  })
  await flushPromises()
  return wrapper
}

const state = (wrapper) => wrapper.vm.$.setupState
const configForm = (wrapper) => wrapper.findComponent({ name: 'AccessScopeConfigurationForm' })
const assignForm = (wrapper) => wrapper.findComponent({ name: 'AccessScopeAssignForm' })
const formItem = (wrapper, id) =>
  wrapper.findAllComponents({ name: 'FlotoFormItem' }).find((item) => item.attributes('id') === id)

describe('views/edit.vue', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    detailsValid = true
    routeRef.params = { id: '52' }
    routeRef.query = {}
    getAccessScopeApi.mockResolvedValue(scopeResponse())
    updateAccessScopeApi.mockResolvedValue({})
  })

  describe('loading', () => {
    it('renders without errors', async () => {
      expect((await mountEdit()).exists()).toBe(true)
    })

    // The scope read carries its holder ids, as a role read carries its users.
    it('reads the scope, holders included, in one call', async () => {
      await mountEdit()

      expect(getAccessScopeApi).toHaveBeenCalledTimes(1)
      expect(getAccessScopeApi).toHaveBeenCalledWith('52')
    })

    it('keeps the holder ids beside the scope, for the Assign tab', async () => {
      routeRef.query = { tab: 'assign' }
      const wrapper = await mountEdit()

      expect(state(wrapper).scope).toMatchObject({ id: 52, name: 'Ops' })
      expect(assignForm(wrapper).props('modelValue')).toEqual({
        technicianIds: [1, 2],
        technicianGroupIds: [7],
      })
    })

    it('clears loading once the read resolves', async () => {
      const wrapper = await mountEdit()

      expect(state(wrapper).loading).toBe(false)
    })

    it('clears loading even when the read rejects', async () => {
      getAccessScopeApi.mockRejectedValueOnce(new Error('boom'))
      const wrapper = mount(Edit)
      await flushPromises()

      expect(state(wrapper).loading).toBe(false)
    })

    // The real forms read `defaultValue.modules` and `modelValue.technicianIds` on setup.
    it('renders neither form when the read rejects', async () => {
      getAccessScopeApi.mockRejectedValueOnce(new Error('404'))
      routeRef.query = { tab: 'assign' }
      const wrapper = mount(Edit)
      await flushPromises()

      expect(configForm(wrapper).exists()).toBe(false)
      expect(assignForm(wrapper).exists()).toBe(false)
      expect(wrapper.find('#name-input').exists()).toBe(false)
    })

    it('hands the same scope to whichever form is showing', async () => {
      const wrapper = await mountEdit()

      expect(configForm(wrapper).props('defaultValue')).toMatchObject({ id: 52 })
    })
  })

  // The page scrolls as a whole; a rail pick starts the next module at the top.
  it('resets the page scroll when the form switches module', async () => {
    const scrollToTop = vi.fn()
    const wrapper = mount(Edit, {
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

    configForm(wrapper).vm.$emit('module-change')

    expect(scrollToTop).toHaveBeenCalledTimes(1)
  })

  it('resets the page scroll when the tab changes, either way', async () => {
    const wrapper = mount(Edit)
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
    const wrapper = mount(Edit)
    await flushPromises()
    const loader = () => wrapper.findComponent({ name: 'FlotoContentLoader' })

    expect(loader().classes()).not.toContain('h-full')
    wrapper.findComponent({ name: 'MTab' }).vm.$emit('update:activeKey', 'assign')
    await wrapper.vm.$nextTick()
    expect(loader().classes()).toContain('h-full')
  })

  describe('tabs', () => {
    it('opens on Scope Configuration by default', async () => {
      const wrapper = await mountEdit()

      expect(state(wrapper).activeTab).toBe('configuration')
      expect(configForm(wrapper).exists()).toBe(true)
      expect(assignForm(wrapper).exists()).toBe(false)
    })

    it('tells the Assign tab whether the scope is disabled', async () => {
      routeRef.query = { tab: 'assign' }
      getAccessScopeApi.mockResolvedValueOnce(scopeResponse({ enabled: false }))
      const disabled = await mountEdit()
      expect(assignForm(disabled).props('scopeDisabled')).toBe(true)

      getAccessScopeApi.mockResolvedValueOnce(scopeResponse({ enabled: true }))
      const enabled = await mountEdit()
      expect(assignForm(enabled).props('scopeDisabled')).toBe(false)
    })

    it('opens on Assign Scope when the route asks for it', async () => {
      routeRef.query = { tab: 'assign' }
      const wrapper = await mountEdit()

      expect(state(wrapper).activeTab).toBe('assign')
      expect(assignForm(wrapper).exists()).toBe(true)
    })

    it('ignores an unknown tab in the query', async () => {
      routeRef.query = { tab: 'nonsense' }
      const wrapper = await mountEdit()

      expect(state(wrapper).activeTab).toBe('configuration')
    })

    // The config form seeds itself from `scope` once, so unmounting it on a tab switch would
    // silently discard unsaved edits.
    it('keeps the configuration form mounted, only hidden, while the Assign tab shows', async () => {
      const wrapper = await mountEdit()
      const before = configForm(wrapper)

      state(wrapper).activeTab = 'assign'
      await wrapper.vm.$nextTick()

      expect(configForm(wrapper).exists()).toBe(true)
      expect(configForm(wrapper).isVisible()).toBe(false)
      // Same instance (vm hands back a fresh proxy each call, so compare the uid), which means
      // its internal form state survived the switch.
      expect(configForm(wrapper).vm.$.uid).toBe(before.vm.$.uid)
      expect(assignForm(wrapper).isVisible()).toBe(true)
    })

    it('submits the configuration form from the Update button', async () => {
      const wrapper = await mountEdit()

      state(wrapper).submitForm()

      expect(configForm(wrapper).vm.submit).toHaveBeenCalled()
    })

    // Holder changes wait for Update too, so both tabs carry the buttons.
    it('keeps Update and Cancel on the Assign tab', async () => {
      const wrapper = await mountEdit()

      state(wrapper).activeTab = 'assign'
      await wrapper.vm.$nextTick()

      expect(wrapper.find('#update-btn').exists()).toBe(true)
      expect(wrapper.find('#cancel-btn').exists()).toBe(true)
    })

    // A failed check already shows "Validation failed", so the page needn't jump tabs.
    it('submits from the Assign tab without leaving it', async () => {
      routeRef.query = { tab: 'assign' }
      const wrapper = await mountEdit()

      state(wrapper).submitForm()
      await wrapper.vm.$nextTick()

      expect(state(wrapper).activeTab).toBe('assign')
      expect(configForm(wrapper).vm.submit).toHaveBeenCalled()
    })

    it('switches tabs through the tab bar (update:activeKey)', async () => {
      const wrapper = await mountEdit()

      wrapper.findComponent({ name: 'MTab' }).vm.$emit('update:activeKey', 'assign')
      await wrapper.vm.$nextTick()

      expect(state(wrapper).activeTab).toBe('assign')
      expect(assignForm(wrapper).exists()).toBe(true)
    })

    // Each mount of the Assign form reloads every role and scope for its pills.
    it('keeps the Assign form across a round trip instead of remounting it', async () => {
      routeRef.query = { tab: 'assign' }
      const wrapper = await mountEdit()
      const before = assignForm(wrapper).vm.$.uid

      state(wrapper).activeTab = 'configuration'
      await wrapper.vm.$nextTick()
      state(wrapper).activeTab = 'assign'
      await wrapper.vm.$nextTick()

      expect(assignForm(wrapper).vm.$.uid).toBe(before)
    })
  })

  // Above the tabs, so the scope stays in view while it is assigned.
  describe('Name and Description', () => {
    it('show on both tabs, seeded from the scope', async () => {
      getAccessScopeApi.mockResolvedValueOnce(scopeResponse({ description: 'For ops' }))
      const wrapper = await mountEdit()

      expect(formItem(wrapper, 'name-input').vm.$attrs.modelValue).toBe('Ops')
      expect(formItem(wrapper, 'description-input').vm.$attrs.modelValue).toBe('For ops')

      state(wrapper).activeTab = 'assign'
      await wrapper.vm.$nextTick()
      expect(wrapper.find('#name-input').isVisible()).toBe(true)
      expect(wrapper.find('#description-input').isVisible()).toBe(true)
    })

    // The server fixes only an OOB scope's name, so its description stays the admin's to edit.
    it('lock the name on an OOB scope, leaving Description editable', async () => {
      getAccessScopeApi.mockResolvedValueOnce(scopeResponse({ canEdit: false }))
      const locked = await mountEdit()
      expect(formItem(locked, 'name-input').vm.$attrs.disabled).toBe(true)
      expect(formItem(locked, 'description-input').vm.$attrs.disabled).toBeUndefined()

      getAccessScopeApi.mockResolvedValueOnce(scopeResponse({ canEdit: true }))
      const editable = await mountEdit()
      expect(formItem(editable, 'name-input').vm.$attrs.disabled).toBe(false)
    })

    it('stop Update before the configuration form when they fail', async () => {
      detailsValid = false
      const wrapper = await mountEdit()

      state(wrapper).submitForm()

      expect(configForm(wrapper).vm.submit).not.toHaveBeenCalled()
    })
  })

  // One call saves the scope with its holders, as a role is saved with its users.
  describe('updateAccessScope', () => {
    // Left out, the server keeps them: a holder given elsewhere since the load isn't taken away.
    it('PATCHes the scope without holders when none changed, then navigates back', async () => {
      const wrapper = await mountEdit()
      formItem(wrapper, 'name-input').vm.$emit('update:modelValue', 'Renamed')
      formItem(wrapper, 'description-input').vm.$emit('update:modelValue', 'New desc')

      configForm(wrapper).vm.fire({ name: 'Ops', modules: [] })
      await flushPromises()

      expect(updateAccessScopeApi).toHaveBeenCalledTimes(1)
      expect(updateAccessScopeApi).toHaveBeenCalledWith(
        '52',
        { name: 'Renamed', description: 'New desc', modules: [] },
        undefined
      )
      expect(routerPush).toHaveBeenCalledWith({ name: 'custom-scope-list' })
    })

    it('reads the same ids in another order as unchanged', async () => {
      routeRef.query = { tab: 'assign' }
      const wrapper = await mountEdit()
      assignForm(wrapper).vm.change({ technicianIds: [2, 1], technicianGroupIds: [7] })

      configForm(wrapper).vm.fire({ name: 'Ops' })
      await flushPromises()

      expect(updateAccessScopeApi).toHaveBeenCalledWith('52', { name: 'Ops' }, undefined)
    })

    it('sends the holders as the Assign tab left them', async () => {
      routeRef.query = { tab: 'assign' }
      const wrapper = await mountEdit()
      const changed = { technicianIds: [1], technicianGroupIds: [7, 8] }
      assignForm(wrapper).vm.change(changed)

      configForm(wrapper).vm.fire({ name: 'Ops' })
      await flushPromises()

      expect(updateAccessScopeApi).toHaveBeenCalledTimes(1)
      expect(updateAccessScopeApi).toHaveBeenCalledWith('52', { name: 'Ops' }, changed)
      expect(routerPush).toHaveBeenCalledWith({ name: 'custom-scope-list' })
    })

    // The api toasts the failure; the page stays so Update can be pressed again.
    it('stays on the page, holders as they were, when the save fails', async () => {
      routeRef.query = { tab: 'assign' }
      const wrapper = await mountEdit()
      const changed = { technicianIds: [1], technicianGroupIds: [] }
      assignForm(wrapper).vm.change(changed)
      updateAccessScopeApi.mockRejectedValueOnce(new Error('boom'))

      configForm(wrapper).vm.fire({ name: 'Ops' })
      await flushPromises()

      expect(routerPush).not.toHaveBeenCalled()
      expect(state(wrapper).processing).toBe(false)
      expect(state(wrapper).holders).toEqual(changed)
    })
  })

  // Add and Remove change the holders here only; Update saves them.
  describe('Add and Remove on the Assign tab', () => {
    beforeEach(() => {
      routeRef.query = { tab: 'assign' }
    })

    const added = { technicianIds: [1, 2, 9], technicianGroupIds: [7] }

    it('saves nothing and stays on the tab', async () => {
      const wrapper = await mountEdit()

      assignForm(wrapper).vm.change(added)
      await flushPromises()

      expect(state(wrapper).holders).toEqual(added)
      expect(assignForm(wrapper).props('modelValue')).toEqual(added)
      expect(configForm(wrapper).vm.submit).not.toHaveBeenCalled()
      expect(updateAccessScopeApi).not.toHaveBeenCalled()
      expect(state(wrapper).activeTab).toBe('assign')
    })

    it('a Remove is unsaved until Update too', async () => {
      const wrapper = await mountEdit()
      const removed = { technicianIds: [1], technicianGroupIds: [] }

      assignForm(wrapper).vm.change(removed)
      await flushPromises()
      expect(updateAccessScopeApi).not.toHaveBeenCalled()

      state(wrapper).submitForm()
      configForm(wrapper).vm.fire({ name: 'Ops' })
      await flushPromises()
      expect(updateAccessScopeApi).toHaveBeenCalledWith('52', { name: 'Ops' }, removed)
    })

    // The error sits on the hidden Configuration tab; the change waits for Update.
    it('shows an invalid configuration and keeps the change for Update to send', async () => {
      const wrapper = await mountEdit()
      assignForm(wrapper).vm.change(added)

      state(wrapper).submitForm()
      configForm(wrapper).vm.$emit('invalid')
      await wrapper.vm.$nextTick()

      expect(state(wrapper).activeTab).toBe('configuration')
      expect(state(wrapper).holders).toEqual(added)
      expect(updateAccessScopeApi).not.toHaveBeenCalled()

      configForm(wrapper).vm.fire({ name: 'Ops' })
      await flushPromises()
      expect(updateAccessScopeApi).toHaveBeenCalledWith('52', { name: 'Ops' }, added)
    })

    it('shows an invalid configuration on Update too, the holders untouched', async () => {
      const wrapper = await mountEdit()

      state(wrapper).submitForm()
      configForm(wrapper).vm.$emit('invalid')
      await wrapper.vm.$nextTick()

      expect(state(wrapper).activeTab).toBe('configuration')
      expect(state(wrapper).holders).toEqual({ technicianIds: [1, 2], technicianGroupIds: [7] })
    })
  })

  describe('back route', () => {
    it('resolves the list route from the module registry', async () => {
      const wrapper = await mountEdit()

      expect(getModuleRoute).toHaveBeenCalledWith('access-scope')
      expect(state(wrapper).backRoute).toEqual({ name: 'custom-scope-list' })
    })
  })
})

// Bug 50369: this page's condition pickers mount at document.body, and Ant never
// repositions a body-mounted overlay when an inner scroll region scrolls.
describe('scroll viewport popup tracking (Bug 50369)', () => {
  it('keeps v-floto-popup-scroll on the scroll view', () => {
    const source = readFileSync(
      resolve(process.cwd(), 'src/modules/access-scope/views/edit.vue'),
      'utf-8'
    )
    expect(source).toMatch(/<FlotoScrollView[^>]*v-floto-popup-scroll/)
  })
})
