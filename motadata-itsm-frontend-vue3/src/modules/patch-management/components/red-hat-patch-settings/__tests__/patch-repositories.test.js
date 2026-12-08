/**
 * @testType Component
 * @covers src/modules/patch-management/components/red-hat-patch-settings/patch-repositories.vue
 * @description Tests table column definitions, repository data fetching via API, and column rendering for the Red Hat PatchRepositories component.
 */
import { describe, it, expect, vi, beforeEach } from 'vitest'
import { shallowMount } from '@vue/test-utils'

vi.mock('@/composables/useI18n', () => ({
  useI18n: () => ({
    t: (key) => key,
    tc: (key) => key,
  }),
}))
vi.mock('@/filters/datetime.js', () => ({
  default: vi.fn((v) => `formatted-${v}`),
}))

vi.mock('../../../api/red-hat-patch-settings-api', () => ({
  getRedhatReposApi: vi.fn().mockResolvedValue({ items: [], total: 0 }),
}))

import PatchRepositories from '../patch-repositories.vue'
import { getRedhatReposApi } from '../../../api/red-hat-patch-settings-api'

describe('PatchRepositories Component', () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  it('renders without errors', () => {
    expect(shallowMount(PatchRepositories).exists()).toBe(true)
  })

  it('defines 5 table columns', () => {
    const wrapper = shallowMount(PatchRepositories)
    expect(wrapper.vm.tableColumns).toHaveLength(5)
  })

  it('getAgentNomination delegates to getRedhatReposApi', async () => {
    const wrapper = shallowMount(PatchRepositories)
    await wrapper.vm.getAgentNomination(10, 0)
    expect(getRedhatReposApi).toHaveBeenCalledWith(10, 0)
  })
})
