/**
 * Test type: Component — document-signers-list.vue
 * Covers signer add/remove/normalize, alias bookkeeping, and update emits.
 */
import { describe, it, expect, vi, beforeEach } from 'vitest'
import { mount } from '@vue/test-utils'
import { createPinia, setActivePinia } from 'pinia'
import { nextTick } from 'vue'

vi.mock('@/modules/approval/approval-api.js', () => ({
  getSupportDataApi: vi.fn().mockResolvedValue({
    actions: [
      {
        fieldDetailsMap: {
          fromUsers: [{ referencedField: 'reqMgr', displayName: 'Requester Manager' }],
        },
      },
    ],
  }),
}))

vi.mock('@/components/sortable/sortable-list.vue', () => ({
  default: {
    name: 'SortableList',
    props: ['modelValue'],
    template:
      '<div class="stub-SortableList"><template v-for="item in modelValue" :key="item.id"><slot name="item" :item="item" /></template></div>',
  },
}))

vi.mock('@/components/inline-edit/inline-edit.vue', () => ({
  default: {
    name: 'InlineEdit',
    props: ['modelValue', 'disabled', 'canDelete'],
    template: '<div class="stub-InlineEdit"><slot name="item-renderer" /></div>',
  },
}))

vi.mock('@/modules/digital-signature/components/set-signer-modal.vue', () => ({
  default: {
    name: 'SetSignerModal',
    props: ['open', 'module', 'signer', 'signerOptions'],
    template: '<div class="stub-SetSignerModal" />',
  },
}))

vi.mock('@/state/technician/technicianStore', () => {
  const technicianFn = vi.fn(() => null)
  return {
    useTechnicianStore: () => ({ technician: technicianFn }),
  }
})

import { getSupportDataApi } from '@/modules/approval/approval-api.js'
import List from '../document-signers-list.vue'

const sig = (id, overrides = {}) => ({
  id,
  type: 'ExternalUserSignerConfig',
  signingOrder: 1,
  anchorString: `signature_${id}`,
  order: 1,
  name: '',
  email: '',
  role: `Signer ${id}`,
  signerAlias: `Signer ${id}`,
  ...overrides,
})

function build(props = {}) {
  setActivePinia(createPinia())
  return mount(List, {
    props: {
      module: 'request',
      signers: [sig('1')],
      sequentialSend: true,
      activeSignerId: '1',
      openSignerPanelKey: '1',
      ...props,
    },
  })
}

