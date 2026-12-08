/**
 * Test type: Component (behaviour)
 * Covers: the asset/CI scope pickers shared by the record drawers -- which
 * block shows for which module, and that picking a type reaches the parent.
 */
import { describe, it, expect, vi } from 'vitest'
import { mount } from '@vue/test-utils'
import AssetCiTypePickers from '../asset-ci-type-pickers.vue'

vi.mock('@/composables/useI18n', () => ({ useI18n: () => ({ t: (k) => k, tc: (k) => k }) }))

const stubs = {
  FlotoFormItem: {
    name: 'FlotoFormItem',
    template: '<div class="form-item"><slot /></div>',
    props: ['label', 'rules', 'modelValue'],
  },
  FlotoAssetTypePicker: {
    name: 'FlotoAssetTypePicker',
    props: ['modelValue', 'systemName', 'availableAssetType'],
    emits: ['update:modelValue'],
    template: '<button class="asset" @click="$emit(\'update:modelValue\', 42)" />',
  },
  FlotoCITypePicker: {
    name: 'FlotoCITypePicker',
    props: ['modelValue'],
    emits: ['update:modelValue'],
    template: '<button class="ci" @click="$emit(\'update:modelValue\', 7)" />',
  },
}
const mountWith = (props) => mount(AssetCiTypePickers, { props, global: { stubs } })

describe('AssetCiTypePickers', () => {
  it('shows only the asset picker for an asset module', () => {
    const w = mountWith({ isAssetModule: true, availableAssetType: 'asset_hardware' })
    expect(w.find('.asset').exists()).toBe(true)
    expect(w.find('.ci').exists()).toBe(false)
  })

  it('shows only the CI picker for the cmdb module', () => {
    const w = mountWith({ isCmdbModule: true })
    expect(w.find('.ci').exists()).toBe(true)
    expect(w.find('.asset').exists()).toBe(false)
  })

  it('shows nothing for every other module', () => {
    const w = mountWith({})
    expect(w.find('.form-item').exists()).toBe(false)
  })

  it.each([
    [{ isAssetModule: true }, 'asset_type'],
    [{ isCmdbModule: true }, 'ci_type'],
  ])('labels the %o picker %s, not the old Id label', (props, label) => {
    const w = mountWith(props)
    expect(w.findComponent({ name: 'FlotoFormItem' }).props('label')).toBe(label)
  })

  it('reports a picked asset type to the parent', async () => {
    const w = mountWith({ isAssetModule: true, assetTypeId: 1 })
    await w.find('.asset').trigger('click')
    expect(w.emitted('update:assetTypeId')).toEqual([[42]])
  })

  it('reports a picked CI type to the parent', async () => {
    const w = mountWith({ isCmdbModule: true, ciTypeId: 1 })
    await w.find('.ci').trigger('click')
    expect(w.emitted('update:ciTypeId')).toEqual([[7]])
  })

  it('passes the asset family through to the picker', () => {
    const w = mountWith({ isAssetModule: true, availableAssetType: 'asset_software' })
    const picker = w.findComponent({ name: 'FlotoAssetTypePicker' })
    expect(picker.props('systemName')).toBe('asset_software')
    expect(picker.props('availableAssetType')).toBe('asset_software')
  })
})
