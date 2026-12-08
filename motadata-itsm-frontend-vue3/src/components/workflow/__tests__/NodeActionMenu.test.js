import { describe, it, expect, vi, afterEach } from 'vitest'
import { shallowMount } from '@vue/test-utils'

vi.mock('vue-router', () => ({
  useRouter: () => ({ push: vi.fn() }),
  useRoute: () => ({ params: {} }),
}))
vi.mock('@/composables/useI18n', () => ({
  useI18n: () => ({ t: (k) => k, tc: (k) => k }),
}))

import NodeActionMenu from '../NodeActionMenu.vue'

// The Vue Flow / new-ui redesign replaced the old kebab edit/delete/view dropdown
// with a single direct delete icon. Editing/viewing a node now happens by clicking
// the node itself (opens the edit drawer), so this component only ever fires
// `delete`. The `edit`/`view` emits remain declared for API compatibility but are
// no longer wired to any control.
function createWrapper(propsOverrides = {}) {
  return shallowMount(NodeActionMenu, {
    props: { canDelete: true, viewMode: false, ...propsOverrides },
    global: {
      stubs: {
        MButton: {
          template: '<button class="stub-MButton" @click="$emit(\'click\')"><slot /></button>',
        },
        MIcon: { template: '<i />', props: ['name', 'type', 'size'] },
        MTooltip: { template: '<div><slot name="trigger" /><slot /></div>' },
      },
    },
  })
}

describe('NodeActionMenu', () => {
  afterEach(() => vi.restoreAllMocks())

  it('has the correct component name', () => {
    expect(NodeActionMenu.name || NodeActionMenu.__name).toMatch(/NodeActionMenu/i)
  })

  it('renders the delete button when canDelete and not in viewMode', () => {
    const wrapper = createWrapper({ canDelete: true, viewMode: false })
    expect(wrapper.find('.node-action-menu-wrapper').exists()).toBe(true)
    expect(wrapper.find('.node-delete-btn').exists()).toBe(true)
  })

  it('hides the delete button when canDelete is false', () => {
    const wrapper = createWrapper({ canDelete: false, viewMode: false })
    expect(wrapper.find('.node-action-menu-wrapper').exists()).toBe(false)
    expect(wrapper.find('.node-delete-btn').exists()).toBe(false)
  })

  it('hides the delete button in viewMode', () => {
    const wrapper = createWrapper({ canDelete: true, viewMode: true })
    expect(wrapper.find('.node-action-menu-wrapper').exists()).toBe(false)
    expect(wrapper.find('.node-delete-btn').exists()).toBe(false)
  })

  it('emits delete when the delete button is clicked', async () => {
    const wrapper = createWrapper({ canDelete: true, viewMode: false })
    await wrapper.find('.node-delete-btn').trigger('click')
    expect(wrapper.emitted('delete')).toBeTruthy()
  })

  it('declares edit/delete/view emits for API compatibility', () => {
    // defineEmits keeps these names; only `delete` is wired to a control now.
    const wrapper = createWrapper()
    const emits = wrapper.vm.$options.emits || []
    expect(emits).toContain('edit')
    expect(emits).toContain('delete')
    expect(emits).toContain('view')
  })
})
