import { describe, it, expect, vi } from 'vitest'
import { shallowMount, mount } from '@vue/test-utils'

vi.mock('@/composables/useI18n', () => ({
  useI18n: () => ({ t: (k) => k, tc: (k) => k }),
}))

const getRelationshipTypesApi = vi.fn(() => Promise.resolve([]))
const createRelationshipTypeApi = vi.fn(() => Promise.resolve({}))
const updateRelationshipTypeApi = vi.fn(() => Promise.resolve({}))
const deleteRelationshipTypeApi = vi.fn(() => Promise.resolve())

vi.mock('../../api/asset-relationship-type-api', () => ({
  getRelationshipTypesApi: (...a) => getRelationshipTypesApi(...a),
  createRelationshipTypeApi: (...a) => createRelationshipTypeApi(...a),
  updateRelationshipTypeApi: (...a) => updateRelationshipTypeApi(...a),
  deleteRelationshipTypeApi: (...a) => deleteRelationshipTypeApi(...a),
}))

import AssetRelationshipTypes from '../asset-relationship-types.vue'

describe('AssetRelationshipTypes', () => {
  it('mounts', () => {
    const w = shallowMount(AssetRelationshipTypes)
    expect(w.exists()).toBe(true)
  })

  it('columns has expected keys', () => {
    const w = shallowMount(AssetRelationshipTypes)
    const keys = w.vm.$.setupState.columns.map((c) => c.key)
    expect(keys).toEqual(['id', 'directName', 'inverseName', 'description', 'action'])
  })

  it('getAssetRelationshipTypes passes searchTerm', async () => {
    const w = shallowMount(AssetRelationshipTypes)
    w.vm.$.setupState.searchTerm = 'q'
    await w.vm.$.setupState.getAssetRelationshipTypes(10, 0)
    expect(getRelationshipTypesApi).toHaveBeenCalledWith('q', 10, 0)
  })

  it('updateAssetRelationshipType calls api', async () => {
    const w = shallowMount(AssetRelationshipTypes)
    await w.vm.$.setupState.updateAssetRelationshipType({ id: 1 })
    expect(updateRelationshipTypeApi).toHaveBeenCalledWith({ id: 1 })
  })

  it('createAssetRelationType calls api', async () => {
    const w = shallowMount(AssetRelationshipTypes)
    await w.vm.$.setupState.createAssetRelationType({ name: 'r' })
    expect(createRelationshipTypeApi).toHaveBeenCalledWith({ name: 'r' })
  })

  it('deleteAssetRelationType calls api with id', async () => {
    const w = shallowMount(AssetRelationshipTypes)
    await w.vm.$.setupState.deleteAssetRelationType({ id: 5 })
    expect(deleteRelationshipTypeApi).toHaveBeenCalledWith(5)
  })

  it('searchTerm defaults empty', () => {
    const w = shallowMount(AssetRelationshipTypes)
    expect(w.vm.$.setupState.searchTerm).toBe('')
  })

  it('renders all slots via FlotoCrudContainer', () => {
    const slotProps = {
      create: vi.fn(),
      refreshList: vi.fn(),
      item: { id: 5, directName: 'd', inverseName: 'i', description: '', canEdit: true, canDelete: true },
      submit: vi.fn(),
      cancel: vi.fn(),
      edit: vi.fn(),
      remove: vi.fn(),
      processing: false,
    }
    const stubs = {
      AdminPage: { template: '<div><slot /></div>' },
      FlotoCrudContainer: {
        template: `
          <div>
            <slot name="add-controls" v-bind="slotProps" />
            <slot name="form-header" v-bind="slotProps" />
            <slot name="form-items" v-bind="slotProps" />
            <slot name="form-actions" v-bind="slotProps" />
            <slot name="id" v-bind="slotProps" />
            <slot name="action" v-bind="slotProps" />
          </div>
        `,
        setup() {
          return { slotProps }
        },
      },
    }
    const w = mount(AssetRelationshipTypes, { global: { stubs } })
    expect(w.html()).toBeTruthy()
  })
})
