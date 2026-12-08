import { describe, it, expect, vi, beforeEach } from 'vitest'
import { mount } from '@vue/test-utils'

const { detailStub } = vi.hoisted(() => ({
  detailStub: {
    name: 'Detail',
    props: ['resourceId', 'moduleName'],
    template: '<div class="stub-Detail" />',
  },
}))

vi.mock('vue-router', () => ({
  useRoute: () => ({ params: { id: '42' }, fullPath: '/os-deployment/42' }),
}))

vi.mock('@/constants', () => ({
  default: { OS_DEPLOYMENT: 'os_deployment' },
}))

vi.mock('../../../components/detail.vue', () => ({ default: detailStub }))

import DetailView from '../../../views/deployment/view.vue'

describe('views/deployment/view.vue', () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  it('mounts and renders Detail component', () => {
    const w = mount(DetailView)
    expect(w.findComponent({ name: 'Detail' }).exists()).toBe(true)
  })

  it('passes resource-id from route params to Detail', () => {
    const w = mount(DetailView)
    expect(w.findComponent({ name: 'Detail' }).props('resourceId')).toBe('42')
  })

  it('passes module-name OS_DEPLOYMENT constant to Detail', () => {
    const w = mount(DetailView)
    expect(w.findComponent({ name: 'Detail' }).props('moduleName')).toBe('os_deployment')
  })

  it('does not error when route params are accessed', () => {
    expect(() => mount(DetailView)).not.toThrow()
  })
})
