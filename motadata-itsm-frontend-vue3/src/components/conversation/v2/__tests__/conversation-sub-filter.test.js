import { describe, it, expect, vi } from 'vitest'
import { mount } from '@vue/test-utils'

vi.mock('@/composables/useI18n', () => ({
  useI18n: () => ({
    t: (k, named) => (named ? `${k}|${Object.values(named).join('|')}` : k),
    tc: (k, n) => {
      if (k === 'count_comments') return `${n} comment${n === 1 ? '' : 's'}`
      if (k === 'comment') return n === 1 ? 'comment' : 'comments'
      return k
    },
  }),
}))

import ConversationSubFilter from '../conversation-sub-filter.vue'

// The global M stubs render the default slot only, which drops every trigger
// and popover body this toolbar is made of.
const stubs = {
  MTooltip: { template: '<span><slot name="trigger" /></span>' },
  MButton: { template: '<button v-bind="$attrs"><slot /></button>' },
  MInput: {
    name: 'MInput',
    props: ['modelValue', 'placeholder'],
    template:
      '<span class="input"><slot name="prefix" /><input :value="modelValue" ' +
      ':placeholder="placeholder" ' +
      '@input="$emit(\'update:modelValue\', $event.target.value)" ' +
      'v-on="$attrs" /><slot name="suffix" /></span>',
  },
  MIcon: { template: '<i />' },
  // The shared type filter: its own test covers rendering, so this only needs
  // the options and change wire.
  FieldFilterDropdown: {
    name: 'FieldFilterDropdown',
    props: ['options', 'modelValue'],
    emits: ['change'],
    template: `<ul><li v-for="o in options" :key="o.key" class="type-opt"
      :class="{ 'is-active': o.key === modelValue }" @click="$emit('change', o)">{{ o.text }}</li></ul>`,
  },
}

const TYPE_OPTIONS = [
  { type: 'public', name: 'Public Note', icon: 'lucide-globe' },
  { type: 'private', name: 'Private Note', filterName: 'Private' },
]

const mountFilter = (props = {}) =>
  mount(ConversationSubFilter, {
    props: { typeOptions: TYPE_OPTIONS, ...props },
    global: { stubs },
  })

const openSearch = async (wrapper) => {
  await wrapper.find('[aria-label="search"]').trigger('click')
}