describe('document-signers-list', () => {
  beforeEach(() => vi.clearAllMocks())

  it('mounts with provided signers', () => {
    const wrapper = build()
    expect(wrapper.exists()).toBe(true)
    expect(wrapper.findAllComponents({ name: 'InlineEdit' })).toHaveLength(1)
  })

  it('toggleExpand emits update:openSignerPanelKey + activeSignerId', async () => {
    const wrapper = build({
      signers: [sig('1'), sig('2')],
      openSignerPanelKey: null,
    })
    wrapper.vm.toggleExpand('2')
    await nextTick()
    expect(wrapper.emitted('update:openSignerPanelKey')[0][0]).toBe('2')
    expect(wrapper.emitted('update:activeSignerId')[0][0]).toBe('2')
  })

  it('toggleExpand collapses (emits null) when same id is clicked again', async () => {
    const wrapper = build({
      signers: [sig('1')],
      openSignerPanelKey: '1',
    })
    wrapper.vm.toggleExpand('1')
    await nextTick()
    expect(wrapper.emitted('update:openSignerPanelKey')[0][0]).toBeNull()
  })

  it('focusSigner emits both panel key and active id', () => {
    const wrapper = build()
    wrapper.vm.focusSigner('xyz')
    expect(wrapper.emitted('update:openSignerPanelKey')[0][0]).toBe('xyz')
    expect(wrapper.emitted('update:activeSignerId')[0][0]).toBe('xyz')
  })

  it('updateSignerField emits update:signers with the patched signer', () => {
    const wrapper = build({ signers: [sig('1'), sig('2')] })
    wrapper.vm.updateSignerField('2', 'name', 'Alice')
    const list = wrapper.emitted('update:signers').slice(-1)[0][0]
    const updated = list.find((s) => s.id === '2')
    expect(updated.name).toBe('Alice')
  })

  it('removeSigner does nothing if only one signer remains', () => {
    const wrapper = build({ signers: [sig('1')] })
    wrapper.vm.removeSigner(sig('1'))
    expect(wrapper.vm.signerToDelete).toBeNull()
    expect(wrapper.vm.showDeleteConfirm).toBe(false)
  })

  it('removeSigner queues confirmation; confirmRemoveSigner emits an updated list', async () => {
    const wrapper = build({ signers: [sig('1'), sig('2')] })
    wrapper.vm.removeSigner(sig('2'))
    expect(wrapper.vm.showDeleteConfirm).toBe(true)
    expect(wrapper.vm.signerToDelete.id).toBe('2')
    wrapper.vm.confirmRemoveSigner()
    await nextTick()
    const last = wrapper.emitted('update:signers').slice(-1)[0][0]
    expect(last).toHaveLength(1)
    expect(last[0].id).toBe('1')
    expect(last[0].order).toBe(1)
    expect(last[0].anchorString).toBe('signature_1')
  })

  it('confirmRemoveSigner emits a fallback active id when the active signer is deleted', async () => {
    const wrapper = build({
      signers: [sig('1'), sig('2')],
      activeSignerId: '2',
    })
    wrapper.vm.removeSigner(sig('2'))
    wrapper.vm.confirmRemoveSigner()
    await nextTick()
    expect(wrapper.emitted('update:activeSignerId').slice(-1)[0][0]).toBe('1')
  })

  it('resetSigner replaces a signer with default ExternalUserSignerConfig', () => {
    const filled = sig('1', {
      type: 'SystemUserSignerConfig',
      userId: 99,
      name: 'Old',
      email: 'old@x',
    })
    const wrapper = build({ signers: [filled] })
    wrapper.vm.resetSigner(filled)
    const list = wrapper.emitted('update:signers').slice(-1)[0][0]
    expect(list[0].type).toBe('ExternalUserSignerConfig')
    expect(list[0].name).toBe('')
    expect(list[0].email).toBe('')
  })

  it('hasSignerDataApplied returns true for a SystemUserSignerConfig with userId', () => {
    const wrapper = build()
    expect(wrapper.vm.hasSignerDataApplied({ type: 'SystemUserSignerConfig', userId: 7 })).toBe(
      true
    )
    expect(wrapper.vm.hasSignerDataApplied({ type: 'SystemUserSignerConfig' })).toBe(false)
  })

  it('hasSignerDataApplied returns true for ExternalUserSignerConfig with name or email', () => {
    const wrapper = build()
    expect(wrapper.vm.hasSignerDataApplied({ name: 'A' })).toBe(true)
    expect(wrapper.vm.hasSignerDataApplied({})).toBe(false)
  })

  it('getSignerHeaderDisplay falls back to role when alias and name are missing', () => {
    const wrapper = build()
    expect(
      wrapper.vm.getSignerHeaderDisplay({
        signerAlias: '',
        name: '',
        role: 'Manager',
      })
    ).toBe('Manager')
  })

  it('openSetSignerModal stores the target signer and opens the modal', () => {
    const wrapper = build({ signers: [sig('1')] })
    wrapper.vm.openSetSignerModal(sig('1'))
    expect(wrapper.vm.setSignerModalOpen).toBe(true)
    expect(wrapper.vm.signerForSetSignerModal.id).toBe('1')
  })

  it('onSetSignerAdd merges a SystemUserSignerConfig payload onto the target signer', () => {
    const wrapper = build({ signers: [sig('1')] })
    wrapper.vm.openSetSignerModal(sig('1'))
    wrapper.vm.onSetSignerAdd({
      type: 'SystemUserSignerConfig',
      userId: 42,
      displayLabel: 'Alice',
      displayEmail: 'a@x',
    })
    const list = wrapper.emitted('update:signers').slice(-1)[0][0]
    const updated = list.find((s) => s.id === '1')
    expect(updated.type).toBe('SystemUserSignerConfig')
    expect(updated.userId).toBe(42)
    expect(updated.name).toBe('Alice')
    expect(updated.email).toBe('a@x')
  })

  // Regression: selecting a system-user signer with no email used to make the
  // resolver watcher emit a value-identical (no-op) update:signers forever,
  // crashing with "Maximum recursive updates exceeded in <FlotoFixedView>".
  it('does not emit a no-op update:signers for a resolvable SystemUserSignerConfig with empty email', async () => {
    const wrapper = build({
      signers: [sig('1')],
      signerOptions: [{ value: 42, label: 'Alice' }], // resolves name, has NO email
    })
    // Simulate the parent applying the "Set Signer → Add" result: the deep
    // resolver watcher only fires on a signers *change* (it is not immediate).
    await wrapper.setProps({
      signers: [
        sig('1', {
          type: 'SystemUserSignerConfig',
          userId: 42,
          name: 'Alice',
          email: '',
          signerAlias: 'Alice',
        }),
      ],
    })
    await nextTick()
    await nextTick()
    const emits = wrapper.emitted('update:signers') || []
    // A no-op emit (same name, still-empty email) is what triggered the loop.
    const noOpEmit = emits.some((call) => {
      const s = call[0][0]
      return s.name === 'Alice' && (s.email === '' || s.email == null)
    })
    expect(noOpEmit).toBe(false)
  })

  // Regression: `email: s.email ?? resolved.email` kept the empty string, so a
  // resolvable email was never applied. Must use `||` so '' is treated as missing.
  it('resolves the missing email for a SystemUserSignerConfig from signerOptions', async () => {
    const wrapper = build({
      signers: [sig('1')],
      signerOptions: [{ value: 42, label: 'Alice', email: 'alice@x.com' }],
    })
    await wrapper.setProps({
      signers: [
        sig('1', {
          type: 'SystemUserSignerConfig',
          userId: 42,
          name: 'Alice',
          email: '',
          signerAlias: 'Alice',
        }),
      ],
    })
    await nextTick()
    await nextTick()
    const emits = wrapper.emitted('update:signers') || []
    const filled = emits.map((c) => c[0][0]).find((s) => s.email === 'alice@x.com')
    expect(filled).toBeTruthy()
    expect(filled.name).toBe('Alice')
  })

  // Email-format validation must apply ONLY to manually-typed (external)
  // signers. System/custom-field/referenced signers render templated
  // placeholder emails (e.g. "Requester's Email") that aren't valid addresses.
  it('getSignerEmailRules requires a valid email for external (manually-typed) signers', () => {
    const wrapper = build()
    expect(wrapper.vm.getSignerEmailRules({ type: 'ExternalUserSignerConfig' })).toEqual({
      required: true,
      email: true,
    })
    // default (no type) is treated as external
    expect(wrapper.vm.getSignerEmailRules({})).toEqual({ required: true, email: true })
  })

  it('getSignerEmailRules does NOT add email-format validation for non-external signers', () => {
    const wrapper = build()
    expect(wrapper.vm.getSignerEmailRules({ type: 'SystemUserSignerConfig', userId: 7 })).toEqual({
      required: true,
    })
    expect(
      wrapper.vm.getSignerEmailRules({ type: 'ReferencedUserSignerConfig', referenceUser: 'x' })
    ).toEqual({ required: true })
    expect(wrapper.vm.getSignerEmailRules({ type: 'CustomFieldSignerConfig', value: 'y' })).toEqual(
      {
        required: true,
      }
    )
  })

  it('onSetSignerAdd merges a ReferencedUserSignerConfig payload', () => {
    const wrapper = build({ signers: [sig('1')] })
    wrapper.vm.openSetSignerModal(sig('1'))
    wrapper.vm.onSetSignerAdd({
      type: 'ReferencedUserSignerConfig',
      referenceUser: 'requester_manager',
      displayLabel: 'Manager Head',
    })
    const list = wrapper.emitted('update:signers').slice(-1)[0][0]
    const updated = list[0]
    expect(updated.type).toBe('ReferencedUserSignerConfig')
    expect(updated.referenceUser).toBe('requester_manager')
    expect(updated.sourceLabel).toBe('Manager Head')
    expect(updated.name).toBe('')
  })

  it('fetchFromUsers passes resourceId to getSupportDataApi for service_catalog module', async () => {
    build({ module: 'service_catalog', resourceId: 55 })
    await nextTick()
    await Promise.resolve()
    expect(getSupportDataApi).toHaveBeenCalledWith('service_catalog', 55)
  })

  it('fetchFromUsers passes resourceId for the hyphenated service-catalog module', async () => {
    build({ module: 'service-catalog', resourceId: 55 })
    await nextTick()
    await Promise.resolve()
    expect(getSupportDataApi).toHaveBeenCalledWith('service-catalog', 55)
  })

  it('fetchFromUsers omits the id for non-service-catalog modules', async () => {
    build({ module: 'request', resourceId: 55 })
    await nextTick()
    await Promise.resolve()
    expect(getSupportDataApi).toHaveBeenCalledWith('request', undefined)
  })

  it('changing resourceId refetches from users for service_catalog module', async () => {
    const wrapper = build({ module: 'service_catalog', resourceId: 55 })
    await nextTick()
    await Promise.resolve()
    expect(getSupportDataApi).toHaveBeenCalledTimes(1)
    await wrapper.setProps({ resourceId: 99 })
    await nextTick()
    await Promise.resolve()
    expect(getSupportDataApi).toHaveBeenCalledTimes(2)
    expect(getSupportDataApi).toHaveBeenLastCalledWith('service_catalog', 99)
  })
})

