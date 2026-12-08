import { describe, it, expect, vi, beforeEach } from 'vitest'

const mockPush = vi.fn()
const mockReplace = vi.fn()

vi.mock('vue-router', () => ({
  useRouter: () => ({ push: mockPush, replace: mockReplace, back: vi.fn() }),
  useRoute: () => ({ params: { id: '5' }, query: { activeTab: 'user_form' }, meta: {}, name: '' }),
  onBeforeRouteLeave: vi.fn(),
}))

vi.mock('@/composables/useI18n', () => ({
  useI18n: () => ({ t: (k) => k, tc: (k) => k }),
}))

vi.mock('@/composables/useModules', () => ({
  useModules: () => ({
    getModuleRoute: vi.fn((mod, route, opts) => ({ name: `${mod}.${route}`, ...opts })),
  }),
}))

vi.mock('@/state/category/helpers', () => ({
  useCategoryComputed: () => ({
    getCategoriesByModule: { value: () => [] },
  }),
}))

vi.mock('@/constants', () => ({
  default: { SERVICE_CATALOG: 'service_catalog' },
}))

const mockGetServiceCatalogApi = vi
  .fn()
  .mockResolvedValue({ id: 5, name: 'My Service', categoryId: 1, customRuleEnable: false })
const mockUpdateServiceCatalogApi = vi.fn().mockResolvedValue({ id: 5, name: 'Updated Service' })
vi.mock('../../service-catalog-api', () => ({
  getServiceCatalogApi: (...args) => mockGetServiceCatalogApi(...args),
  updateServiceCatalogApi: (...args) => mockUpdateServiceCatalogApi(...args),
}))

vi.mock('../../components/service-catalog-form.vue', () => ({
  default: { name: 'ServiceCatalogForm', template: '<div />' },
}))
vi.mock('../../components/service-catalog-email-notification-drawer.vue', () => ({
  default: { name: 'ServiceCatalogEmailNotificationDrawer', template: '<div />' },
}))
vi.mock('../../components/service-catalog-custom-rules.vue', () => ({
  default: { name: 'ServiceCatalogCutomRules', template: '<div />' },
}))
vi.mock('../../components/user-form.vue', () => ({
  default: { name: 'UserForm', template: '<div />' },
}))
vi.mock('../../components/task-stages.vue', () => ({
  default: { name: 'TaskStages', template: '<div />' },
}))
vi.mock('@modules/advanced-workflow/views/list.vue', () => ({
  default: { name: 'WorkflowList', template: '<div />' },
}))
vi.mock('@modules/sla/views/list.vue', () => ({
  default: { name: 'SlaList', template: '<div />' },
}))
vi.mock('@modules/approval/views/list.vue', () => ({
  default: { name: 'ApprovalList', template: '<div />' },
}))
vi.mock('@modules/scenario/views/list.vue', () => ({
  default: { name: 'ScenarioList', template: '<div />' },
}))
vi.mock('@modules/change-model/views/list.vue', () => ({
  default: { name: 'ChangeModelList', template: '<div />' },
}))
vi.mock('@modules/form-rules/views/list.vue', () => ({
  default: { name: 'FormRulesList', template: '<div />' },
}))
vi.mock('@modules/email-notification/views/list.vue', () => ({
  default: { name: 'EmailNotificationList', template: '<div />' },
}))
vi.mock('@modules/print-template/views/print-template-list.vue', () => ({
  default: { name: 'PrintTemplateList', template: '<div />' },
}))

import { shallowMount, flushPromises } from '@vue/test-utils'
import EditServiceCatalog from '../edit.vue'

describe('EditServiceCatalog view', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    mockGetServiceCatalogApi.mockResolvedValue({
      id: 5,
      name: 'My Service',
      categoryId: 1,
      customRuleEnable: false,
    })
    mockUpdateServiceCatalogApi.mockResolvedValue({ id: 5, name: 'Updated Service' })
  })

  it('renders without errors', async () => {
    const wrapper = shallowMount(EditServiceCatalog)
    await flushPromises()
    expect(wrapper.exists()).toBe(true)
  })

  it('calls getServiceCatalogApi with route param id', async () => {
    shallowMount(EditServiceCatalog)
    await flushPromises()
    expect(mockGetServiceCatalogApi).toHaveBeenCalledWith('5')
  })

  it('initializes currentTab from route query', () => {
    const wrapper = shallowMount(EditServiceCatalog)
    expect(wrapper.vm.$.setupState.currentTab).toBe('user_form')
  })

  it('sets defaultValue after API call', async () => {
    const wrapper = shallowMount(EditServiceCatalog)
    await flushPromises()
    expect(wrapper.vm.$.setupState.defaultValue.id).toBe(5)
  })

  it('sets loading to false after data loads', async () => {
    const wrapper = shallowMount(EditServiceCatalog)
    await flushPromises()
    expect(wrapper.vm.$.setupState.loading).toBe(false)
  })

  it('navigates to 404 on getServiceCatalogApi error', async () => {
    mockGetServiceCatalogApi.mockRejectedValueOnce(new Error('Not found'))
    shallowMount(EditServiceCatalog)
    await flushPromises()
    expect(mockReplace).toHaveBeenCalledWith({ name: '404' })
  })

  it('calls updateServiceCatalogApi when handleUpdateServiceCatalog is called', async () => {
    const wrapper = shallowMount(EditServiceCatalog)
    await flushPromises()
    await wrapper.vm.$.setupState.handleUpdateServiceCatalog({ id: 5, name: 'Test' }, false)
    await flushPromises()
    expect(mockUpdateServiceCatalogApi).toHaveBeenCalled()
  })

  it('handleNotificationDelete increments renderCount', async () => {
    const wrapper = shallowMount(EditServiceCatalog)
    const initialCount = wrapper.vm.$.setupState.renderCount
    wrapper.vm.$.setupState.handleNotificationDelete()
    expect(wrapper.vm.$.setupState.renderCount).toBe(initialCount + 1)
  })
})
