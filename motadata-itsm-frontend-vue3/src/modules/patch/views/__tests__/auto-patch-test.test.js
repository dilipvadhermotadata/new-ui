import { describe, it, expect, vi, beforeEach } from 'vitest'
import { shallowMount, mount } from '@vue/test-utils'
import { createPinia, setActivePinia } from 'pinia'

const mockGetApi = vi.fn().mockResolvedValue({ items: [], total: 0 })
const mockCreateApi = vi.fn().mockResolvedValue({})
const mockUpdateApi = vi.fn().mockResolvedValue({})
const mockDeleteApi = vi.fn().mockResolvedValue({})
const mockToggleEnableApi = vi.fn().mockResolvedValue({})

vi.mock('../../api/auto-test-patch-api', () => ({
  getApi: (...args) => mockGetApi(...args),
  createApi: (...args) => mockCreateApi(...args),
  updateApi: (...args) => mockUpdateApi(...args),
  deleteApi: (...args) => mockDeleteApi(...args),
  toggleEnableApi: (...args) => mockToggleEnableApi(...args),
}))
vi.mock('../../components/auto-patch-test/auto-patch-test-deployments-drawer.vue', () => ({
  default: {
    name: 'AutoPatchTestDeploymentsDrawer',
    props: ['patchTest'],
    template: '<div class="drawer-stub" />',
  },
}))
vi.mock('../../components/auto-patch-test/auto-patch-test-form.vue', () => ({
  default: { name: 'AutoPatchTestForm', props: ['patch', 'resetForm'], template: '<div />' },
}))
vi.mock('@/filters/datetime', () => ({ default: vi.fn((v) => String(v)) }))

import AutoPatchTest from '../auto-patch-test.vue'

