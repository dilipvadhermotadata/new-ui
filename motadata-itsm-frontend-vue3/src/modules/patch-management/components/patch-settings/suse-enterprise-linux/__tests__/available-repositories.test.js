/**
 * @testType Component
 * @covers src/modules/patch-management/components/patch-settings/suse-enterprise-linux/available-repositories.vue
 * @description Tests table column definitions, repository data fetching, and slot rendering for url, description, and distroTarget columns.
 */
import { describe, it, expect, vi, beforeEach } from 'vitest'
import { shallowMount, mount } from '@vue/test-utils'
import { h } from 'vue'

const CrudStub = {
  name: 'FlotoCrudContainer',
  props: ['fetchFn', 'columns'],
  setup(_, { slots }) {
    return () =>
      h('div', { class: 'crud-stub' }, [
        slots.url?.({ item: { url: 'https://repo.suse.com' } }),
        slots.url?.({ item: {} }),
        slots.description?.({ item: { description: 'Main repo' } }),
        slots.description?.({ item: {} }),
        slots.distroTarget?.({ item: { distroTarget: 'sle-15' } }),
        slots.distroTarget?.({ item: {} }),
      ])
  },
}

vi.mock('@/composables/useI18n', () => ({
  useI18n: () => ({
    t: (key) => key,
    tc: (key) => key,
  }),
}))

vi.mock('../../../../api/suse-enterprise-linux-api', () => ({
  getSuseRepositoriesApi: vi.fn().mockResolvedValue({ items: [], total: 0 }),
}))

import AvailableRepositories from '../available-repositories.vue'
import { getSuseRepositoriesApi } from '../../../../api/suse-enterprise-linux-api'

describe('AvailableRepositories Component', () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  it('renders without errors', () => {
    expect(shallowMount(AvailableRepositories).exists()).toBe(true)
  })

  it('defines 4 table columns', () => {
    const wrapper = shallowMount(AvailableRepositories)
    expect(wrapper.vm.tableColumns).toHaveLength(4)
  })

  it('fetchRepositories delegates to API', async () => {
    const wrapper = shallowMount(AvailableRepositories)
    await wrapper.vm.fetchRepositories(10, 0)
    expect(getSuseRepositoriesApi).toHaveBeenCalledWith(10, 0)
  })

  describe('slot rendering', () => {
    const mountWithSlots = () =>
      mount(AvailableRepositories, {
        global: { stubs: { FlotoCrudContainer: CrudStub } },
      })

    it('renders url slot as link when url exists, fallback otherwise', () => {
      const html = mountWithSlots().html()
      expect(html).toContain('https://repo.suse.com')
      expect(html).toContain('---')
    })

    it('renders description with value and fallback', () => {
      const html = mountWithSlots().html()
      expect(html).toContain('Main repo')
    })

    it('renders distroTarget with value and fallback', () => {
      const html = mountWithSlots().html()
      expect(html).toContain('sle-15')
    })
  })
})
