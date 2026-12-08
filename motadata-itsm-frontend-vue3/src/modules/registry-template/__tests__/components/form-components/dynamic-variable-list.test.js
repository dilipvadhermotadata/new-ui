/**
 * Test type: Component
 * Covers: dynamic-variable-list.vue — column shape, getRegistryItems delegates
 * to API, selection-change re-emit, and exposed refresh.
 */
import { describe, it, expect, vi, beforeEach } from 'vitest'
import { mount } from '@vue/test-utils'

const getRegistryDynamicVariableApiMock = vi.hoisted(() =>
  vi.fn().mockResolvedValue({ items: [{ id: 1 }], total: 1 })
)

vi.mock('../../../registry-template-api', () => ({
  getRegistryDynamicVariableApi: getRegistryDynamicVariableApiMock,
}))

import DynamicVariableList from '../../../components/form-components/dynamic-variable-list.vue'

const refreshMock = vi.fn()

const crudStub = {
  name: 'FlotoCrudContainer',
  props: ['fetchFn', 'columns', 'selectable', 'maxAllowedSelection', 'perPage'],
  emits: ['selection-change'],
  setup(props, { expose }) {
    expose({ refresh: refreshMock })
  },
  template: `<div class="stub-crud" :data-columns='JSON.stringify(columns)'><slot /></div>`,
}

const mountList = () =>
  mount(DynamicVariableList, {
    global: {
      stubs: { FlotoCrudContainer: crudStub },
    },
  })

describe('DynamicVariableList', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    refreshMock.mockReset()
  })

  it('renders the FlotoCrudContainer', () => {
    const wrapper = mountList()
    expect(wrapper.findComponent({ name: 'FlotoCrudContainer' }).exists()).toBe(true)
  })

  it('configures the three expected columns (display_name, variableName, description)', () => {
    const wrapper = mountList()
    const crud = wrapper.findComponent({ name: 'FlotoCrudContainer' })
    expect(crud.props('columns')).toEqual([
      { name: 'display_name', key: 'name' },
      { name: 'variable_name', key: 'variableName' },
      { name: 'description', key: 'description' },
    ])
  })

  it('configures single-selection with a large per-page', () => {
    const crud = mountList().findComponent({ name: 'FlotoCrudContainer' })
    expect(crud.props('selectable')).toBeDefined()
    expect(crud.props('maxAllowedSelection')).toBe(1)
    expect(crud.props('perPage')).toBe(10000)
  })

  it('fetchFn delegates to getRegistryDynamicVariableApi', async () => {
    const crud = mountList().findComponent({ name: 'FlotoCrudContainer' })
    const result = await crud.props('fetchFn')()
    expect(getRegistryDynamicVariableApiMock).toHaveBeenCalledTimes(1)
    expect(result).toEqual({ items: [{ id: 1 }], total: 1 })
  })

  it('re-emits selection-change events from the crud container', async () => {
    const wrapper = mountList()
    const crud = wrapper.findComponent({ name: 'FlotoCrudContainer' })
    await crud.vm.$emit('selection-change', [{ id: 7 }])
    expect(wrapper.emitted('selection-change')).toEqual([[[{ id: 7 }]]])
  })

  it('exposes a refresh() function that delegates to the inner crud ref', () => {
    const wrapper = mountList()
    expect(typeof wrapper.vm.refresh).toBe('function')
    wrapper.vm.refresh()
    expect(refreshMock).toHaveBeenCalledTimes(1)
  })
})
