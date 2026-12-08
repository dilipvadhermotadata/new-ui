import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest'
import { mount, flushPromises } from '@vue/test-utils'
import { defineComponent, h } from 'vue'
import { slotStub } from '@tests/helpers/slot-stub'
import { emitModel } from '@tests/helpers/emit-model'

const ctl = vi.hoisted(() => ({ query: {}, categories: [] }))
const mocks = vi.hoisted(() => ({
  push: vi.fn(),
  replace: vi.fn(),
  getModuleRoute: vi.fn(),
  getService: vi.fn(),
  updateService: vi.fn(),
  refreshNotifications: vi.fn(),
}))

vi.mock('vue-router', () => ({
  useRoute: () => ({ params: { id: '5' }, query: ctl.query }),
  useRouter: () => ({ push: mocks.push, replace: mocks.replace }),
}))
vi.mock('@/composables/useI18n', () => ({ useI18n: () => ({ t: (k) => k, tc: (k) => k }) }))
vi.mock('@/composables/useModules', () => ({
  useModules: () => ({ getModuleRoute: (...a) => mocks.getModuleRoute(...a) }),
}))
vi.mock('@/state/category/helpers', () => ({
  useCategoryComputed: () => ({ getCategoriesByModule: { value: () => ctl.categories } }),
}))
vi.mock('../../service-catalog-api', () => ({
  getServiceCatalogApi: (...a) => mocks.getService(...a),
  updateServiceCatalogApi: (...a) => mocks.updateService(...a),
}))

const stubMod = vi.hoisted(() => (name, extra = {}) => async () => {
  const { defineComponent, h } = await import('vue')
  return {
    __esModule: true,
    default: defineComponent({
      name,
      inheritAttrs: false,
      props: extra.props || [],
      emits: extra.emits || [],
      setup(_, { slots, expose }) {
        if (extra.expose) expose(extra.expose())
        return () =>
          h('div', { class: `v-${name}` }, [
            slots.default?.(),
            slots['add-controls']?.({ emailNotifications: [1] }),
          ])
      },
    }),
  }
})
vi.mock(
  '../../components/service-catalog-form.vue',
  stubMod('ServiceCatalogForm', {
    props: ['defaultValue', 'processing', 'category'],
    emits: ['submit'],
  })
)
vi.mock(
  '../../components/service-catalog-email-notification-drawer.vue',
  stubMod('ServiceCatalogEmailNotificationDrawer', {
    props: ['parentResourceId', 'emailNotifications'],
    emits: ['refresh'],
  })
)
vi.mock(
  '../../components/service-catalog-custom-rules.vue',
  stubMod('ServiceCatalogCutomRules', {
    props: ['customRuleEnable', 'parentModule', 'parentResourceId'],
    emits: ['change'],
  })
)
vi.mock('../../components/user-form.vue', stubMod('UserForm', { props: ['service'] }))
vi.mock(
  '../../components/task-stages.vue',
  stubMod('TaskStages', {
    props: ['parentId'],
    emits: ['start-dragging', 'stop-dragging'],
  })
)
vi.mock(
  '@modules/advanced-workflow/views/list.vue',
  stubMod('WorkflowList', { props: ['addRoute', 'parentModule', 'parentResourceId'] })
)
vi.mock(
  '@modules/sla/views/list.vue',
  stubMod('SlaList', { props: ['addRoute', 'parentResourceId'] })
)
vi.mock(
  '@modules/approval/views/list.vue',
  stubMod('ApprovalList', { props: ['addRoute', 'parentResourceId'] })
)
vi.mock(
  '@modules/scenario/views/list.vue',
  stubMod('ScenarioList', { props: ['addRoute', 'parentResourceId'] })
)
vi.mock(
  '@modules/change-model/views/list.vue',
  stubMod('ChangeModelList', { props: ['addRoute', 'parentResourceId'] })
)
vi.mock(
  '@modules/form-rules/views/list.vue',
  stubMod('FormRulesList', { props: ['parentResourceId'] })
)
vi.mock(
  '@modules/email-notification/views/list.vue',
  stubMod('EmailNotificationList', {
    props: ['parentResourceId', 'supportDelete'],
    emits: ['delete-notification'],
    expose: () => ({ refresh: () => mocks.refreshNotifications() }),
  })
)
vi.mock(
  '@modules/print-template/views/print-template-list.vue',
  stubMod('PrintTemplateList', {
    props: ['addRoute', 'parentResourceId', 'isServiceCatalogModule'],
  })
)

