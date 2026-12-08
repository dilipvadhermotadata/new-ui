/**
 * Test type: Component
 * Covers: admin/views/list.vue
 *   - renders AdminHub
 */
import { describe, it, expect, vi } from 'vitest'
import { shallowMount } from '@vue/test-utils'

// ── Module mocks ─────────────────────────────────────────────────────────────

vi.mock('../../components/admin-hub.vue', () => ({
  default: {
    name: 'AdminHub',
    template: '<div class="stub-admin-hub" />',
  },
}))

// ── Component under test ─────────────────────────────────────────────────────

import ListView from '../list.vue'

// ── Tests ────────────────────────────────────────────────────────────────────

describe('admin/views/list.vue', () => {
  const mountList = () =>
    shallowMount(ListView, {
      global: {
        stubs: {
          AdminHub: {
            name: 'AdminHub',
            template: '<div class="stub-admin-hub" />',
          },
        },
      },
    })

  it('renders without error', () => {
    const wrapper = mountList()
    expect(wrapper.exists()).toBe(true)
  })

  it('renders AdminHub', () => {
    const wrapper = mountList()
    expect(wrapper.findComponent({ name: 'AdminHub' }).exists()).toBe(true)
  })
})
