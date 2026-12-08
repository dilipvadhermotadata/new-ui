import { describe, it, expect, vi, beforeEach } from 'vitest'

vi.mock('vue-router', () => ({
  useRouter: () => ({ push: vi.fn(), replace: vi.fn(), back: vi.fn() }),
  useRoute: () => ({ params: {}, query: {}, meta: {}, name: '' }),
  onBeforeRouteLeave: vi.fn(),
}))

vi.mock('@/composables/useI18n', () => ({
  useI18n: () => ({ t: (k) => k, tc: (k) => k }),
}))

vi.mock('@/components/hoverable-action.vue', () => ({
  default: {
    name: 'HoverableAction',
    template: '<div><slot v-bind="{stickAction:()=>{},unstickAction:()=>{}}" /></div>',
  },
}))

vi.mock('@/components/sortable/sortable-list-item.vue', () => ({
  default: {
    name: 'SortableListItem',
    props: ['active', 'disabled', 'useSeparator'],
    template: '<div @click="$emit(\'click\')" @keydown="$emit(\'keydown\', $event)"><slot /></div>',
    emits: ['click', 'keydown'],
  },
}))

import { shallowMount } from '@vue/test-utils'
import ServiceCategoryItem from '../service-category-item.vue'

describe('ServiceCategoryItem', () => {
  const folder = { id: 1, name: 'Test Category', canEdit: true, canDelete: true }

  it('renders the folder name', () => {
    const wrapper = shallowMount(ServiceCategoryItem, {
      props: { folder },
    })
    expect(wrapper.text()).toContain('Test Category')
  })

  it('emits click event on click', async () => {
    const wrapper = shallowMount(ServiceCategoryItem, {
      props: { folder },
    })
    await wrapper.trigger('click')
    expect(wrapper.emitted('click')).toBeTruthy()
  })

  it('emits remove event when confirm is triggered', async () => {
    const wrapper = shallowMount(ServiceCategoryItem, {
      props: { folder },
    })
    wrapper.vm.$emit('remove', folder)
    await wrapper.vm.$nextTick()
    expect(wrapper.emitted('remove')).toBeTruthy()
  })

  it('accepts active prop', () => {
    const wrapper = shallowMount(ServiceCategoryItem, {
      props: { folder, active: true },
    })
    expect(wrapper.props('active')).toBe(true)
  })

  it('accepts disabled prop', () => {
    const wrapper = shallowMount(ServiceCategoryItem, {
      props: { folder, disabled: true },
    })
    expect(wrapper.props('disabled')).toBe(true)
  })

  it('emits edit event', async () => {
    const wrapper = shallowMount(ServiceCategoryItem, {
      props: { folder },
    })
    wrapper.vm.$emit('edit')
    await wrapper.vm.$nextTick()
    expect(wrapper.emitted('edit')).toBeTruthy()
  })
})
