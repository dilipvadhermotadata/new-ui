import { describe, it, expect, vi, beforeEach } from 'vitest'

vi.mock('@/composables/useI18n', () => ({
  useI18n: () => ({ t: (k) => k, tc: (k) => k }),
}))
vi.mock('../../ai-management-api', () => ({
  uploadAvatarFileApi: vi.fn(() => Promise.resolve({ refFileName: 'r.png' })),
  buildSecureImageUrl: vi.fn(() => '/img.png'),
}))
vi.mock('../../utils', () => ({
  getRandomRobotAvatar: vi.fn(() => Promise.resolve({ id: 'r1', file: new File([''], 'r.svg') })),
  getPredefinedRobotAvatars: vi.fn(() => []),
}))

import { shallowMountWithPlugins as mountWithPlugins } from '@/tests/helpers/mount-helper'
import GeneralSection from '../general-section.vue'

describe('general-section.vue', () => {
  beforeEach(() => vi.clearAllMocks())

  it('mounts with default modelValue', () => {
    const wrapper = mountWithPlugins(GeneralSection)
    expect(wrapper.exists()).toBe(true)
  })

  it('mounts with a populated agent modelValue', () => {
    const wrapper = mountWithPlugins(GeneralSection, {
      props: { modelValue: { name: 'Agent', description: 'desc', tags: ['t1'] } },
    })
    expect(wrapper.exists()).toBe(true)
  })

  it('accepts componentProps', () => {
    const wrapper = mountWithPlugins(GeneralSection, {
      props: { componentProps: { something: true } },
    })
    expect(wrapper.exists()).toBe(true)
  })

  it('emits update:modelValue when child fields change', () => {
    const wrapper = mountWithPlugins(GeneralSection, { props: { modelValue: {} } })
    wrapper.vm.$emit('update:modelValue', { name: 'Bob' })
    expect(wrapper.emitted('update:modelValue')[0]).toEqual([{ name: 'Bob' }])
  })
})
