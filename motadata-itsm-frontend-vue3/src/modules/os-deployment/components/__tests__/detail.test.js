/**
 * Test type: Component
 * Covers: modules/os-deployment/components/detail.vue — the orchestrator that keeps
 * the legacy data, edit drawer, refresh and delete logic and renders the V2 shell.
 */
import { describe, it, expect, vi, beforeEach } from 'vitest'
import { flushPromises } from '@vue/test-utils'
import { shallowMountWithPlugins } from '@/tests/helpers/mount-helper'

const {
  getDeploymentTaskApi,
  getImageApi,
  updateDeploymentTaskApi,
  deleteDeploymentTaskApi,
  routerPush,
} = vi.hoisted(() => ({
  getDeploymentTaskApi: vi.fn(),
  getImageApi: vi.fn(),
  updateDeploymentTaskApi: vi.fn(),
  deleteDeploymentTaskApi: vi.fn(),
  routerPush: vi.fn(),
}))

vi.mock('../../os-deployment-api', () => ({
  getDeploymentTaskApi: (...a) => getDeploymentTaskApi(...a),
  getImageApi: (...a) => getImageApi(...a),
  updateDeploymentTaskApi: (...a) => updateDeploymentTaskApi(...a),
  deleteDeploymentTaskApi: (...a) => deleteDeploymentTaskApi(...a),
}))
vi.mock('vue-router', async () => {
  const actual = await vi.importActual('vue-router')
  return {
    ...actual,
    useRouter: () => ({ push: routerPush }),
  }
})
vi.mock('@/composables/useModules', () => ({
  useModules: () => ({
    getModuleRoute: (mod, name) => ({ name: `${mod}.${name}` }),
  }),
}))
vi.mock('@/constants', () => ({ default: { OS_DEPLOYMENT: 'os_deployment' } }))
vi.mock('@/components/audit/audit-container.vue', () => ({
  default: { name: 'AuditContainer', template: '<div class="audit" />' },
}))
vi.mock('../installation-status-tab.vue', () => ({
  default: { name: 'InstallationStatusTab', template: '<div class="ist" />' },
}))

import Detail from '../detail.vue'

const baseProps = (over = {}) => ({ resourceId: 1, ...over })

const DEPLOYMENT = {
  id: 1,
  displayName: 'Dep1',
  name: 'OD-1',
  imageId: 9,
  createdById: 5,
  createdTime: 1700000000000,
  startTime: 0,
  expiryTime: 0,
}