describe('AutoPatchTestList (auto-patch-test.vue)', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    setActivePinia(createPinia())
  })

  const mountComponent = () => shallowMount(AutoPatchTest)

  it('renders without errors', () => {
    const wrapper = mountComponent()
    expect(wrapper.exists()).toBe(true)
  })

  it('tableColumns has expected keys', () => {
    const wrapper = mountComponent()
    const keys = wrapper.vm.tableColumns.map((c) => c.key)
    expect(keys).toContain('id')
    expect(keys).toContain('displayName')
    expect(keys).toContain('totalTests')
    expect(keys).toContain('pendingTests')
    expect(keys).toContain('completedTests')
    expect(keys).toContain('lastRunTime')
    expect(keys).toContain('nextRunTime')
    expect(keys).toContain('enabled')
    expect(keys).toContain('actions')
  })

  it('defaultData has expected defaults', () => {
    const wrapper = mountComponent()
    const data = wrapper.vm.defaultData
    expect(data.appSelectionType).toBe('all_application')
    expect(data.platform).toBe('windows')
    expect(data.patchSeverities).toHaveLength(5)
  })

  it('fetchFn delegates to getApi', async () => {
    const wrapper = mountComponent()
    await wrapper.vm.fetchFn(10, 0)
    expect(mockGetApi).toHaveBeenCalledWith(10, 0)
  })

  it('createFn delegates to createApi', async () => {
    const wrapper = mountComponent()
    const data = { displayName: 'Test' }
    await wrapper.vm.createFn(data)
    expect(mockCreateApi).toHaveBeenCalledWith(data)
  })

  it('updateFn delegates to updateApi', async () => {
    const wrapper = mountComponent()
    const data = { id: 1 }
    await wrapper.vm.updateFn(data)
    expect(mockUpdateApi).toHaveBeenCalledWith(data)
  })

  it('deleteFn delegates to deleteApi', async () => {
    const wrapper = mountComponent()
    const item = { id: 1 }
    await wrapper.vm.deleteFn(item)
    expect(mockDeleteApi).toHaveBeenCalledWith(item)
  })

  it('toggleFn calls toggleEnableApi with correct params', async () => {
    mockToggleEnableApi.mockResolvedValueOnce({})
    const wrapper = mountComponent()
    const refreshFn = vi.fn()
    await wrapper.vm.toggleFn({ id: 5, disabled: true }, refreshFn)
    expect(mockToggleEnableApi).toHaveBeenCalledWith(5, { disabled: true })
    expect(refreshFn).toHaveBeenCalled()
  })

  it('toggleFn with enabled item passes disabled:false', async () => {
    mockToggleEnableApi.mockResolvedValueOnce({})
    const wrapper = mountComponent()
    const refreshFn = vi.fn()
    await wrapper.vm.toggleFn({ id: 3, disabled: false }, refreshFn)
    expect(mockToggleEnableApi).toHaveBeenCalledWith(3, { disabled: false })
    expect(refreshFn).toHaveBeenCalled()
  })

  it('handleViewTrigger sets up view ref and calls open', async () => {
    const wrapper = mountComponent()
    const mockOpen = vi.fn()
    // Simulate setting a view ref
    wrapper.vm.setViewRef(1, { open: mockOpen })
    wrapper.vm.handleViewTrigger(1, { id: 1 })
    // Wait for setTimeout
    await new Promise((r) => setTimeout(r, 500))
    expect(mockOpen).toHaveBeenCalled()
  })

  it('setViewRef stores element reference', () => {
    const wrapper = mountComponent()
    const mockEl = { open: vi.fn() }
    wrapper.vm.setViewRef(42, mockEl)
    expect(wrapper.vm.viewRefs[42]).toStrictEqual(mockEl)
  })

  it('setViewRef ignores null element', () => {
    const wrapper = mountComponent()
    wrapper.vm.setViewRef(42, null)
    expect(wrapper.vm.viewRefs[42]).toBeUndefined()
  })

  it('handleViewTrigger does not throw when ref has no open method', () => {
    vi.useFakeTimers()
    const wrapper = mountComponent()
    wrapper.vm.setViewRef(10, {})
    expect(() => {
      wrapper.vm.handleViewTrigger(10, { id: 10 })
      vi.advanceTimersByTime(500)
    }).not.toThrow()
    vi.useRealTimers()
  })

  it('handleViewTrigger does not throw when ref does not exist', () => {
    vi.useFakeTimers()
    const wrapper = mountComponent()
    expect(() => {
      wrapper.vm.handleViewTrigger(999, { id: 999 })
      vi.advanceTimersByTime(500)
    }).not.toThrow()
    vi.useRealTimers()
  })

  it('handleViewTrigger uses setTimeout with 400ms delay', () => {
    vi.useFakeTimers()
    const wrapper = mountComponent()
    const mockOpen = vi.fn()
    wrapper.vm.setViewRef(1, { open: mockOpen })
    wrapper.vm.handleViewTrigger(1, { id: 1 })
    expect(mockOpen).not.toHaveBeenCalled()
    vi.advanceTimersByTime(399)
    expect(mockOpen).not.toHaveBeenCalled()
    vi.advanceTimersByTime(1)
    expect(mockOpen).toHaveBeenCalled()
    vi.useRealTimers()
  })

  it('defaultData expireAfterTimeUnit is hours', () => {
    const wrapper = mountComponent()
    expect(wrapper.vm.defaultData.expireAfterTimeUnit).toBe('hours')
  })

  it('defaultData patchSeverities contains critical', () => {
    const wrapper = mountComponent()
    expect(wrapper.vm.defaultData.patchSeverities).toContain('critical')
  })

  it('defaultData patchSeverities contains all 5 severity levels', () => {
    const wrapper = mountComponent()
    expect(wrapper.vm.defaultData.patchSeverities).toEqual([
      'critical',
      'important',
      'moderate',
      'low',
      'unspecified',
    ])
  })

  it('setViewRef overwrites existing ref with same id', () => {
    const wrapper = mountComponent()
    const el1 = { open: vi.fn() }
    const el2 = { open: vi.fn() }
    wrapper.vm.setViewRef(1, el1)
    wrapper.vm.setViewRef(1, el2)
    expect(wrapper.vm.viewRefs[1]).toStrictEqual(el2)
  })

  it('setViewRef stores multiple different refs', () => {
    const wrapper = mountComponent()
    const el1 = { open: vi.fn() }
    const el2 = { open: vi.fn() }
    wrapper.vm.setViewRef(1, el1)
    wrapper.vm.setViewRef(2, el2)
    expect(wrapper.vm.viewRefs[1]).toStrictEqual(el1)
    expect(wrapper.vm.viewRefs[2]).toStrictEqual(el2)
  })

  it('tableColumns has 9 columns', () => {
    const wrapper = mountComponent()
    expect(wrapper.vm.tableColumns).toHaveLength(9)
  })

  it('fetchFn passes correct limit and offset', async () => {
    const wrapper = mountComponent()
    await wrapper.vm.fetchFn(25, 50)
    expect(mockGetApi).toHaveBeenCalledWith(25, 50)
  })

  it('createFn returns the API response', async () => {
    const response = { id: 1, name: 'APT-1' }
    mockCreateApi.mockResolvedValueOnce(response)
    const wrapper = mountComponent()
    const result = await wrapper.vm.createFn({ displayName: 'Test' })
    expect(result).toEqual(response)
  })

  it('updateFn returns the API response', async () => {
    const response = { id: 1, displayName: 'Updated' }
    mockUpdateApi.mockResolvedValueOnce(response)
    const wrapper = mountComponent()
    const result = await wrapper.vm.updateFn({ id: 1, displayName: 'Updated' })
    expect(result).toEqual(response)
  })

  it('deleteFn returns the API response', async () => {
    mockDeleteApi.mockResolvedValueOnce({ success: true })
    const wrapper = mountComponent()
    const result = await wrapper.vm.deleteFn({ id: 1 })
    expect(result).toEqual({ success: true })
  })

  describe('rendered slots', () => {
    const spies = {
      create: vi.fn(),
      submit: vi.fn(),
      cancel: vi.fn(),
      edit: vi.fn(),
      remove: vi.fn(),
      refresh: vi.fn(),
      reset: vi.fn(),
    }
    const full = {
      id: 5,
      name: 'APT-5',
      displayName: 'Nightly',
      totalTests: 4,
      pendingTests: 1,
      completedTests: 3,
      lastRunTime: 1111,
      nextRunTime: 2222,
      enabled: true,
    }
    const empty = { id: 0, enabled: false }
    const CrudStub = {
      name: 'FlotoCrudContainer',
      setup: () => ({ spies, full, empty }),
      template: `<div>
        <slot name="add-controls" :create="spies.create" />
        <div v-for="(item, i) in [full, empty]" :key="i" class="row">
          <slot name="form-header" :item="item" />
          <slot name="form-items" :item="item" :resetForm="spies.reset" />
          <slot name="form-actions" :item="item" :submit="spies.submit" :cancel="spies.cancel" :processing="false" />
          <slot name="id" :item="item" /><slot name="displayName" :item="item" />
          <slot name="totalTests" :item="item" /><slot name="pendingTests" :item="item" />
          <slot name="completedTests" :item="item" /><slot name="lastRunTime" :item="item" />
          <slot name="nextRunTime" :item="item" />
          <slot name="enabled" :item="item" :refreshList="spies.refresh" />
          <slot name="actions" :item="item" :remove="spies.remove" :edit="spies.edit" />
        </div></div>`,
    }
    const mountRows = () =>
      mount(AutoPatchTest, {
        global: {
          stubs: {
            FlotoCrudContainer: CrudStub,
            FlotoPageHeader: { template: '<div><slot name="after-title" /></div>' },
            MTooltip: { template: '<div><slot name="trigger" /><slot /></div>' },
            MButton: {
              name: 'MButton',
              emits: ['click'],
              template: '<button @click="$emit(\'click\')"><slot /></button>',
            },
            MIcon: {
              name: 'MIcon',
              props: ['name'],
              emits: ['click'],
              template: '<i :data-name="name" @click="$emit(\'click\')" />',
            },
            FlotoDeleteBtn: { name: 'FlotoDeleteBtn', emits: ['confirm'], template: '<i />' },
          },
        },
      })

    beforeEach(() => Object.values(spies).forEach((f) => f.mockClear()))

    it('renders the values of a full row and placeholders for an empty one', () => {
      const rows = mountRows().findAll('.row')
      expect(rows[0].text()).toContain('APT-5')
      expect(rows[0].text()).toContain('Nightly')
      expect(rows[0].text()).toContain('1111')
      expect(rows[0].text()).toContain('2222')
      expect(rows[1].text().match(/---/g)).toHaveLength(7)
    })

    it('uses create or edit wording in the form header and submit label', () => {
      const rows = mountRows().findAll('.row')
      expect(rows[0].text()).toContain('edit_auto_patch_test')
      expect(rows[1].text()).toContain('create_auto_patch_test')
    })

    it('passes the item and reset callback to the form', () => {
      const form = mountRows().findAllComponents({ name: 'AutoPatchTestForm' })[0]
      expect(form.props('patch')).toEqual(full)
      form.props('resetForm')()
      expect(spies.reset).toHaveBeenCalled()
    })

    it('header create, form submit and cancel buttons call the container callbacks', async () => {
      const wrapper = mountRows()
      await wrapper.find('#create-btn, button').trigger('click')
      expect(spies.create).toHaveBeenCalledTimes(1)
      const buttons = wrapper.findAllComponents({ name: 'MButton' })
      const submit = buttons.find((b) => b.text() === 'update')
      submit.vm.$emit('click')
      expect(spies.submit).toHaveBeenCalled()
      buttons.find((b) => b.text() === 'cancel').vm.$emit('click')
      expect(spies.cancel).toHaveBeenCalled()
    })

    it('the enabled switch toggles through the api and then refreshes the list', async () => {
      const wrapper = mountRows()
      wrapper.findAllComponents({ name: 'MSwitch' })[0].vm.$emit('change', false)
      await vi.waitFor(() => expect(spies.refresh).toHaveBeenCalled())
      expect(mockToggleEnableApi).toHaveBeenCalledWith(5, { disabled: true })
    })

    it('edit pencil, delete confirm and eye trigger their actions', async () => {
      vi.useFakeTimers()
      const wrapper = mountRows()
      const open = vi.fn()
      wrapper.vm.setViewRef(5, { open })
      const buttons = wrapper.findAllComponents({ name: 'MButton' })
      buttons.find((b) => b.find('[data-name=pencil]').exists()).vm.$emit('click')
      expect(spies.edit).toHaveBeenCalledWith(5, full)
      wrapper.findAllComponents({ name: 'FlotoDeleteBtn' })[0].vm.$emit('confirm')
      expect(spies.remove).toHaveBeenCalled()
      wrapper
        .findAllComponents({ name: 'MIcon' })
        .find((i) => i.props('name') === 'eye')
        .vm.$emit('click')
      vi.advanceTimersByTime(400)
      expect(open).toHaveBeenCalled()
      vi.useRealTimers()
    })

    it('registers each row drawer by item id', () => {
      const wrapper = mountRows()
      const drawers = wrapper.findAllComponents({ name: 'AutoPatchTestDeploymentsDrawer' })
      expect(drawers[0].props('patchTest')).toEqual(full)
      expect(Object.keys(wrapper.vm.viewRefs)).toEqual(expect.arrayContaining(['5', '0']))
    })
  })
})
