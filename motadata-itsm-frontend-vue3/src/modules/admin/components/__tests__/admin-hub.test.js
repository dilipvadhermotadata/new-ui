/**
 * Test type: Component
 * Covers: admin/components/admin-hub.vue
 *   - accordion: first section open by default (untouched state)
 *   - toggling another section closes the previously open one (one at a time)
 *   - toggling the open section collapses everything
 * (Behaviour added on branch improvement/TFS-42750: single-open accordion.)
 */
import { describe, it, expect, vi } from 'vitest'
import { shallowMount } from '@vue/test-utils'

vi.mock('@/composables/useI18n', () => ({ useI18n: () => ({ t: (k) => k }) }))
// Real refs so the template's v-for unwraps them (a plain { value } object does not).
vi.mock('../../use-admin-modules', async () => {
  const { ref } = await import('vue')
  return {
    useAdminModules: () => ({
      categories: ref([{ key: 'a' }, { key: 'b' }, { key: 'c' }]),
      allItems: ref([]),
    }),
  }
})
vi.mock('../../use-frequently-used-modules', async () => {
  const { ref } = await import('vue')
  return {
    useFrequentlyUsedModules: () => ({ frequentlyUsed: ref([]), fetchFrequentlyUsed: vi.fn() }),
  }
})

import AdminHub from '../admin-hub.vue'

const AdminCategorySection = {
  name: 'AdminCategorySection',
  props: ['category', 'open'],
  emits: ['toggle'],
  template: '<div />',
}

const mountHub = () =>
  shallowMount(AdminHub, {
    global: {
      stubs: {
        AdminCategorySection,
        FlotoScrollView: { template: '<div><slot /></div>' },
        AdminPageHeader: { template: '<div />' },
        FlotoNoData: { template: '<div />' },
        MRow: { template: '<div><slot /></div>' },
        MCol: { template: '<div><slot /></div>' },
        AdminModuleCard: { template: '<div />' },
      },
    },
  })

const openStates = (wrapper) =>
  wrapper.findAllComponents(AdminCategorySection).map((c) => c.props('open'))

describe('admin/components/admin-hub.vue', () => {
  it('opens only the first section by default', () => {
    expect(openStates(mountHub())).toEqual([true, false, false])
  })

  it('opens the clicked section and closes the previously open one', async () => {
    const wrapper = mountHub()
    await wrapper.findAllComponents(AdminCategorySection)[1].vm.$emit('toggle')
    expect(openStates(wrapper)).toEqual([false, true, false])
  })

  it('collapses everything when the open section is toggled', async () => {
    const wrapper = mountHub()
    await wrapper.findAllComponents(AdminCategorySection)[0].vm.$emit('toggle')
    expect(openStates(wrapper)).toEqual([false, false, false])
  })
})
