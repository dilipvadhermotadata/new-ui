import { describe, it, expect, vi, beforeEach } from 'vitest'
import { shallowMount, mount } from '@vue/test-utils'
import { h } from 'vue'
import { createPinia, setActivePinia } from 'pinia'

vi.mock('@/composables/useI18n', () => ({
  useI18n: vi.fn(() => ({ t: (k) => k, tc: (k) => k })),
}))
vi.mock('vue-router', () => ({
  useRouter: () => ({
    push: vi.fn(),
    replace: vi.fn(),
    back: vi.fn(),
    currentRoute: { value: { params: {}, query: {}, meta: {} } },
  }),
  useRoute: () => ({ params: {}, query: {}, meta: {}, name: '' }),
}))

import CountBoxNode from '@/modules/asset-management/components/discovery-component/discovery-service/count-box-node.vue'

describe('CountBoxNode', () => {
  let wrapper

  beforeEach(() => {
    vi.clearAllMocks()
    setActivePinia(createPinia())
    wrapper = shallowMount(CountBoxNode, {
      props: {
        title: 'Windows',
        countTotal: 100,
        countSuccess: 80,
        countFailed: 20,
        activeNode: { type: 'count', status: undefined },
        boxNode: { type: 'windows' },
      },
      global: { plugins: [createPinia()] },
    })
  })

  it('renders without errors', () => {
    expect(wrapper.exists()).toBe(true)
  })

  it('emits select-node when handleClick called', () => {
    wrapper.vm.handleClick('windows', true)
    expect(wrapper.emitted('select-node')).toBeTruthy()
    expect(wrapper.emitted('select-node')[0][0]).toEqual({ type: 'windows', status: true })
  })

  it('emits select-node with false status for failures', () => {
    wrapper.vm.handleClick('windows', false)
    expect(wrapper.emitted('select-node')[0][0]).toEqual({ type: 'windows', status: false })
  })

  it('countTotal prop defaults to 0', () => {
    const w = shallowMount(CountBoxNode, {
      props: { title: 'T', activeNode: {}, boxNode: { type: 'x' } },
      global: { plugins: [createPinia()] },
    })
    expect(w.props('countTotal')).toBe(0)
  })

  it('accepts title prop', () => {
    expect(wrapper.props('title')).toBe('Windows')
  })
})

describe('CountBoxNode template', () => {
  const mountIt = (props = {}) =>
    mount(CountBoxNode, {
      props: {
        title: 'Windows',
        countTotal: 10,
        countSuccess: 7,
        countFailed: 3,
        boxNode: { type: 'windows' },
        ...props,
      },
      global: {
        plugins: [createPinia()],
        stubs: {
          MCard: {
            render() {
              return h('div', [this.$slots.header?.(), this.$slots.default?.()])
            },
          },
          MTooltip: {
            render() {
              return h('div', [this.$slots.trigger?.(), this.$slots.default?.()])
            },
          },
          MCol: {
            name: 'MCol',
            emits: ['click'],
            render() {
              return h(
                'div',
                { class: 'col', onClick: () => this.$emit('click') },
                this.$slots.default?.()
              )
            },
          },
        },
      },
    })

  it('renders title and the three counts', () => {
    const w = mountIt()
    expect(w.text()).toContain('Windows')
    expect(w.text()).toContain('10')
    expect(w.text()).toContain('7')
    expect(w.text()).toContain('3')
  })

  it('hides total box when countTotal is zero', () => {
    const w = mountIt({ countTotal: 0 })
    expect(w.findAll('.col')).toHaveLength(2)
    expect(w.text()).not.toContain('total_count')
  })

  it('clicking total, success and failed emits select-node with the right status', async () => {
    const w = mountIt()
    const cols = w.findAll('.col')
    await cols[0].trigger('click')
    await cols[1].trigger('click')
    await cols[2].trigger('click')
    expect(w.emitted('select-node')).toEqual([
      [{ type: 'windows', status: undefined }],
      [{ type: 'windows', status: true }],
      [{ type: 'windows', status: false }],
    ])
  })

  it.each([
    [undefined, 0],
    [true, 1],
    [false, 2],
  ])('marks the box matching active status %s as active', (status, idx) => {
    const w = mountIt({ activeNode: { type: 'windows', status } })
    const cols = w.findAllComponents({ name: 'MCol' })
    cols.forEach((c, i) => expect(c.classes().includes('active')).toBe(i === idx))
  })

  it('no box is active when active node is for another type', () => {
    const w = mountIt({ activeNode: { type: 'linux', status: true } })
    expect(w.findAll('.active')).toHaveLength(0)
  })
})