import EditServiceCatalog from '../edit.vue'

const service = { id: 5, name: 'VPN', categoryId: 1, customRuleEnable: false }

describe('EditServiceCatalog behaviour', () => {
  const wrappers = []
  const mountIt = async () => {
    const w = mount(EditServiceCatalog, {
      global: {
        stubs: {
          MTab: slotStub('MTab'),
          MAffix: defineComponent({
            name: 'MAffix',
            setup:
              (_, { slots }) =>
              () =>
                h('div', slots.default?.()),
          }),
        },
      },
    })
    wrappers.push(w)
    await flushPromises()
    return w
  }

  beforeEach(() => {
    ctl.query = {}
    ctl.categories = [{ id: 1, name: 'Cat' }]
    Object.values(mocks).forEach((f) => f.mockReset())
    mocks.getModuleRoute.mockImplementation((m, r, o) => ({ name: `${m}.${r}`, ...o }))
    mocks.getService.mockResolvedValue({ ...service })
    mocks.updateService.mockResolvedValue({ ...service, name: 'Saved' })
  })
  afterEach(() => wrappers.splice(0).forEach((w) => w.unmount()))

  it('loads the service from the route and renders the form with categories', async () => {
    const w = await mountIt()
    expect(mocks.getService).toHaveBeenCalledWith('5')
    expect(w.findComponent({ name: 'ServiceCatalogForm' }).props()).toMatchObject({
      defaultValue: service,
      processing: false,
      category: [{ id: 1, name: 'Cat' }],
    })
  })

  it('renders no form until the service has an id', async () => {
    mocks.getService.mockResolvedValue({})
    expect((await mountIt()).findComponent({ name: 'ServiceCatalogForm' }).exists()).toBe(false)
  })

  it('a missing service replaces the route with 404', async () => {
    mocks.getService.mockRejectedValue(new Error('x'))
    const w = await mountIt()
    expect(mocks.replace).toHaveBeenCalledWith({ name: '404' })
    expect(w.findComponent({ name: 'ServiceCatalogForm' }).exists()).toBe(false)
  })

  describe('tabs', () => {
    it.each([
      ['user_form', 'UserForm'],
      ['workflow', 'WorkflowList'],
      ['sla', 'SlaList'],
      ['approval', 'ApprovalList'],
      ['task', 'TaskStages'],
      ['scenario', 'ScenarioList'],
      ['request_model', 'ChangeModelList'],
      ['form_rules', 'FormRulesList'],
      ['email_notification', 'EmailNotificationList'],
      ['custom_rules', 'ServiceCatalogCutomRules'],
      ['print_template', 'PrintTemplateList'],
    ])('tab %s shows only %s', async (tab, name) => {
      ctl.query = { tabName: tab }
      const w = await mountIt()
      const panels = w.findAll('[class^="v-"]').map((e) => e.classes()[0].slice(2))
      const shown = panels.filter(
        (p) => !['ServiceCatalogForm', 'ServiceCatalogEmailNotificationDrawer'].includes(p)
      )
      expect(shown).toEqual([name])
    })

    it('opens the tab named in tabName, then activeTab, then user_form', async () => {
      ctl.query = { tabName: 'sla', activeTab: 'workflow' }
      expect((await mountIt()).vm.currentTab).toBe('sla')
      ctl.query = { activeTab: 'workflow' }
      expect((await mountIt()).vm.currentTab).toBe('workflow')
      ctl.query = {}
      expect((await mountIt()).vm.currentTab).toBe('user_form')
    })

    it('switching the tab bar swaps the panel', async () => {
      const w = await mountIt()
      await emitModel(w, 'MTab', 'sla', { event: 'update:activeKey' })
      expect(w.findComponent({ name: 'SlaList' }).exists()).toBe(true)
      expect(w.findComponent({ name: 'UserForm' }).exists()).toBe(false)
    })

    it.each([
      ['workflow', 'WorkflowList', 'create-workflow'],
      ['sla', 'SlaList', 'create-sla'],
      ['approval', 'ApprovalList', 'create-approval'],
      ['scenario', 'ScenarioList', 'create-scenario'],
      ['request_model', 'ChangeModelList', 'create-request-model'],
    ])('%s list gets its add route and the service as parent', async (tab, name, route) => {
      ctl.query = { tabName: tab }
      const w = await mountIt()
      expect(w.findComponent({ name }).props()).toMatchObject({
        addRoute: { name: `service-catalog.${route}` },
        parentResourceId: 5,
      })
    })

    it('print templates are created for the service catalog module', async () => {
      ctl.query = { tabName: 'print_template' }
      const w = await mountIt()
      expect(mocks.getModuleRoute).toHaveBeenCalledWith(
        'service-catalog',
        'create-print-template',
        {
          query: { type: 'service_catalog' },
        }
      )
      expect(w.findComponent({ name: 'PrintTemplateList' }).props('parentResourceId')).toBe(5)
    })
  })

  describe('saving', () => {
    it('saves, takes the response as the new value and returns to the list', async () => {
      const w = await mountIt()
      let release
      mocks.updateService.mockReturnValue(new Promise((r) => (release = r)))
      await w
        .findComponent({ name: 'ServiceCatalogForm' })
        .vm.$emit('submit', { id: 5, name: 'New' })
      expect(w.findComponent({ name: 'ServiceCatalogForm' }).props('processing')).toBe(true)
      release({ ...service, name: 'Saved' })
      await flushPromises()
      expect(mocks.updateService).toHaveBeenCalledWith({ id: 5, name: 'New' })
      expect(w.findComponent({ name: 'ServiceCatalogForm' }).props('processing')).toBe(false)
      expect(w.findComponent({ name: 'ServiceCatalogForm' }).props('defaultValue').name).toBe(
        'Saved'
      )
      expect(mocks.push).toHaveBeenCalledTimes(1)
    })

    it('returns to the list when the service has no known category', async () => {
      ctl.categories = []
      const w = await mountIt()
      await w.findComponent({ name: 'ServiceCatalogForm' }).vm.$emit('submit', { id: 5 })
      await flushPromises()
      expect(mocks.getModuleRoute).toHaveBeenLastCalledWith('service-catalog', '', {})
      expect(mocks.push).toHaveBeenCalled()
    })

    it('the custom rules switch saves in place without leaving the page', async () => {
      ctl.query = { tabName: 'custom_rules' }
      const w = await mountIt()
      expect(w.findComponent({ name: 'ServiceCatalogCutomRules' }).props('customRuleEnable')).toBe(
        false
      )
      await w.findComponent({ name: 'ServiceCatalogCutomRules' }).vm.$emit('change', true)
      await flushPromises()
      expect(mocks.updateService).toHaveBeenCalledWith({ ...service, customRuleEnable: true })
      expect(mocks.push).not.toHaveBeenCalled()
    })
  })

  describe('side effects of tabs', () => {
    it('dragging task stages disables pointer events on the tab bar', async () => {
      ctl.query = { tabName: 'task' }
      const w = await mountIt()
      await w.findComponent({ name: 'TaskStages' }).vm.$emit('start-dragging')
      expect(w.findComponent({ name: 'MAffix' }).attributes('style')).toContain(
        'pointer-events: none'
      )
      await w.findComponent({ name: 'TaskStages' }).vm.$emit('stop-dragging')
      expect(w.findComponent({ name: 'MAffix' }).attributes('style') || '').not.toContain(
        'pointer-events'
      )
    })

    it('deleting a notification remounts the list; the drawer refresh reloads it', async () => {
      ctl.query = { tabName: 'email_notification' }
      const w = await mountIt()
      expect(w.vm.renderCount).toBe(1)
      await w.findComponent({ name: 'EmailNotificationList' }).vm.$emit('delete-notification')
      expect(w.vm.renderCount).toBe(2)
      await w.findComponent({ name: 'ServiceCatalogEmailNotificationDrawer' }).vm.$emit('refresh')
      expect(mocks.refreshNotifications).toHaveBeenCalled()
      expect(
        w
          .findComponent({ name: 'ServiceCatalogEmailNotificationDrawer' })
          .props('emailNotifications')
      ).toEqual([1])
    })
  })
})
