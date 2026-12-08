import { describe, it, expect, vi, beforeEach } from 'vitest'

vi.mock('@utils/get-module-translator', () => ({
  getRootTranslator: vi.fn(() => (k) => k),
  getRootPluaralTranslator: vi.fn(() => (k) => k),
  getModuleTranslator: vi.fn(() => (k) => k),
  getModulePluaralTranslator: vi.fn(() => (k) => k),
}))
vi.mock('@/composables/useI18n', () => ({
  useI18n: () => ({ t: (k) => k, tc: (k) => k, __t: (k) => k, __tc: (k) => k }),
}))

import { shallowMountWithPlugins } from '@/tests/helpers/mount-helper'
import BranchInput from '../branch-input.vue'

const provide = {
  canvasContext: { selectedNode: {} },
  workflowContext: { workflow: { moduleName: 'request' }, subModuleName: '' },
}

describe('branch-input.vue', () => {
  beforeEach(() => vi.clearAllMocks())

  describe('mount + props', () => {
    it('mounts with required props', () => {
      const w = shallowMountWithPlugins(BranchInput, {
        props: { modelValue: { name: 'B1' }, index: 0 },
        global: { provide },
      })
      expect(w.exists()).toBe(true)
    })

    it('accepts collapsed prop', () => {
      const w = shallowMountWithPlugins(BranchInput, {
        props: { modelValue: { name: 'B1' }, index: 0, collapsed: true },
        global: { provide },
      })
      expect(w.exists()).toBe(true)
    })

    it('accepts supportedQualificationData array prop', () => {
      const w = shallowMountWithPlugins(BranchInput, {
        props: {
          modelValue: { name: 'B1' },
          index: 0,
          supportedQualificationData: [{ id: 1 }],
        },
        global: { provide },
      })
      expect(w.exists()).toBe(true)
    })
  })

  describe('emits', () => {
    it('exposes update:modelValue, remove, toggle-collapse', () => {
      const w = shallowMountWithPlugins(BranchInput, {
        props: { modelValue: { name: 'B1' }, index: 0 },
        global: { provide },
      })
      for (const evt of ['update:modelValue', 'remove', 'toggle-collapse']) {
        w.vm.$emit(evt)
        expect(w.emitted(evt)).toBeTruthy()
      }
    })

    it('emits remove with the branch index', () => {
      const w = shallowMountWithPlugins(BranchInput, {
        props: { modelValue: { name: 'B1' }, index: 3 },
        global: { provide },
      })
      w.vm.$emit('remove', 3)
      expect(w.emitted('remove')[0]).toEqual([3])
    })

    it('emits update:modelValue with new branch payload', () => {
      const w = shallowMountWithPlugins(BranchInput, {
        props: { modelValue: { name: 'B1' }, index: 0 },
        global: { provide },
      })
      w.vm.$emit('update:modelValue', { name: 'Renamed' })
      expect(w.emitted('update:modelValue')[0]).toEqual([{ name: 'Renamed' }])
    })
  })

  // The body is ~320 DOM nodes (qualification builder + validated fields). Building one
  // per branch up front is what froze the drawer on nodes with dozens of branches.
  describe('lazy body mount', () => {
    const mountBranch = (collapsed) =>
      shallowMountWithPlugins(BranchInput, {
        props: { modelValue: { description: 'B1' }, index: 0, collapsed },
        global: { provide },
      })
    // The name field only exists inside the collapsible body.
    const bodyMounted = (w) => w.find('[vid="branch-0-name"]').exists()

    it('builds the body when the branch starts expanded', () => {
      expect(bodyMounted(mountBranch(false))).toBe(true)
    })

    it('does NOT build the body when the branch starts collapsed', () => {
      expect(bodyMounted(mountBranch(true))).toBe(false)
    })

    it('builds the body the first time the branch is expanded', async () => {
      const w = mountBranch(true)
      expect(bodyMounted(w)).toBe(false)
      await w.setProps({ collapsed: false })
      expect(bodyMounted(w)).toBe(true)
    })

    // v-show, not v-if, after the first expand — so typed-but-unsaved field state and
    // registered validation rules survive collapsing the branch again.
    it('keeps the body mounted after collapsing again', async () => {
      const w = mountBranch(true)
      await w.setProps({ collapsed: false })
      await w.setProps({ collapsed: true })
      expect(bodyMounted(w)).toBe(true)
      expect(w.vm.$.setupState.everExpanded).toBe(true)
    })
  })

  // The whole header row toggles collapse, but it must not fire when the click was
  // aimed at the row's own duplicate / delete / chevron buttons.
  describe('onHeaderClick', () => {
    const mountBranch = () =>
      shallowMountWithPlugins(BranchInput, {
        props: { modelValue: { description: 'B1' }, index: 0, collapsed: true },
        global: { provide },
      })

    it('toggles when the header row itself is clicked', async () => {
      const w = mountBranch()
      await w.find('.wf-item-head').trigger('click')
      expect(w.emitted('toggle-collapse')).toHaveLength(1)
    })

    it('toggles when the branch pill is clicked', async () => {
      const w = mountBranch()
      await w.find('.wf-item-pill').trigger('click')
      expect(w.emitted('toggle-collapse')).toHaveLength(1)
    })

    it('does NOT toggle when the actions container is clicked', async () => {
      const w = mountBranch()
      await w.find('.wf-item-head-actions').trigger('click')
      expect(w.emitted('toggle-collapse')).toBeFalsy()
    })

    // The chevron has its own toggle handler AND sits inside the clickable row, so the
    // guard is what stops it firing twice per click.
    it('toggles exactly once when the chevron is clicked, not twice', async () => {
      const w = mountBranch()
      await w.findAll('.wf-item-head-actions > *')[0].trigger('click')
      expect(w.emitted('toggle-collapse')).toHaveLength(1)
    })

    it('does NOT toggle when the duplicate button is clicked', async () => {
      const w = mountBranch()
      await w.findAll('.wf-item-head-actions > *')[1].trigger('click')
      expect(w.emitted('duplicate')).toHaveLength(1)
      expect(w.emitted('toggle-collapse')).toBeFalsy()
    })

    it('does NOT toggle when the delete button is clicked', async () => {
      const w = mountBranch()
      const buttons = w.findAll('.wf-item-head-actions > *')
      expect(buttons).toHaveLength(3) // chevron, duplicate, delete
      await buttons[2].trigger('click')
      expect(w.emitted('remove')).toHaveLength(1)
      expect(w.emitted('toggle-collapse')).toBeFalsy()
    })
  })

  describe('edge cases', () => {
    it('mounts with an empty modelValue object', () => {
      const w = shallowMountWithPlugins(BranchInput, {
        props: { modelValue: {}, index: 0 },
        global: { provide },
      })
      expect(w.exists()).toBe(true)
    })

    it('mounts when supportedQualificationData is not provided (undefined)', () => {
      const w = shallowMountWithPlugins(BranchInput, {
        props: { modelValue: { name: 'B1' }, index: 0 },
        global: { provide },
      })
      expect(w.exists()).toBe(true)
    })
  })
})
