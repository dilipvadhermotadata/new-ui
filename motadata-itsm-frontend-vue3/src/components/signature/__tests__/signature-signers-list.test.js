import { describe, it, expect, vi, beforeEach } from 'vitest'
import { mount, flushPromises } from '@vue/test-utils'
import { ref } from 'vue'

vi.mock('@/composables/useI18n', () => ({
  useI18n: () => ({ t: (key) => key, tc: (key) => key }),
}))

vi.mock('@/state/preference/helpers', () => ({
  usePreferenceComputed: () => ({
    theme: ref('light'),
    myAllowedModules: ref(['task.digital_signature.delete']),
  }),
}))

vi.mock('@/utils/color', () => ({
  colors: { warning: '#aa0', error: '#a00', primary: '#00a' },
  getTagStyleFromColor: (c) => ({ borderColor: c }),
}))

vi.mock('@/filters/datetime', () => ({
  default: vi.fn((ts) => `formatted:${ts}`),
}))

vi.mock('@/modules/digital-signature/digital-signature-api', () => ({
  removeSignerFromEnvelopeApi: vi.fn().mockResolvedValue({}),
  remindSignerApi: vi.fn().mockResolvedValue({}),
  downloadSignerApi: vi.fn().mockResolvedValue({}),
}))

import SignatureSignersList from '../signature-signers-list.vue'
import {
  removeSignerFromEnvelopeApi,
  remindSignerApi,
  downloadSignerApi,
} from '@/modules/digital-signature/digital-signature-api'

// FlotoCrudContainer doesn't render its real internals — we render the
// `action` slot for each signer so the action buttons are mounted.
const FlotoCrudContainerStub = {
  name: 'FlotoCrudContainer',
  props: ['fetchFn', 'asTable', 'columns'],
  data() {
    return { items: [] }
  },
  async mounted() {
    if (this.fetchFn) {
      const res = await this.fetchFn(25, 0)
      this.items = res?.items || []
    }
  },
  methods: { refresh() {} },
  template:
    '<div class="stub-FlotoCrudContainer"><slot name="form" /><template v-for="item in items" :key="item.id"><slot name="action" :item="item" :items="items" /></template></div>',
}

const MTooltipWithTrigger = {
  name: 'MTooltip',
  template: '<div class="stub-MTooltip"><slot name="trigger" /><slot /></div>',
}

const MButtonStub = {
  name: 'MButton',
  props: ['disabled', 'shape', 'variant', 'shadow'],
  emits: ['click'],
  template:
    '<button class="stub-MButton" :disabled="disabled" @click="$emit(\'click\', $event)"><slot /></button>',
}

// FlotoDeleteBtn renders a confirm dialog in production; for tests we just
// surface the trigger slot and emit `confirm` when clicked.
const FlotoDeleteBtnStub = {
  name: 'FlotoDeleteBtn',
  props: ['disabled', 'message'],
  emits: ['confirm'],
  template:
    '<div class="stub-FlotoDeleteBtn" data-test="delete-btn" @click="$emit(\'confirm\')"><slot name="trigger" /></div>',
}

const baseSigners = [
  {
    id: 1,
    approvalId: 100,
    approverName: 'Alice',
    approverEmail: 'alice@example.com',
    // 'sent' is an ACTIVE signer status, so Alice's remind/delete stay enabled.
    digitalSignatureSignerStatus: 'sent',
    deleteableOob: true,
    signedTime: 1700000000000,
  },
  {
    id: 2,
    approvalId: 100,
    approverName: 'Bob',
    approverEmail: 'bob@example.com',
    digitalSignatureSignerStatus: 'signed',
    deleteableOob: false,
    signedTime: 1700000001000,
  },
]

const mountList = (props = {}) =>
  mount(SignatureSignersList, {
    props: {
      signers: baseSigners,
      moduleName: 'task',
      approvalId: 100,
      digitalSignatureStatus: 'pending',
      ...props,
    },
    global: {
      stubs: {
        FlotoCrudContainer: FlotoCrudContainerStub,
        MTooltip: MTooltipWithTrigger,
        MButton: MButtonStub,
        FlotoDeleteBtn: FlotoDeleteBtnStub,
        FlotoTableSkeleton: {
          name: 'FlotoTableSkeleton',
          template: '<div class="stub-FlotoTableSkeleton" />',
        },
      },
    },
  })

