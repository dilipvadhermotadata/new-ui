/**
 * Test type: Integration (view) — digital-signature-layout.vue
 */
import { describe, it, expect, vi, beforeEach } from 'vitest'
import { mount } from '@vue/test-utils'
import { createPinia, setActivePinia } from 'pinia'
import { createRouter, createMemoryHistory } from 'vue-router'
import { nextTick, ref } from 'vue'

vi.mock('@/components/_base-admin-page.vue', () => ({
  default: { name: 'AdminPage', template: '<div class="stub-AdminPage"><slot /></div>' },
}))

vi.mock('../provider-list.vue', () => ({
  default: {
    name: 'ProviderList',
    props: ['moduleName'],
    emits: ['open-help'],
    template: '<div class="stub-ProviderList" />',
  },
}))

vi.mock('../template-list.vue', () => ({
  default: {
    name: 'TemplateList',
    props: ['moduleName'],
    emits: ['open-help'],
    template: '<div class="stub-TemplateList" />',
  },
}))

vi.mock('@/i18n', () => ({
  loadModuleTranslations: vi.fn(),
  default: { global: { locale: { value: 'en' } } },
  updateApplicationLocale: vi.fn(),
  setLanguageAttribute: vi.fn(),
}))

vi.mock('@utils/emitter', () => ({
  default: { on: vi.fn(), off: vi.fn(), emit: vi.fn() },
}))

const allowedModulesRef = ref([])
vi.mock('@/state/preference', () => ({
  usePreferenceComputed: () => ({
    myAllowedModules: allowedModulesRef,
  }),
}))

// setup.js stubs AdminPage/MTab/MTabPane in ways that do NOT render default
// slot content. Override them here so children become testable.
const slotStubs = {
  AdminPage: {
    name: 'AdminPage',
    template: '<div class="stub-AdminPage"><slot /></div>',
  },
  MTab: {
    name: 'MTab',
    template: '<div class="stub-MTab"><slot /></div>',
  },
  MTabPane: {
    name: 'MTabPane',
    template: '<div class="stub-MTabPane"><slot /></div>',
  },
}

import Layout from '../digital-signature-layout.vue'

function buildRouter() {
  return createRouter({
    history: createMemoryHistory(),
    routes: [
      { path: '/', component: { template: '<div />' } },
      { path: '/admin/digital-signature', component: { template: '<div />' } },
    ],
  })
}

async function build(props = {}, { allowed = [] } = {}) {
  setActivePinia(createPinia())
  allowedModulesRef.value = allowed
  const router = buildRouter()
  router.push('/admin/digital-signature')
  await router.isReady()
  return mount(Layout, {
    props: { moduleName: 'digital-signature', ...props },
    global: {
      plugins: [router],
      stubs: { ...slotStubs },
      renderStubDefaultSlot: true,
    },
  })
}

