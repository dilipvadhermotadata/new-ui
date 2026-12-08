import { describe, it, expect, vi } from 'vitest'
import { mount, shallowMount } from '@vue/test-utils'

// asset-type-icon.vue still reads the eager namespace for name lookup
vi.mock('@modules/asset/icons', () => ({
  __v_isRef: false,
  laptopIcon: { name: 'LaptopIcon', template: '<svg class="laptop-icon" />' },
  serverIcon: { name: 'ServerIcon', template: '<svg class="server-icon" />' },
  unknownIcon: undefined,
  otherIcon: { name: 'OtherIcon', template: '<svg class="other-icon" />' },
  routerIcon: { name: 'RouterIcon', template: '<svg class="router-icon" />' },
}))

// custom-icon.vue now resolves each icon lazily by name via defineAsyncComponent
vi.mock('@modules/asset/icons-lazy', async () => {
  const { defineAsyncComponent } = await import('vue')
  const iconLoaders = {
    laptopIcon: () => Promise.resolve({ default: { template: '<svg class="laptop-icon" />' } }),
    serverIcon: () => Promise.resolve({ default: { template: '<svg class="server-icon" />' } }),
    otherIcon: () => Promise.resolve({ default: { template: '<svg class="other-icon" />' } }),
    routerIcon: () => Promise.resolve({ default: { template: '<svg class="router-icon" />' } }),
    // unknownIcon intentionally absent -> resolvedIcon is null
  }
  return {
    iconLoaders,
    getAsyncIcon: (name) => (iconLoaders[name] ? defineAsyncComponent(iconLoaders[name]) : null),
  }
})

import CustomIcon from '../custom-icon.vue'
import AssetTypeIcon from '../asset-type-icon.vue'

vi.mock('@data/recursive', () => ({
  findValueObject: vi.fn((tree, id) => {
    if (id === 1) return { systemName: 'Laptop', iconSrc: undefined }
    if (id === 2) return { iconSrc: '/path/to/icon.png' }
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

describe('CustomIcon', () => {
  it('renders img when name is numeric (URL-like)', () => {
    const wrapper = mount(CustomIcon, {
      props: { name: '12345' },
    })
    expect(wrapper.find('img').exists()).toBe(true)
    expect(wrapper.find('img').attributes('src')).toBe('12345')
  })

  it('renders container div for non-numeric name', () => {
    const wrapper = mount(CustomIcon, {
      props: { name: 'laptopIcon' },
    })
    expect(wrapper.find('.custom-icon-container').exists()).toBe(true)
  })

  it('applies lg size class by default', () => {
    const wrapper = mount(CustomIcon, {
      props: { name: 'laptopIcon' },
    })
    expect(wrapper.find('.custom-icon-container').classes()).toContain('w-6')
  })

  it('applies md size class', () => {
    const wrapper = mount(CustomIcon, {
      props: { name: 'laptopIcon', size: 'md' },
    })
    expect(wrapper.find('.custom-icon-container').classes()).toContain('w-5')
  })

  it('applies sm size class', () => {
    const wrapper = mount(CustomIcon, {
      props: { name: 'laptopIcon', size: 'sm' },
    })
    expect(wrapper.find('.custom-icon-container').classes()).toContain('w-4')
  })

  it('resolves an async icon component when name matches the loader map', () => {
    const wrapper = mount(CustomIcon, {
      props: { name: 'laptopIcon' },
    })
    // Icons are loaded lazily by name via defineAsyncComponent — a known name
    // resolves to a component; the container is rendered to host it.
    expect(wrapper.vm.$.setupState.resolvedIcon).toBeTruthy()
    expect(wrapper.find('.custom-icon-container').exists()).toBe(true)
  })

  it('resolves to null when name is not in the loader map', () => {
    const wrapper = mount(CustomIcon, {
      props: { name: 'unknownIcon' },
    })
    expect(wrapper.vm.$.setupState.resolvedIcon).toBe(null)
  })

  it('does not render icon component when name not in Icons map', () => {
    const wrapper = mount(CustomIcon, {
      props: { name: 'unknownIcon' },
    })
    expect(wrapper.find('.custom-icon-container').exists()).toBe(true)
    expect(wrapper.find('svg').exists()).toBe(false)
  })
})

describe('AssetTypeIcon', () => {
  it('renders without errors', () => {
    const wrapper = shallowMount(AssetTypeIcon)
    expect(wrapper.exists()).toBe(true)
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

  it('iconName defaults to otherIcon when no match', () => {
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
})