/**
 * The signer card internals: header actions, the expanded form, the set-signer
 * modal and the delete confirmation. The global Floto/M stubs render none of
 * these, so the hover actions and both form fields were unreachable.
 */
describe('document-signers-list signer card', () => {
  const inlineEditOpened = []
  const stubs = {
    FlotoForm: { name: 'FlotoForm', template: '<form><slot /><slot name="submit" /></form>' },
    FlotoFormItem: {
      name: 'FlotoFormItem',
      props: {
        modelValue: { type: null, default: undefined },
        label: { type: String, default: '' },
        vid: { type: String, default: '' },
        rules: { type: null, default: undefined },
        disabled: { type: Boolean, default: false },
      },
      emits: ['update:modelValue'],
      template: '<div class="fi" v-bind="$attrs"><slot name="label" /><slot /></div>',
    },
    FlotoConfirmModal: {
      name: 'FlotoConfirmModal',
      props: { open: { type: Boolean, default: false } },
      emits: ['cancel', 'confirm'],
      template:
        '<div class="cm"><div class="ci"><slot name="icon" /></div><div class="cmsg"><slot name="message" /></div></div>',
    },
    MButton: { name: 'MButton', template: '<button v-bind="$attrs"><slot /></button>' },
    InlineEdit: {
      name: 'InlineEdit',
      props: ['modelValue', 'disabled', 'canDelete'],
      emits: ['update:modelValue', 'current-editing'],
      template: '<div class="stub-InlineEdit"><slot name="item-renderer" /></div>',
      methods: {
        edit() {
          inlineEditOpened.push(this.modelValue)
        },
      },
    },
    MIcon: { name: 'MIcon', props: ['name'], template: '<i v-bind="$attrs" />' },
  }

  const mountCard = (props = {}) => {
    setActivePinia(createPinia())
    return mount(List, {
      props: {
        module: 'request',
        signers: [sig('1')],
        sequentialSend: true,
        activeSignerId: '1',
        openSignerPanelKey: '1',
        ...props,
      },
      global: { stubs },
    })
  }

  const hover = async (wrapper) => {
    await wrapper.find('.signer-card__header').trigger('mouseenter')
    return wrapper
  }

  const itemByVid = (w, vid) =>
    w.findAllComponents({ name: 'FlotoFormItem' }).find((c) => c.props('vid') === vid)

  beforeEach(() => vi.clearAllMocks())

  describe('header', () => {
    it('shows the drag handle only when sending sequentially and not previewing', () => {
      const named = (w, n) =>
        w.findAllComponents({ name: 'MIcon' }).some((i) => i.props('name') === n)
      expect(named(mountCard({ sequentialSend: true }), 'drag')).toBe(true)
      expect(named(mountCard({ sequentialSend: false }), 'drag')).toBe(false)
      expect(named(mountCard({ isPreview: true }), 'drag')).toBe(false)
    })

    it('reveals the row actions on hover and hides them again on leave', async () => {
      const wrapper = mountCard()
      const actions = () => wrapper.find('.signer-card__header').findAll('div').at(-1)

      await wrapper.find('.signer-card__header').trigger('mouseenter')
      expect(wrapper.vm.$.setupState.hoveredSignerId).toBe('1')

      await wrapper.find('.signer-card__header').trigger('mouseleave')
      expect(wrapper.vm.$.setupState.hoveredSignerId).toBeNull()
      // the cluster stays mounted; only its opacity changes
      expect(actions().classes()).toContain('opacity-0')
    })

    it('hides the action cluster entirely in preview', () => {
      const wrapper = mountCard({ isPreview: true })
      expect(wrapper.find('button[aria-label="delete"]').exists()).toBe(false)
    })

    it('opens the inline editor from the pencil for an editable signer', async () => {
      inlineEditOpened.length = 0
      const wrapper = await hover(mountCard())

      await wrapper.find('button[aria-label="edit"]').trigger('click')

      // the pencil delegates to the InlineEdit ref rather than setting state itself
      expect(inlineEditOpened).toHaveLength(1)
    })

    it('tracks the editing signer from the inline editor, and clears it again', async () => {
      const wrapper = mountCard()
      const inline = wrapper.findComponent({ name: 'InlineEdit' })

      await inline.vm.$emit('current-editing', true)
      expect(wrapper.vm.$.setupState.editingSignerId).toBe('1')

      await inline.vm.$emit('current-editing', false)
      expect(wrapper.vm.$.setupState.editingSignerId).toBeNull()
    })

    it('renames the signer from the inline editor', async () => {
      const wrapper = mountCard()

      await wrapper.findComponent({ name: 'InlineEdit' }).vm.$emit('update:modelValue', 'Renamed')

      const emitted = wrapper.emitted('update:signers')
      expect(emitted[emitted.length - 1][0][0].signerAlias).toBe('Renamed')
    })

    it('offers delete only when more than one signer remains', async () => {
      const single = await hover(mountCard({ signers: [sig('1')] }))
      expect(single.find('button[aria-label="delete"]').exists()).toBe(false)

      const many = await hover(
        mountCard({ signers: [sig('1'), sig('2')], openSignerPanelKey: '1' })
      )
      expect(many.find('button[aria-label="delete"]').exists()).toBe(true)
    })

    it('asks for confirmation before removing a signer', async () => {
      const wrapper = await hover(
        mountCard({ signers: [sig('1'), sig('2')], openSignerPanelKey: '1' })
      )

      await wrapper.find('button[aria-label="delete"]').trigger('click')

      expect(wrapper.vm.$.setupState.showDeleteConfirm).toBe(true)
      expect(wrapper.findComponent({ name: 'FlotoConfirmModal' }).props('open')).toBe(true)
      expect(wrapper.find('.cmsg').text()).toContain('confirm_delete')
    })

    it('drops the signer once the deletion is confirmed', async () => {
      const wrapper = await hover(
        mountCard({ signers: [sig('1'), sig('2')], openSignerPanelKey: '1' })
      )
      await wrapper.find('button[aria-label="delete"]').trigger('click')

      await wrapper.findComponent({ name: 'FlotoConfirmModal' }).vm.$emit('confirm')

      const emitted = wrapper.emitted('update:signers')
      expect(emitted[emitted.length - 1][0].map((s) => s.id)).toEqual(['2'])
    })

    it('keeps the signer when the deletion is cancelled', async () => {
      const wrapper = await hover(
        mountCard({ signers: [sig('1'), sig('2')], openSignerPanelKey: '1' })
      )
      await wrapper.find('button[aria-label="delete"]').trigger('click')

      await wrapper.findComponent({ name: 'FlotoConfirmModal' }).vm.$emit('cancel')

      expect(wrapper.vm.$.setupState.showDeleteConfirm).toBe(false)
    })
  })

  describe('expanded form', () => {
    it('edits the signer name through the form field', async () => {
      const wrapper = mountCard()

      await itemByVid(wrapper, 'signer-1-name').vm.$emit('update:modelValue', 'Ada')

      const emitted = wrapper.emitted('update:signers')
      expect(emitted[emitted.length - 1][0][0].name).toBe('Ada')
    })

    it('edits the signer email through the form field', async () => {
      const wrapper = mountCard()

      await itemByVid(wrapper, 'signer-1-email').vm.$emit('update:modelValue', 'ada@x.com')

      const emitted = wrapper.emitted('update:signers')
      expect(emitted[emitted.length - 1][0][0].email).toBe('ada@x.com')
    })

    it('requires a name for an editable signer', () => {
      const wrapper = mountCard()
      expect(itemByVid(wrapper, 'signer-1-name').props('rules')).toEqual({ required: true })
    })

    it('renders the custom name label with the required marker', () => {
      const wrapper = mountCard()
      expect(wrapper.find('.fi').text()).toContain('name')
    })

    it('offers "set signer" until signer data has been applied', async () => {
      const wrapper = mountCard()
      const setSigner = wrapper.findAll('span').find((s) => s.text() === 'set_signer')
      expect(setSigner).toBeDefined()

      await setSigner.trigger('click')

      expect(wrapper.vm.$.setupState.setSignerModalOpen).toBe(true)
      expect(wrapper.vm.$.setupState.signerForSetSignerModal.id).toBe('1')
    })

    it('hides the set-signer link in preview', () => {
      const wrapper = mountCard({ isPreview: true })
      expect(wrapper.findAll('span').some((s) => s.text() === 'set_signer')).toBe(false)
    })
  })
})
