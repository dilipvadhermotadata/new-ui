import { describe, it, expect, vi, beforeEach } from 'vitest'
import { shallowMount } from '@vue/test-utils'
import { createPinia, setActivePinia } from 'pinia'

const { getAutoTicketCreatesApi, deleteAutoTicketCreateApi, toggleEnableApi } = vi.hoisted(() => ({
  getAutoTicketCreatesApi: vi.fn().mockResolvedValue({ items: [], total: 0 }),
  deleteAutoTicketCreateApi: vi.fn().mockResolvedValue({}),
  toggleEnableApi: vi.fn().mockResolvedValue({}),
}))

vi.mock('../../auto-ticket-create-api', () => ({
  getAutoTicketCreatesApi,
  deleteAutoTicketCreateApi,
  toggleEnableApi,
}))

vi.mock('@/state/modulesStore', () => ({
  useModulesStore: () => ({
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
  AdminPage: { name: 'AdminPage', template: '<div class="stub-AdminPage"><slot /><slot name="add-controls" /></div>' },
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

  it('wires fetchFn → getAutoTicketCreatesApi with limit/offset', async () => {
    const crud = mountList().findComponent({ name: 'FlotoCrudContainer' })
    await crud.props('fetchFn')(25, 50)
    expect(getAutoTicketCreatesApi).toHaveBeenCalledWith(25, 50)
  })

  it('wires deleteFn → deleteAutoTicketCreateApi(id)', async () => {
    const crud = mountList().findComponent({ name: 'FlotoCrudContainer' })
    await crud.props('deleteFn')({ id: 7 })
    expect(deleteAutoTicketCreateApi).toHaveBeenCalledWith(7)
  })

  it('wires updateFn → toggleEnableApi(id, { disabled })', async () => {
    const crud = mountList().findComponent({ name: 'FlotoCrudContainer' })
    await crud.props('updateFn')({ id: 9, disabled: true })
    expect(toggleEnableApi).toHaveBeenCalledWith(9, { disabled: true })
  })
})