describe('SignatureSignersList', () => {
  beforeEach(() => vi.clearAllMocks())

  describe('rendering', () => {
    it('renders without errors', async () => {
      const wrapper = mountList()
      await flushPromises()
      expect(wrapper.exists()).toBe(true)
    })

    it('shows the loading skeleton while loading is true and hides the CRUD list', () => {
      const wrapper = mountList({ loading: true })
      expect(wrapper.findComponent({ name: 'FlotoTableSkeleton' }).exists()).toBe(true)
      expect(wrapper.findComponent({ name: 'FlotoCrudContainer' }).exists()).toBe(false)
    })

    it('renders the CRUD list when loading is false', () => {
      const wrapper = mountList({ loading: false })
      expect(wrapper.findComponent({ name: 'FlotoCrudContainer' }).exists()).toBe(true)
      expect(wrapper.findComponent({ name: 'FlotoTableSkeleton' }).exists()).toBe(false)
    })
  })

  describe('action buttons & permission gating', () => {
    it('renders remind + delete buttons for each signer when allowed (download removed)', async () => {
      const wrapper = mountList()
      await flushPromises()
      // The download button was removed from the template. Each signer now renders
      // exactly two MButtons: remind + the delete trigger (inside FlotoDeleteBtn).
      expect(wrapper.findAll('button.stub-MButton').length).toBe(4)
      expect(wrapper.findAll('[data-test="delete-btn"]').length).toBe(2)
    })

    it('hides all action buttons when hideAction is true', async () => {
      const wrapper = mountList({ hideAction: true })
      await flushPromises()
      // Both remind (v-if="!hideAction") and delete (v-if="!hideAction && ...") are gated off.
      expect(wrapper.findAll('button.stub-MButton').length).toBe(0)
      expect(wrapper.findAll('[data-test="delete-btn"]').length).toBe(0)
    })
  })

  describe('signer actions', () => {
    it('clicking remind invokes remindSignerApi with approvalId and signer id', async () => {
      const wrapper = mountList()
      await flushPromises()
      const buttons = wrapper.findAll('button.stub-MButton')
      // Each signer now renders [remind, delete]; signer 1's remind is index 0.
      await buttons[0].trigger('click')
      await flushPromises()
      expect(remindSignerApi).toHaveBeenCalledWith(100, 1)
    })

    it('confirming delete invokes removeSignerFromEnvelopeApi and emits signer-removed', async () => {
      const wrapper = mountList()
      await flushPromises()
      const deleteBtns = wrapper.findAll('[data-test="delete-btn"]')
      await deleteBtns[0].trigger('click') // emits confirm
      await flushPromises()
      expect(removeSignerFromEnvelopeApi).toHaveBeenCalledWith(100, 1)
      expect(wrapper.emitted('signer-removed')).toBeTruthy()
      // Two signers present → the removed one is NOT the last signer.
      expect(wrapper.emitted('signer-removed')[0][0]).toEqual({
        approvalId: 100,
        isLastSigner: false,
      })
    })

    it('falls back to item.approvalId when the prop approvalId is null', async () => {
      const wrapper = mountList({ approvalId: null })
      await flushPromises()
      const buttons = wrapper.findAll('button.stub-MButton')
      await buttons[0].trigger('click')
      await flushPromises()
      // signer 1's approvalId is 100
      expect(remindSignerApi).toHaveBeenCalledWith(100, 1)
    })

    it('does not call API when both approvalId and item.approvalId are missing', async () => {
      const wrapper = mountList({
        approvalId: null,
        signers: [{ id: 5, approvalId: null }],
      })
      await flushPromises()
      const buttons = wrapper.findAll('button.stub-MButton')
      if (buttons.length) {
        await buttons[0].trigger('click')
        await flushPromises()
      }
      expect(remindSignerApi).not.toHaveBeenCalled()
      expect(downloadSignerApi).not.toHaveBeenCalled()
      expect(removeSignerFromEnvelopeApi).not.toHaveBeenCalled()
    })
  })

  describe('isRemindDeleteDisabled (ACTIVE_SIGNER_STATUSES)', () => {
    // Disabling is per-signer, driven by each signer's `digitalSignatureSignerStatus`.
    // Each signer now renders 2 MButtons: [remind, delete]. ACTIVE_SIGNER_STATUSES
    // is ['in_progress', 'sent', 'viewed'] — 'pending' was removed, so a pending
    // signer's remind/delete are now DISABLED. Mount a single signer per case so
    // the remind button is always index 0.
    const singleSigner = (status) => [
      {
        id: 9,
        approvalId: 100,
        approverName: 'Carol',
        approverEmail: 'carol@example.com',
        digitalSignatureSignerStatus: status,
        deleteableOob: true,
        signedTime: 1700000002000,
      },
    ]

    it.each(['in_progress', 'sent', 'viewed'])(
      'enables remind/delete for active signer status "%s"',
      async (status) => {
        const wrapper = mountList({ signers: singleSigner(status) })
        await flushPromises()
        const remindBtn = wrapper.findAll('button.stub-MButton')[0]
        expect(remindBtn.attributes('disabled')).toBeUndefined()
      }
    )

    it('disables remind/delete for "pending" (removed from active statuses)', async () => {
      const wrapper = mountList({ signers: singleSigner('pending') })
      await flushPromises()
      const remindBtn = wrapper.findAll('button.stub-MButton')[0]
      expect(remindBtn.attributes('disabled')).toBeDefined()
    })

    it('disables remind/delete for a terminal status (e.g. signed)', async () => {
      const wrapper = mountList({ signers: singleSigner('signed') })
      await flushPromises()
      const remindBtn = wrapper.findAll('button.stub-MButton')[0]
      expect(remindBtn.attributes('disabled')).toBeDefined()
    })

    it('enables remind/delete when a signer status is null', async () => {
      const wrapper = mountList({ signers: singleSigner(null) })
      await flushPromises()
      const remindBtn = wrapper.findAll('button.stub-MButton')[0]
      expect(remindBtn.attributes('disabled')).toBeUndefined()
    })

    it('disables for all signers when the envelope itself is not active', async () => {
      const wrapper = mountList({
        signers: singleSigner('in_progress'),
        digitalSignatureStatus: 'completed', // envelope no longer active
      })
      await flushPromises()
      const remindBtn = wrapper.findAll('button.stub-MButton')[0]
      expect(remindBtn.attributes('disabled')).toBeDefined()
    })
  })

  describe('last-signer removal (TFS-42387)', () => {
    // When the deleted signer is the LAST one in the envelope, the envelope is gone
    // on the backend. The component must emit isLastSigner:true and must NOT call
    // its own listRef.refresh() (the parent refetches the whole request list instead).
    const oneSigner = [
      {
        id: 1,
        approvalId: 100,
        approverName: 'Alice',
        approverEmail: 'alice@example.com',
        digitalSignatureSignerStatus: 'sent',
        deleteableOob: true,
        signedTime: 0,
      },
    ]

    it('emits isLastSigner:true and skips local refresh when the last signer is removed', async () => {
      const wrapper = mountList({ signers: oneSigner })
      await flushPromises()
      const refreshSpy = vi.spyOn(
        wrapper.findComponent({ name: 'FlotoCrudContainer' }).vm,
        'refresh'
      )
      await wrapper.find('[data-test="delete-btn"]').trigger('click')
      await flushPromises()

      expect(removeSignerFromEnvelopeApi).toHaveBeenCalledWith(100, 1)
      expect(wrapper.emitted('signer-removed')[0][0]).toEqual({
        approvalId: 100,
        isLastSigner: true,
      })
      // The parent owns the refresh for the last-signer case.
      expect(refreshSpy).not.toHaveBeenCalled()
    })

    it('emits isLastSigner:false and refreshes locally when other signers remain', async () => {
      const wrapper = mountList() // baseSigners has two signers
      await flushPromises()
      const refreshSpy = vi.spyOn(
        wrapper.findComponent({ name: 'FlotoCrudContainer' }).vm,
        'refresh'
      )
      await wrapper.findAll('[data-test="delete-btn"]')[0].trigger('click')
      await flushPromises()

      expect(wrapper.emitted('signer-removed')[0][0]).toEqual({
        approvalId: 100,
        isLastSigner: false,
      })
      expect(refreshSpy).toHaveBeenCalled()
    })

    it('falls back to the signers prop length when items is not provided', async () => {
      // Drive handleRemoveSigner directly without the slot-provided items list.
      const wrapper = mountList({ signers: oneSigner })
      await flushPromises()
      await wrapper.vm.handleRemoveSigner(oneSigner[0])
      await flushPromises()
      expect(wrapper.emitted('signer-removed')[0][0]).toEqual({
        approvalId: 100,
        isLastSigner: true,
      })
    })
  })

  describe('props', () => {
    it('declares signers as Array with empty default', () => {
      const def = SignatureSignersList.props.signers
      expect(def.type).toBe(Array)
      expect(def.default()).toEqual([])
    })

    it('declares boolean flags with false defaults', () => {
      expect(SignatureSignersList.props.disabled.default).toBe(false)
      expect(SignatureSignersList.props.loading.default).toBe(false)
      expect(SignatureSignersList.props.hideAction.default).toBe(false)
    })
  })
})