describe('digital-signature-layout', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    allowedModulesRef.value = []
  })

  it('mounts even when no permissions are granted', async () => {
    const wrapper = await build()
    expect(wrapper.find('.stub-AdminPage').exists()).toBe(true)
  })

  it('renders ProviderList when digital-signature.provider.manage is allowed', async () => {
    const wrapper = await build({}, { allowed: ['digital-signature.provider.manage'] })
    await nextTick()
    expect(wrapper.findComponent({ name: 'ProviderList' }).exists()).toBe(true)
  })

  it('renders TemplateList when digital-signature.template.manage is allowed', async () => {
    const wrapper = await build({}, { allowed: ['digital-signature.template.manage'] })
    await nextTick()
    expect(wrapper.findComponent({ name: 'TemplateList' }).exists()).toBe(true)
  })

  it('canManageSignatureProviders + canManageSignatureTemplates reflect myAllowedModules', async () => {
    const wrapper = await build(
      {},
      {
        allowed: ['digital-signature.provider.manage', 'digital-signature.template.manage'],
      }
    )
    expect(wrapper.vm.canManageSignatureProviders).toBe(true)
    expect(wrapper.vm.canManageSignatureTemplates).toBe(true)
    expect(wrapper.vm.availableTabs).toEqual(['provider', 'template'])
  })

  it('currentTab getter respects route.query.tab when valid', async () => {
    const wrapper = await build(
      {},
      {
        allowed: ['digital-signature.provider.manage', 'digital-signature.template.manage'],
      }
    )
    await wrapper.vm.$router.replace({ query: { tab: 'template' } })
    await nextTick()
    expect(wrapper.vm.currentTab).toBe('template')
  })

  it('currentTab falls back to initialTab when route query is invalid', async () => {
    const wrapper = await build(
      { initialTab: 'template' },
      {
        allowed: ['digital-signature.provider.manage', 'digital-signature.template.manage'],
      }
    )
    await wrapper.vm.$router.replace({ query: { tab: 'bogus' } })
    await nextTick()
    expect(wrapper.vm.currentTab).toBe('template')
  })

  it('MTab v-model:activeKey wires currentTab through to the router query', async () => {
    const wrapper = await build(
      {},
      {
        allowed: ['digital-signature.provider.manage', 'digital-signature.template.manage'],
      }
    )
    const replaceSpy = vi.spyOn(wrapper.vm.$router, 'replace')
    wrapper.findComponent({ name: 'MTab' }).vm.$emit('update:activeKey', 'template')
    await nextTick()
    expect(replaceSpy).toHaveBeenCalledWith(
      expect.objectContaining({ query: expect.objectContaining({ tab: 'template' }) })
    )
  })

  it('MTab v-model:activeKey is ignored for tabs that are not in availableTabs', async () => {
    const wrapper = await build({}, { allowed: ['digital-signature.provider.manage'] })
    const replaceSpy = vi.spyOn(wrapper.vm.$router, 'replace')
    wrapper.findComponent({ name: 'MTab' }).vm.$emit('update:activeKey', 'template')
    await nextTick()
    expect(replaceSpy).not.toHaveBeenCalled()
  })

  it('currentTab returns "" when no tabs are available', async () => {
    const wrapper = await build({}, { allowed: [] })
    expect(wrapper.vm.currentTab).toBe('')
  })

  it('showHelpPanel toggles via the @open-help event from ProviderList', async () => {
    const wrapper = await build({}, { allowed: ['digital-signature.provider.manage'] })
    await nextTick()
    expect(wrapper.vm.showHelpPanel).toBe(false)
    wrapper.findComponent({ name: 'ProviderList' }).vm.$emit('open-help')
    await nextTick()
    expect(wrapper.vm.showHelpPanel).toBe(true)
  })
})

/**
 * The help panel and the tab labels. The shared stubs render the tab bodies but
 * not the #tab slots, and the panel only exists once help is opened.
 */
