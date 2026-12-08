import { describe, it, expect, vi } from 'vitest'
import { shallowMount } from '@vue/test-utils'

vi.mock('@data/recursive', () => ({
  findValueObject: vi.fn((tree, id) => {
    if (id === 1) return { systemName: 'Laptop', iconSrc: undefined }
    if (id === 2) return { iconSrc: '/path/to/icon.png' }
    if (id === 3) return { systemName: 'Work Station' }
    if (id === 10) return { systemName: 'Router' }
    return null
  }),
}))

vi.mock('@state/asset-type/helpers', () => ({
  useAssetTypeComputed: () => ({
    assetTypes: { value: [{ id: 1, systemName: 'Laptop' }] },
  }),
}))

vi.mock('@state/ci-type/helpers', () => ({
  useCiTypeComputed: () => ({
    ciTypes: { value: [{ id: 10, systemName: 'Router' }] },
  }),
}))

vi.mock('../custom-icon.vue', () => ({
  default: {
    name: 'CustomIcon',
    props: ['name'],
    template: '<div class="custom-icon" />',
  },
}))

import AssetTypeIcon from '../asset-type-icon.vue'

describe('AssetTypeIcon', () => {
  it('renders without errors', () => {
    const wrapper = shallowMount(AssetTypeIcon)
    expect(wrapper.exists()).toBe(true)
  })

  it('renders CustomIcon child component', () => {
    const wrapper = shallowMount(AssetTypeIcon, {
      props: { assetTypeId: 1 },
    })
    expect(wrapper.findComponent({ name: 'CustomIcon' }).exists()).toBe(true)
  })

  it('iconName uses systemName for assetTypeId', () => {
    const wrapper = shallowMount(AssetTypeIcon, {
      props: { assetTypeId: 1 },
    })
    const state = wrapper.vm.$.setupState
    expect(state.iconName).toBe('laptopIcon')
  })

  it('iconName uses iconSrc when systemName is absent', () => {
    const wrapper = shallowMount(AssetTypeIcon, {
      props: { assetTypeId: 2 },
    })
    const state = wrapper.vm.$.setupState
    expect(state.iconName).toBe('/path/to/icon.png')
  })

  it('iconName defaults to otherIcon when no match found', () => {
    const wrapper = shallowMount(AssetTypeIcon, {
      props: { assetTypeId: 999 },
    })
    const state = wrapper.vm.$.setupState
    expect(state.iconName).toBe('otherIcon')
  })

  it('prefers ciTypeId over assetTypeId', () => {
    const wrapper = shallowMount(AssetTypeIcon, {
      props: { ciTypeId: 10, assetTypeId: 1 },
    })
    const state = wrapper.vm.$.setupState
    expect(state.iconName).toBe('routerIcon')
  })

  it('iconName strips spaces and special chars from systemName', () => {
    const wrapper = shallowMount(AssetTypeIcon, {
      props: { assetTypeId: 3 },
    })
    const state = wrapper.vm.$.setupState
    expect(state.iconName).toBe('workstationIcon')
  })

  it('item returns empty object when no assetTypeId or ciTypeId', () => {
    const wrapper = shallowMount(AssetTypeIcon)
    const state = wrapper.vm.$.setupState
    expect(state.iconName).toBe('otherIcon')
  })

  it('passes iconName to CustomIcon name prop', () => {
    const wrapper = shallowMount(AssetTypeIcon, {
      props: { assetTypeId: 1 },
    })
    const customIcon = wrapper.findComponent({ name: 'CustomIcon' })
    expect(customIcon.props('name')).toBe('laptopIcon')
  })
})
