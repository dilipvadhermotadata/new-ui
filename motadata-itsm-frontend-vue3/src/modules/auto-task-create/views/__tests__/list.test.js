import { describe, it, expect, vi, beforeEach } from 'vitest'
import { shallowMount, mount } from '@vue/test-utils'
import { createPinia, setActivePinia } from 'pinia'

const { getAutoTaskCreatesApi, deleteAutoTaskCreateApi, toggleEnableApi } = vi.hoisted(() => ({
  getAutoTaskCreatesApi: vi.fn().mockResolvedValue({ items: [], total: 0 }),
  deleteAutoTaskCreateApi: vi.fn().mockResolvedValue({}),
  toggleEnableApi: vi.fn().mockResolvedValue({}),
}))

vi.mock('../../auto-task-create-api', () => ({
  getAutoTaskCreatesApi,
  deleteAutoTaskCreateApi,
  toggleEnableApi,
}))

vi.mock('@/composables/useModules', () => ({
  useModules: () => ({
    getModuleRoute: (mod, route, args) => ({
      name: route ? `admin.${mod}.${route}` : `admin.${mod}`,
      ...(args || {}),
    }),
  }),
}))

vi.mock('@/filters/datetime', () => ({
  default: (val) => `formatted-${val}`,
}))

const stubs = {
  AdminPage: {
    name: 'AdminPage',
    template: '<div class="stub-AdminPage"><slot /><slot name="add-controls" /></div>',
  },
  FlotoCrudContainer: {
    name: 'FlotoCrudContainer',
    props: ['fetchFn', 'deleteFn', 'updateFn', 'columns'],
    template: '<div class="stub-FlotoCrudContainer"><slot name="add-controls" /></div>',
  },
  FlotoLink: { name: 'FlotoLink', template: '<a class="stub-FlotoLink"><slot /></a>' },
}

import ListView from '../list.vue'

describe('views/list.vue', () => {
  beforeEach(() => {
    setActivePinia(createPinia())
    vi.clearAllMocks()
  })

  const mountList = () => shallowMount(ListView, { global: { stubs } })

  it('renders inside the AdminPage wrapper', () => {
    expect(mountList().find('.stub-AdminPage').exists()).toBe(true)
  })

  it('renders the FlotoCrudContainer', () => {
    expect(mountList().findComponent({ name: 'FlotoCrudContainer' }).exists()).toBe(true)
  })

  it('passes 7 columns including name, subject, frequency, nextFireTime, lastFiredTime, enabled, actions', () => {
    const crud = mountList().findComponent({ name: 'FlotoCrudContainer' })
    const columnKeys = crud.props('columns').map((c) => c.key)
    expect(columnKeys).toEqual([
      'name',
      'subject',
      'frequency',
      'nextFireTime',
      'lastFiredTime',
      'enabled',
      'actions',
    ])
  })

  it('wires fetchFn → getAutoTaskCreatesApi with limit/offset', async () => {
    const crud = mountList().findComponent({ name: 'FlotoCrudContainer' })
    await crud.props('fetchFn')(25, 50)
    expect(getAutoTaskCreatesApi).toHaveBeenCalledWith(25, 50)
  })

  it('wires deleteFn → deleteAutoTaskCreateApi(id)', async () => {
    const crud = mountList().findComponent({ name: 'FlotoCrudContainer' })
    await crud.props('deleteFn')({ id: 7 })
    expect(deleteAutoTaskCreateApi).toHaveBeenCalledWith(7)
  })

  it('wires updateFn → toggleEnableApi(id, { disabled })', async () => {
    const crud = mountList().findComponent({ name: 'FlotoCrudContainer' })
    await crud.props('updateFn')({ id: 9, disabled: true })
    expect(toggleEnableApi).toHaveBeenCalledWith(9, { disabled: true })
  })

  describe('row cells', () => {
    const updateSpy = vi.fn()
    const removeSpy = vi.fn()
    const rowA = {
      id: 1,
      name: 'Daily',
      subject: 'Do it',
      frequency: 'daily',
      nextFireTime: 111,
      lastFiredTime: 222,
      enabled: true,
    }
    const rowB = { id: 2, name: 'Never', subject: 'S', frequency: 'weekly', enabled: false }
    const CrudStub = {
      name: 'FlotoCrudContainer',
      props: ['fetchFn', 'deleteFn', 'updateFn', 'columns'],
      setup: () => ({ rowA, rowB, updateSpy, removeSpy }),
      template: `<table><tbody>
        <slot name="add-controls" />
        <tr v-for="r in [rowA, rowB]" :key="r.id" class="row">
          <slot name="name" :item="r" /><slot name="subject" :item="r" />
          <slot name="frequency" :item="r" /><slot name="nextFireTime" :item="r" />
          <slot name="lastFiredTime" :item="r" />
          <slot name="enabled" :item="r" :update="updateSpy" />
          <slot name="actions" :item="r" :remove="() => removeSpy(r.id)" />
        </tr></tbody></table>`,
    }
    const mountRows = () =>
      mount(ListView, {
        global: {
          stubs: {
            AdminPage: { template: '<div><slot /></div>' },
            FlotoCrudContainer: CrudStub,
            FlotoLink: { name: 'FlotoLink', props: ['to'], template: '<a><slot /></a>' },
            MTooltip: { template: '<div><slot name="trigger" /><slot /></div>' },
            FlotoDeleteBtn: { name: 'FlotoDeleteBtn', template: '<span />' },
          },
        },
      })

    beforeEach(() => {
      updateSpy.mockClear()
      removeSpy.mockClear()
    })

    it('shows name links to the edit route and the create link', () => {
      const wrapper = mountRows()
      const rows = wrapper.findAll('.row')
      expect(rows[0].text()).toContain('Daily')
      const links = wrapper.findAllComponents({ name: 'FlotoLink' })
      const edit = links.find((l) => l.props('to')?.name === 'admin.auto-task-create.edit')
      expect(edit.props('to').params).toEqual({ id: 1 })
      expect(links.some((l) => l.props('to')?.name === 'admin.auto-task-create.create')).toBe(true)
    })

    it('formats execution times when present and shows placeholders when absent', () => {
      const rows = mountRows().findAll('.row')
      expect(rows[0].text()).toContain('formatted-111')
      expect(rows[0].text()).toContain('formatted-222')
      expect(rows[1].text()).not.toContain('formatted-')
      expect(rows[1].text().match(/---/g)).toHaveLength(2)
    })

    it('translates the frequency and shows the subject', () => {
      const rows = mountRows().findAll('.row')
      expect(rows[0].text()).toContain('Do it')
      expect(rows[0].text()).toContain('daily')
    })

    it('toggling the switch updates the item with the inverted disabled flag', () => {
      const wrapper = mountRows()
      const switches = wrapper.findAllComponents({ name: 'MSwitch' })
      switches[0].vm.$emit('change', false)
      expect(updateSpy).toHaveBeenCalledWith({ ...rowA, disabled: true })
      switches[1].vm.$emit('change', true)
      expect(updateSpy).toHaveBeenLastCalledWith({ ...rowB, disabled: false })
    })

    it('confirming the delete button removes that row', () => {
      const wrapper = mountRows()
      wrapper.findAllComponents({ name: 'FlotoDeleteBtn' })[1].vm.$emit('confirm')
      expect(removeSpy).toHaveBeenCalledWith(2)
    })
  })
})