describe('digital-signature-layout help panel', () => {
  const panelStubs = {
    AdminPage: { name: 'AdminPage', template: '<div><slot /></div>' },
    FlotoFixedView: { template: '<div><slot /></div>' },
    FlotoScrollView: { template: '<div class="scroll"><slot /></div>' },
    MTab: {
      name: 'MTab',
      props: { activeKey: { type: String, default: '' } },
      emits: ['update:activeKey'],
      template: '<div class="tabs"><slot /></div>',
    },
    MTabPane: { name: 'MTabPane', template: '<div class="pane"><slot name="tab" /><slot /></div>' },
    MButton: { name: 'MButton', template: '<button v-bind="$attrs"><slot /></button>' },
    MIcon: { name: 'MIcon', props: ['name'], template: '<i v-bind="$attrs" />' },
    MDivider: { template: '<hr />' },
  }

  const buildPanel = async ({
    allowed = ['digital-signature.provider.manage', 'digital-signature.template.manage'],
  } = {}) => {
    setActivePinia(createPinia())
    allowedModulesRef.value = allowed
    const router = buildRouter()
    router.push('/admin/digital-signature')
    await router.isReady()
    return mount(Layout, {
      props: { moduleName: 'digital-signature' },
      global: { plugins: [router], stubs: panelStubs },
    })
  }

  const state = (w) => w.vm.$.setupState

  beforeEach(() => {
    vi.clearAllMocks()
    allowedModulesRef.value = []
  })

  it('keeps the help panel closed until it is asked for', async () => {
    const wrapper = await buildPanel()
    expect(wrapper.find('.admin-side-panel').exists()).toBe(false)
  })

  it('opens the help panel when a child asks for it', async () => {
    const wrapper = await buildPanel()

    await wrapper.findComponent({ name: 'ProviderList' }).vm.$emit('open-help')

    expect(wrapper.find('.admin-side-panel').exists()).toBe(true)
    expect(wrapper.text()).toContain('help_guide_title')
    expect(wrapper.text()).toContain('help_guide_subtitle')
  })

  it('opens the help panel from the template list too', async () => {
    const wrapper = await buildPanel()

    await wrapper.findComponent({ name: 'TemplateList' }).vm.$emit('open-help')

    expect(wrapper.find('.admin-side-panel').exists()).toBe(true)
  })

  it('opens the help panel from the emitter event', async () => {
    const wrapper = await buildPanel()

    state(wrapper).handleOpenHelp()
    await nextTick()

    expect(wrapper.find('.admin-side-panel').exists()).toBe(true)
  })

  it('closes the help panel from its close button', async () => {
    const wrapper = await buildPanel()
    state(wrapper).showHelpPanel = true
    await nextTick()

    await wrapper.find('button[aria-label="close"]').trigger('click')

    expect(wrapper.find('.admin-side-panel').exists()).toBe(false)
  })

  it('pads the content only while the panel is open', async () => {
    const wrapper = await buildPanel()
    const content = () => wrapper.find('.flex-1.min-w-0')
    expect(content().classes()).not.toContain('pr-4')

    state(wrapper).showHelpPanel = true
    await nextTick()

    expect(content().classes()).toContain('pr-4')
  })

  it('starts with both help sections expanded', async () => {
    const wrapper = await buildPanel()
    state(wrapper).showHelpPanel = true
    await nextTick()

    expect(wrapper.findAll('ol')).toHaveLength(2)
    expect(wrapper.text()).toContain('help_provider_step_1')
    expect(wrapper.text()).toContain('help_template_step_1')
  })

  it('collapses and reopens the provider section', async () => {
    const wrapper = await buildPanel()
    state(wrapper).showHelpPanel = true
    await nextTick()
    const header = () => wrapper.findAll('.cursor-pointer')[0]

    await header().trigger('click')
    expect(state(wrapper).providerSectionOpen).toBe(false)
    expect(wrapper.text()).not.toContain('help_provider_step_1')

    await header().trigger('click')
    expect(state(wrapper).providerSectionOpen).toBe(true)
  })

  it('collapses the template section independently', async () => {
    const wrapper = await buildPanel()
    state(wrapper).showHelpPanel = true
    await nextTick()

    await wrapper.findAll('.cursor-pointer')[1].trigger('click')

    expect(state(wrapper).templateSectionOpen).toBe(false)
    expect(state(wrapper).providerSectionOpen).toBe(true)
    expect(wrapper.text()).toContain('help_provider_step_1')
  })

  it('labels each tab it is allowed to show', async () => {
    const wrapper = await buildPanel()
    expect(wrapper.text()).toContain('signature_provider')
    expect(wrapper.text()).toContain('signature_templates')
  })

  it('shows only the provider tab when templates are not permitted', async () => {
    const wrapper = await buildPanel({ allowed: ['digital-signature.provider.manage'] })
    expect(wrapper.findComponent({ name: 'ProviderList' }).exists()).toBe(true)
    expect(wrapper.findComponent({ name: 'TemplateList' }).exists()).toBe(false)
  })
})