describe('components/detail.vue state', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    getDeploymentTaskApi.mockResolvedValue({ ...DEPLOYMENT })
    getImageApi.mockResolvedValue({ id: 9, name: 'IMG-1', displayName: 'Win 11' })
  })

  it('mounts and calls getDeploymentTaskApi on mount', async () => {
    const w = shallowMountWithPlugins(Detail, { props: baseProps() })
    await flushPromises()
    expect(getDeploymentTaskApi).toHaveBeenCalledWith(1)
    expect(w.vm.$.setupState.resource.id).toBe(1)
    expect(w.vm.$.setupState.loading).toBe(false)
  })

  it("loads the deployment's image after each fetch", async () => {
    const w = shallowMountWithPlugins(Detail, { props: baseProps() })
    await flushPromises()
    expect(getImageApi).toHaveBeenCalledWith(9)
    expect(w.vm.$.setupState.image).toEqual({ id: 9, name: 'IMG-1', displayName: 'Win 11' })

    w.vm.$.setupState.refreshResource()
    await flushPromises()
    expect(getImageApi).toHaveBeenCalledTimes(2)
  })

  it('clears the image when the lookup fails or there is no image', async () => {
    getImageApi.mockRejectedValueOnce(new Error('gone'))
    const w = shallowMountWithPlugins(Detail, { props: baseProps() })
    await flushPromises()
    expect(w.vm.$.setupState.image).toEqual({})

    getDeploymentTaskApi.mockResolvedValueOnce({ ...DEPLOYMENT, imageId: undefined })
    w.vm.$.setupState.refreshResource()
    await flushPromises()
    expect(getImageApi).toHaveBeenCalledTimes(1)
    expect(w.vm.$.setupState.image).toEqual({})
  })

  it('refreshResource sets loading flag and re-fetches', async () => {
    const w = shallowMountWithPlugins(Detail, { props: baseProps() })
    await flushPromises()
    getDeploymentTaskApi.mockClear()
    w.vm.$.setupState.refreshResource()
    expect(w.vm.$.setupState.loading).toBe(true)
    expect(getDeploymentTaskApi).toHaveBeenCalledWith(1)
    await flushPromises()
    expect(w.vm.$.setupState.loading).toBe(false)
  })

  it('handleEdit populates editForm and opens drawer', async () => {
    const w = shallowMountWithPlugins(Detail, { props: baseProps() })
    await flushPromises()
    w.vm.$.setupState.resource = { id: 1, startTime: 100, expiryTime: 200 }
    w.vm.$.setupState.handleEdit()
    expect(w.vm.$.setupState.isEditing).toBe(true)
    expect(w.vm.$.setupState.editForm.startTime).toBe(100)
    expect(w.vm.$.setupState.editForm.expiryTime).toBe(200)
  })

  it('handleUpdateDeployment calls updateDeploymentTaskApi and refreshes', async () => {
    updateDeploymentTaskApi.mockResolvedValueOnce()
    const w = shallowMountWithPlugins(Detail, { props: baseProps() })
    await flushPromises()
    w.vm.$.setupState.editForm.startTime = 1700000000000
    w.vm.$.setupState.editForm.expiryTime = 1700003600000
    w.vm.$.setupState.handleUpdateDeployment()
    expect(updateDeploymentTaskApi).toHaveBeenCalledWith({
      id: 1,
      startTime: 1700000000000,
      expiryTime: 1700003600000,
    })
    await flushPromises()
    expect(w.vm.$.setupState.isEditing).toBe(false)
    expect(w.vm.$.setupState.updating).toBe(false)
  })

  it('handleUpdateDeployment handles update rejection', async () => {
    updateDeploymentTaskApi.mockRejectedValueOnce(new Error('fail'))
    const w = shallowMountWithPlugins(Detail, { props: baseProps() })
    await flushPromises()
    w.vm.$.setupState.handleUpdateDeployment()
    await flushPromises()
    expect(w.vm.$.setupState.updating).toBe(false)
  })

  it('handleDelete calls deleteDeploymentTaskApi and routes back', async () => {
    deleteDeploymentTaskApi.mockResolvedValueOnce()
    const w = shallowMountWithPlugins(Detail, { props: baseProps() })
    await flushPromises()
    w.vm.$.setupState.handleDelete()
    expect(deleteDeploymentTaskApi).toHaveBeenCalledWith(1)
    await flushPromises()
    expect(routerPush).toHaveBeenCalledWith({ name: 'os-deployment.deployment-list' })
  })

  it('isDeploymentStarted true when startTime <= now and not expired', async () => {
    const w = shallowMountWithPlugins(Detail, { props: baseProps() })
    await flushPromises()
    w.vm.$.setupState.resource = {
      id: 1,
      startTime: Date.now() - 100000,
      expiryTime: Date.now() + 100000,
    }
    expect(w.vm.$.setupState.isDeploymentStarted).toBe(true)
    expect(w.vm.$.setupState.isStartDateDisabled).toBe(true)
  })

  it('isDeploymentStarted false when scheduled in future', async () => {
    const w = shallowMountWithPlugins(Detail, { props: baseProps() })
    await flushPromises()
    w.vm.$.setupState.resource = { id: 1, startTime: Date.now() + 100000, expiryTime: 0 }
    expect(w.vm.$.setupState.isDeploymentStarted).toBe(false)
  })

  it('isDeploymentStarted false once the deployment has expired', async () => {
    const w = shallowMountWithPlugins(Detail, { props: baseProps() })
    await flushPromises()
    w.vm.$.setupState.resource = {
      id: 1,
      startTime: Date.now() - 200000,
      expiryTime: Date.now() - 100000,
    }
    expect(w.vm.$.setupState.isDeploymentStarted).toBe(false)
  })

  it('disabledStartTime fn returns true for past dates', async () => {
    const w = shallowMountWithPlugins(Detail, { props: baseProps() })
    await flushPromises()
    expect(w.vm.$.setupState.disabledStartTime(new Date(Date.now() - 100000))).toBe(true)
  })

  it('minEndDate keeps a running deployment from moving its expiry earlier', async () => {
    const w = shallowMountWithPlugins(Detail, { props: baseProps() })
    await flushPromises()
    const expiry = Date.now() + 500000
    w.vm.$.setupState.resource = { id: 1, startTime: Date.now() - 1000, expiryTime: expiry }
    expect(w.vm.$.setupState.minEndDate).toBe(expiry)
  })

  it('minEndDate is an hour past the chosen start for a scheduled deployment', async () => {
    const w = shallowMountWithPlugins(Detail, { props: baseProps() })
    await flushPromises()
    w.vm.$.setupState.editForm.startTime = 1700000000000
    expect(w.vm.$.setupState.minEndDate).toBe(1700000000000 + 3600000)
  })
})