describe('ConversationSubFilter', () => {
  describe('audience tabs', () => {
    it('offers all three audiences on the full-width Work tab', () => {
      const labels = mountFilter()
        .findAll('.cv2-seg-btn')
        .map((b) => b.text())
      expect(labels).toEqual(['all_activities', 'technician', 'requester'])
    })

    it('emits the picked audience', async () => {
      const wrapper = mountFilter()
      await wrapper.findAll('.cv2-seg-btn')[1].trigger('click')
      expect(wrapper.emitted('update:subTab')).toEqual([['technician']])
    })

    // A drawer thread is scoped to one conversation type, so there is nothing to
    // segment; a record without a requester keeps the tools but not the split.
    it('hides only the audience tabs when audience is off', () => {
      const wrapper = mountFilter({ audience: false })
      expect(wrapper.find('.cv2-seg').exists()).toBe(false)
      expect(wrapper.findComponent({ name: 'FieldFilterDropdown' }).exists()).toBe(true)
      expect(wrapper.find('.cv2-subfilter > div').classes()).toContain('ml-auto')
    })

    it('drops the tabs and the type filter in a drawer', () => {
      const wrapper = mountFilter({ compact: true })
      expect(wrapper.find('.cv2-seg').exists()).toBe(false)
      expect(wrapper.findComponent({ name: 'FieldFilterDropdown' }).exists()).toBe(false)
    })
  })

  describe('search', () => {
    it('stays collapsed to an icon until it is clicked', async () => {
      const wrapper = mountFilter()
      expect(wrapper.find('.cv2-search-input').exists()).toBe(false)
      await openSearch(wrapper)
      expect(wrapper.find('.cv2-search-input').exists()).toBe(true)
    })

    it('replaces the button rather than sitting beside it', async () => {
      const wrapper = mountFilter()
      await openSearch(wrapper)
      expect(wrapper.find('[aria-label="search"]').exists()).toBe(false)
    })

    it('searches on Enter', async () => {
      const wrapper = mountFilter()
      await openSearch(wrapper)
      const input = wrapper.find('.cv2-search-input input')
      await input.setValue('outage')
      await input.trigger('keyup.enter')
      expect(wrapper.emitted('search')).toEqual([['outage']])
    })

    it('clears the applied keyword when the box is closed', async () => {
      const wrapper = mountFilter()
      await openSearch(wrapper)
      const input = wrapper.find('.cv2-search-input input')
      await input.setValue('outage')
      await input.trigger('keyup.enter')
      await wrapper.find('[aria-label="close"]').trigger('click')
      expect(wrapper.emitted('search').at(-1)).toEqual([''])
      expect(wrapper.find('.cv2-search-input').exists()).toBe(false)
    })

    // Closing an untouched box must not cost the caller a list refresh.
    it('does not re-query when the box was never typed into', async () => {
      const wrapper = mountFilter()
      await openSearch(wrapper)
      await wrapper.find('[aria-label="close"]').trigger('click')
      expect(wrapper.emitted('search')).toBeFalsy()
    })

    it('closes on Escape', async () => {
      const wrapper = mountFilter()
      await openSearch(wrapper)
      await wrapper.find('.cv2-search-input input').trigger('keyup.esc')
      expect(wrapper.find('.cv2-search-input').exists()).toBe(false)
    })

    it('names what it searches in a drawer, where there is no tab to say so', async () => {
      const wide = mountFilter()
      await openSearch(wide)
      expect(wide.find('.cv2-search-input input').attributes('placeholder')).toBe('search')

      const compact = mountFilter({ compact: true })
      await openSearch(compact)
      expect(compact.find('.cv2-search-input input').attributes('placeholder')).toBe(
        'search_entity|comments...'
      )
    })

    it('lets the box take the whole drawer row', async () => {
      const wrapper = mountFilter({ compact: true })
      await openSearch(wrapper)
      expect(wrapper.find('.cv2-search-input').classes()).toContain('cv2-search-input--flex')
    })
  })

  describe('type filter', () => {
    it('lists All plus every conversation type, preferring the filter label', () => {
      const opts = mountFilter()
        .findAll('.type-opt')
        .map((b) => b.text())
      expect(opts).toEqual(['all', 'Public Note', 'Private'])
    })

    it('passes each type icon through to the shared dropdown', () => {
      const opts = mountFilter().findComponent({ name: 'FieldFilterDropdown' }).props('options')
      expect(opts[1]).toEqual({ key: 'public', text: 'Public Note', icon: 'lucide-globe' })
    })

    it('emits the picked type', async () => {
      const wrapper = mountFilter()
      await wrapper.findAll('.type-opt')[1].trigger('click')
      expect(wrapper.emitted('type-change')).toEqual([['public']])
    })

    it('clears the filter back to All with a null type', async () => {
      const wrapper = mountFilter({ activeType: 'public' })
      await wrapper.findAll('.type-opt')[0].trigger('click')
      expect(wrapper.emitted('type-change')).toEqual([[null]])
    })

    it('marks the applied type, and All when none is applied', () => {
      expect(mountFilter({ activeType: 'private' }).find('.type-opt.is-active').text()).toBe(
        'Private'
      )
      expect(mountFilter().find('.type-opt.is-active').text()).toBe('all')
    })
  })

  describe('sort and count', () => {
    it('asks the caller to flip the sort', async () => {
      const wrapper = mountFilter()
      await wrapper.findAll('.cv2-tool-btn').at(-1).trigger('click')
      expect(wrapper.emitted('toggle-sort')).toBeTruthy()
    })

    // The drawer has no tab badge above it to carry the thread size.
    it('shows the thread size only in a drawer', () => {
      expect(mountFilter({ count: 4 }).text()).not.toContain('4 comments')
      expect(mountFilter({ compact: true, count: 4 }).text()).toContain('4 comments')
    })

    it('singularises a thread of one', () => {
      expect(mountFilter({ compact: true, count: 1 }).text()).toContain('1 comment')
    })

    it('says nothing when the caller has no count to give', () => {
      expect(mountFilter({ compact: true }).text()).not.toContain('comment')
    })
  })
})
