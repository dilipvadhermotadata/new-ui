import { describe, it, expect, vi } from 'vitest'
import { shallowMount, flushPromises } from '@vue/test-utils'

vi.mock('@/composables/useI18n', () => ({
  useI18n: () => ({ t: (k) => k, __t: (k) => k, tc: (k) => k }),
}))

vi.mock('@/state/auth/helpers', () => ({
  useAuthComputed: () => ({ isRtl: { value: false } }),
}))

vi.mock('@/data/attachment', () => ({
  buildImageUrlFromRefFileName: (r) => `url:${r}`,
}))

const updateAssetTypeApi = vi.fn(() => Promise.resolve({ id: 1 }))
const createAssetTypeApi = vi.fn(() => Promise.resolve({ id: 2 }))
vi.mock('../../api/asset-type-api.js', () => ({
  updateAssetTypeApi: (...a) => updateAssetTypeApi(...a),
  createAssetTypeApi: (...a) => createAssetTypeApi(...a),
}))

import AssetTypeForm from '../asset-type-form.vue'

const baseProps = (override = {}) => ({
  moduleName: 'asset',
  defaultValue: { name: 'n' },
  ...override,
})

describe('AssetTypeForm', () => {
  it('mounts', () => {
    const w = shallowMount(AssetTypeForm, { props: baseProps() })
    expect(w.exists()).toBe(true)
  })

  it('popoverPlacment is bottomLeft when not rtl', () => {
    const w = shallowMount(AssetTypeForm, { props: baseProps() })
    expect(w.vm.$.setupState.popoverPlacment).toBe('bottomLeft')
  })

  it('isUpdateableOob true by default', () => {
    const w = shallowMount(AssetTypeForm, { props: baseProps() })
    expect(w.vm.$.setupState.isUpdateableOob).toBe(true)
  })

  it('isUpdateableOob false for non-editable edit_action', () => {
    const w = shallowMount(AssetTypeForm, {
      props: baseProps({ actionType: 'edit_action', item: { id: 1, canEdit: false } }),
    })
    expect(w.vm.$.setupState.isUpdateableOob).toBe(false)
  })

  it('isUpdateableOob true for editable edit_action item', () => {
    const w = shallowMount(AssetTypeForm, {
      props: baseProps({ actionType: 'edit_action', item: { id: 1, canEdit: true } }),
    })
    expect(w.vm.$.setupState.isUpdateableOob).toBe(true)
  })

  it('validationRules returns min/max', () => {
    const w = shallowMount(AssetTypeForm, { props: baseProps() })
    expect(w.vm.$.setupState.validationRules).toEqual({ min: 2, max: 10 })
  })

  it('handleChangeImage with data sets fileRefName and src', () => {
    const w = shallowMount(AssetTypeForm, { props: baseProps() })
    w.vm.$.setupState.handleChangeImage([{ refFileName: 'r' }], 'icon')
    expect(w.vm.$.setupState.assetType.fileRefName).toBe('r')
    expect(w.vm.$.setupState.assetType.iconSrc).toBe('url:r')
  })

  it('handleChangeImage with empty data resets', () => {
    const w = shallowMount(AssetTypeForm, { props: baseProps() })
    w.vm.$.setupState.handleChangeImage([], 'icon')
    expect(w.vm.$.setupState.assetType.fileRefName).toBeNull()
    expect(w.vm.$.setupState.assetType.iconSrc).toBeUndefined()
  })

  it('hide resets assetType to defaultValue', () => {
    const w = shallowMount(AssetTypeForm, { props: baseProps() })
    w.vm.$.setupState.mPopoverRef = { hide: vi.fn() }
    w.vm.$.setupState.assetType = { name: 'x' }
    w.vm.$.setupState.hide()
    expect(w.vm.$.setupState.assetType).toEqual({ name: 'n' })
  })

  it('onSubmit calls createAssetTypeApi when no id', async () => {
    createAssetTypeApi.mockClear()
    const w = shallowMount(AssetTypeForm, { props: baseProps() })
    w.vm.$.setupState.mPopoverRef = { hide: vi.fn() }
    await w.vm.$.setupState.onSubmit()
    await flushPromises()
    expect(createAssetTypeApi).toHaveBeenCalled()
    expect(w.emitted('add')).toBeTruthy()
  })

  it('onSubmit calls updateAssetTypeApi when id present', async () => {
    updateAssetTypeApi.mockClear()
    const w = shallowMount(AssetTypeForm, {
      props: baseProps({ defaultValue: { id: 5, name: 'x' } }),
    })
    w.vm.$.setupState.mPopoverRef = { hide: vi.fn() }
    await w.vm.$.setupState.onSubmit()
    await flushPromises()
    expect(updateAssetTypeApi).toHaveBeenCalled()
    expect(w.emitted('update')).toBeTruthy()
  })

  it('onSubmit with parent includes parentId', async () => {
    createAssetTypeApi.mockClear()
    const w = shallowMount(AssetTypeForm, { props: baseProps({ parent: { id: 99 } }) })
    w.vm.$.setupState.mPopoverRef = { hide: vi.fn() }
    await w.vm.$.setupState.onSubmit()
    const arg = createAssetTypeApi.mock.calls[0][2]
    expect(arg.parentId).toBe(99)
  })
})