/**
 * The V2 shell is stubbed to render its slots, so the header actions the
 * orchestrator supplies, and the drawer it owns, are exercised for real.
 */
describe('components/detail.vue rendered page', () => {
  const stubs = {
    FlotoContentLoader: {
      name: 'FlotoContentLoader',
      props: { loading: { type: Boolean, default: false } },
      template: '<div class="loader"><slot /></div>',
    },
    DetailV2: {
      name: 'OsDeploymentDetailV2',
      props: [
        'resource',
        'image',
        'moduleName',
        'allowedTabs',
        'activeTabKey',
        'tabComponent',
        'tabComponentProps',
      ],
      emits: ['update:activeTabKey'],
      template:
        '<div class="v2"><slot name="before-title" /><div class="actions"><slot name="actions" /></div></div>',
    },
    FlotoBackButton: { name: 'FlotoBackButton', props: ['to'], template: '<a class="back" />' },
    FlotoDeleteBtn: {
      name: 'FlotoDeleteBtn',
      props: ['message'],
      emits: ['confirm'],
      template: '<div class="del"><slot name="trigger" /></div>',
    },
    FlotoDrawerForm: {
      name: 'FlotoDrawerForm',
      props: { open: { type: Boolean, default: false } },
      emits: ['cancel', 'submit'],
      template: `
        <div class="drawer">
          <div class="dh"><slot name="header" /></div>
          <slot />
          <div class="da"><slot name="actions" :submit="doSubmit" :hide="doHide" /></div>
        </div>
      `,
      setup(_, { emit }) {
        return { doSubmit: () => emit('submit'), doHide: () => emit('cancel') }
      },
    },
    FlotoFormItem: {
      name: 'FlotoFormItem',
      props: {
        modelValue: { type: null, default: undefined },
        label: { type: String, default: '' },
        rules: { type: null, default: undefined },
      },
      emits: ['update:modelValue'],
      template: '<div class="fi"><slot /></div>',
    },
    FlotoDatePicker: {
      name: 'FlotoDatePicker',
      props: {
        modelValue: { type: null, default: undefined },
        showTime: { type: Boolean, default: false },
        disabled: { type: Boolean, default: false },
        minDate: { type: Number, default: undefined },
        disabledTime: { type: Function, default: undefined },
      },
      emits: ['update:modelValue'],
      template: '<div class="dp" />',
    },
    MTooltip: { name: 'MTooltip', template: '<div><slot name="trigger" /><slot /></div>' },
    MButton: {
      name: 'MButton',
      props: { loading: { type: Boolean, default: false }, variant: { type: String, default: '' } },
      template: '<button v-bind="$attrs"><slot /></button>',
    },
    MIcon: { name: 'MIcon', props: ['name'], template: '<i v-bind="$attrs" />' },
    MRow: { template: '<div><slot /></div>' },
    MCol: { template: '<div><slot /></div>' },
  }

  const mountDetail = async (resource = {}) => {
    getDeploymentTaskApi.mockResolvedValue({ ...DEPLOYMENT, ...resource })
    const w = shallowMountWithPlugins(Detail, { props: baseProps(), global: { stubs } })
    await flushPromises()
    return w
  }

  const shell = (w) => w.findComponent({ name: 'OsDeploymentDetailV2' })

  beforeEach(() => {
    vi.clearAllMocks()
    getImageApi.mockResolvedValue({ id: 9, name: 'IMG-1', displayName: 'Win 11' })
    updateDeploymentTaskApi.mockResolvedValue({})
    deleteDeploymentTaskApi.mockResolvedValue({})
  })

  describe('shell wiring', () => {
    // Pins the V2 loading skeleton so the page can't slip back to the V1 shape.
    it('asks the content loader for the V2 skeleton', async () => {
      const wrapper = await mountDetail()
      const loader = wrapper.findComponent({ name: 'FlotoContentLoader' })
      expect(loader.attributes('skeleton')).toBe('detail-v2')
      const skeletonProps = loader.vm.$attrs['skeleton-props'] ?? loader.vm.$attrs.skeletonProps
      expect(skeletonProps).toBeUndefined()
    })

    it('hands the deployment, its image and the module to the V2 shell', async () => {
      const w = await mountDetail()
      expect(shell(w).props('resource').id).toBe(1)
      expect(shell(w).props('image')).toEqual({ id: 9, name: 'IMG-1', displayName: 'Win 11' })
      expect(shell(w).props('moduleName')).toBe('os_deployment')
    })

    it('keeps the legacy tabs, installation status first', async () => {
      const w = await mountDetail()
      expect(
        shell(w)
          .props('allowedTabs')
          .map((t) => [t.id, t.name])
      ).toEqual([
        ['installation-status', 'installation_status'],
        ['audit-trail', 'audit_trail'],
      ])
      expect(shell(w).props('activeTabKey')).toBe('installation-status')
      expect(shell(w).props('tabComponent').name).toBe('InstallationStatusTab')
      expect(shell(w).props('tabComponentProps')).toEqual({})
    })

    it('switches to the audit trail, scoped to this module', async () => {
      const w = await mountDetail()
      await shell(w).vm.$emit('update:activeTabKey', 'audit-trail')

      expect(w.vm.$.setupState.activeTabKey).toBe('audit-trail')
      expect(shell(w).props('tabComponent').name).toBe('AuditContainer')
      expect(shell(w).props('tabComponentProps')).toEqual({ moduleName: 'os_deployment' })
    })

    it('points the back button at the deployment list', async () => {
      const w = await mountDetail()
      expect(w.findComponent({ name: 'FlotoBackButton' }).props('to')).toEqual({
        name: 'os-deployment.deployment-list',
      })
    })

    it('renders nothing while still loading', async () => {
      getDeploymentTaskApi.mockImplementation(() => new Promise(() => {}))
      const w = shallowMountWithPlugins(Detail, { props: baseProps(), global: { stubs } })

      expect(shell(w).exists()).toBe(false)
      expect(w.findComponent({ name: 'FlotoContentLoader' }).props('loading')).toBe(true)
    })

    it('renders nothing when the deployment cannot be loaded', async () => {
      getDeploymentTaskApi.mockRejectedValueOnce(new Error('gone'))
      const w = shallowMountWithPlugins(Detail, { props: baseProps(), global: { stubs } })
      await flushPromises()

      expect(w.vm.$.setupState.loading).toBe(false)
      expect(shell(w).exists()).toBe(false)
    })
  })

  describe('header actions', () => {
    it('refetches from the refresh button', async () => {
      const w = await mountDetail()
      expect(getDeploymentTaskApi).toHaveBeenCalledTimes(1)

      await w.find('#refresh-btn').trigger('click')
      await flushPromises()

      expect(getDeploymentTaskApi).toHaveBeenCalledTimes(2)
    })

    it('opens the edit drawer from the edit button', async () => {
      const w = await mountDetail({ startTime: 111, expiryTime: 222 })

      await w.find('#edit-btn').trigger('click')

      expect(w.vm.$.setupState.isEditing).toBe(true)
      expect(w.findComponent({ name: 'FlotoDrawerForm' }).props('open')).toBe(true)
      expect(w.vm.$.setupState.editForm).toEqual({ startTime: 111, expiryTime: 222 })
    })

    it('asks before deleting, with the legacy confirmation', async () => {
      const w = await mountDetail()
      const del = w.findComponent({ name: 'FlotoDeleteBtn' })
      expect(del.props('message')).toBe('confirm_delete_item')
      expect(del.find('#delete-btn').exists()).toBe(true)
    })

    it('deletes and navigates back on confirmation', async () => {
      const w = await mountDetail()

      await w.findComponent({ name: 'FlotoDeleteBtn' }).vm.$emit('confirm')
      await flushPromises()

      expect(deleteDeploymentTaskApi).toHaveBeenCalledWith(1)
      expect(routerPush).toHaveBeenCalledWith({ name: 'os-deployment.deployment-list' })
    })

    it('stays on the page when the delete fails', async () => {
      deleteDeploymentTaskApi.mockRejectedValueOnce(new Error('nope'))
      const w = await mountDetail()

      await w.findComponent({ name: 'FlotoDeleteBtn' }).vm.$emit('confirm')
      await flushPromises()

      expect(routerPush).not.toHaveBeenCalled()
    })
  })

  describe('edit drawer', () => {
    const openDrawer = async (resource = {}) => {
      const w = await mountDetail(resource)
      await w.find('#edit-btn').trigger('click')
      return w
    }

    const itemByLabel = (w, label) =>
      w.findAllComponents({ name: 'FlotoFormItem' }).find((c) => c.props('label') === label)

    it('titles the drawer as a deployment edit', async () => {
      const w = await openDrawer()
      expect(w.find('.dh').text()).toBe('edit_module')
    })

    it('requires a non-zero start date', async () => {
      const w = await openDrawer()
      expect(itemByLabel(w, 'start_date').props('rules')).toBe('required|nonzero')
    })

    it('updates startTime from the form item v-model', async () => {
      const w = await openDrawer()
      await itemByLabel(w, 'start_date').vm.$emit('update:modelValue', 999)
      expect(w.vm.$.setupState.editForm.startTime).toBe(999)
    })

    it('updates startTime from the date picker v-model', async () => {
      const w = await openDrawer()
      await w.findAllComponents({ name: 'FlotoDatePicker' })[0].vm.$emit('update:modelValue', 888)
      expect(w.vm.$.setupState.editForm.startTime).toBe(888)
    })

    it('updates expiryTime from the form item v-model', async () => {
      const w = await openDrawer()
      await itemByLabel(w, 'expires_on').vm.$emit('update:modelValue', 777)
      expect(w.vm.$.setupState.editForm.expiryTime).toBe(777)
    })

    it('updates expiryTime from the date picker v-model', async () => {
      const w = await openDrawer()
      await w.findAllComponents({ name: 'FlotoDatePicker' })[1].vm.$emit('update:modelValue', 666)
      expect(w.vm.$.setupState.editForm.expiryTime).toBe(666)
    })

    it('locks the start date once the deployment is running', async () => {
      const now = Date.now()
      const w = await openDrawer({ startTime: now - 10000, expiryTime: now + 100000 })
      expect(w.findAllComponents({ name: 'FlotoDatePicker' })[0].props('disabled')).toBe(true)
    })

    it('leaves the start date editable for a scheduled deployment', async () => {
      const now = Date.now()
      const w = await openDrawer({ startTime: now + 100000, expiryTime: now + 200000 })
      expect(w.findAllComponents({ name: 'FlotoDatePicker' })[0].props('disabled')).toBe(false)
    })

    it('rejects a start time in the past', async () => {
      const w = await openDrawer()
      const disabledTime = w.findAllComponents({ name: 'FlotoDatePicker' })[0].props('disabledTime')
      expect(disabledTime(new Date(Date.now() - 60000))).toBe(true)
      expect(disabledTime(new Date(Date.now() + 60000))).toBe(false)
    })

    it('bounds the expiry by minEndDate in both the rule and the picker', async () => {
      const w = await openDrawer()
      const min = w.vm.$.setupState.minEndDate
      expect(itemByLabel(w, 'expires_on').props('rules')).toEqual({ min_date: min })
      expect(w.findAllComponents({ name: 'FlotoDatePicker' })[1].props('minDate')).toBe(min)
    })

    it('saves the edited window and refreshes', async () => {
      const w = await openDrawer({ startTime: 111, expiryTime: 222 })

      await w.findComponent({ name: 'FlotoDrawerForm' }).vm.$emit('submit')
      await flushPromises()

      expect(updateDeploymentTaskApi).toHaveBeenCalledWith({
        id: 1,
        startTime: 111,
        expiryTime: 222,
      })
      expect(w.vm.$.setupState.isEditing).toBe(false)
      expect(getDeploymentTaskApi).toHaveBeenCalledTimes(2)
    })

    it('sends an undefined start and a zero expiry when the fields are cleared', async () => {
      const w = await openDrawer({ startTime: 0, expiryTime: 0 })

      await w.findComponent({ name: 'FlotoDrawerForm' }).vm.$emit('submit')
      await flushPromises()

      expect(updateDeploymentTaskApi).toHaveBeenCalledWith({
        id: 1,
        startTime: undefined,
        expiryTime: 0,
      })
    })

    it('keeps the drawer open and clears the spinner when the save fails', async () => {
      updateDeploymentTaskApi.mockRejectedValueOnce(new Error('boom'))
      const w = await openDrawer({ startTime: 111 })

      await w.findComponent({ name: 'FlotoDrawerForm' }).vm.$emit('submit')
      await flushPromises()

      expect(w.vm.$.setupState.isEditing).toBe(true)
      expect(w.vm.$.setupState.updating).toBe(false)
    })

    it('submits and closes from the drawer action buttons', async () => {
      const w = await openDrawer({ startTime: 111 })

      await w.find('.da').findAll('button')[0].trigger('click')
      await flushPromises()
      expect(updateDeploymentTaskApi).toHaveBeenCalled()

      await w.find('#edit-btn').trigger('click')
      await w.find('.da').findAll('button')[1].trigger('click')
      expect(w.vm.$.setupState.isEditing).toBe(false)
    })

    it('closes from the drawer cancel event', async () => {
      const w = await openDrawer()
      await w.findComponent({ name: 'FlotoDrawerForm' }).vm.$emit('cancel')
      expect(w.vm.$.setupState.isEditing).toBe(false)
    })

    it('shows the update button as busy while saving', async () => {
      const w = await openDrawer()
      w.vm.$.setupState.updating = true
      await w.vm.$nextTick()
      expect(w.find('.da').findAllComponents({ name: 'MButton' })[0].props('loading')).toBe(true)
    })
  })
})
