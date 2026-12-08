import { describe, it, expect, vi, beforeEach } from 'vitest'
import { mount, flushPromises } from '@vue/test-utils'
import { ref } from 'vue'

vi.mock('@/composables/useI18n', () => ({
  useI18n: () => ({ t: (key) => key, tc: (key) => key }),
}))

vi.mock('@/state/auth/helpers', () => ({
  useAuthComputed: () => ({ isPortalLogin: ref(false) }),
}))

vi.mock('@/state/preference/helpers', () => ({
  usePreferenceComputed: () => ({ theme: ref('light'), myAllowedModules: ref([]) }),
}))

vi.mock('@/state/preference', () => ({
  usePreferenceComputed: () => ({ theme: ref('light') }),
}))

vi.mock('@/state/modulesStore', () => ({
  useModulesStore: () => ({ getModuleRoute: vi.fn(() => ({ path: '/foo' })) }),
}))

vi.mock('@/utils/color', () => ({
  colors: { success: '#0a0', error: '#a00', warning: '#aa0', primary: '#00a' },
  getTagStyleFromColor: () => ({}),
}))

vi.mock('@/filters/datetime', () => ({
  default: vi.fn((ts) => `formatted:${ts}`),
}))

vi.mock('@/modules/digital-signature/digital-signature-api', () => ({
  searchResourceDigitalSignaturesApi: vi.fn().mockResolvedValue({ items: [], total: 0 }),
  searchApprovalSignersByQualApi: vi.fn().mockResolvedValue({ items: [], total: 0 }),
  downloadSignerApi: vi.fn().mockResolvedValue({}),
  removeSignerFromEnvelopeApi: vi.fn().mockResolvedValue({}),
  remindSignerApi: vi.fn().mockResolvedValue({}),
}))

import SignatureContainer from '../signature-container.vue'
import {
  searchResourceDigitalSignaturesApi,
  searchApprovalSignersByQualApi,
} from '@/modules/digital-signature/digital-signature-api'

// Capture the FlotoCrudContainer slot scope so tests can drive `replaceItem`.
let capturedReplaceItem = null
let capturedItems = null

const FlotoCrudContainerStub = {
  name: 'FlotoCrudContainer',
  props: ['fetchFn', 'updateFn', 'disabled', 'scrollable'],
  data() {
    return { items: [] }
  },
  async mounted() {
    if (this.fetchFn) {
      const res = await this.fetchFn(25, 0)
      this.items = res?.items || []
    }
    capturedReplaceItem = (next, prev) => {
      const idx = this.items.findIndex((i) => i === prev || i.id === prev?.id)
      if (idx >= 0) this.items[idx] = next
    }
    capturedItems = this.items
  },
  methods: { refresh: vi.fn() },
  template:
    '<div class="stub-FlotoCrudContainer"><slot name="form" /><slot name="list-items" :items="items" :update="() => {}" :replaceItem="(n, p) => { const i = items.findIndex(x => x === p || x.id === p?.id); if (i >= 0) items[i] = n }" /></div>',
}

const MCollapseStub = {
  name: 'MCollapse',
  props: ['activeKey', 'bordered'],
  emits: ['update:activeKey', 'change'],
  template: '<div class="stub-MCollapse"><slot /></div>',
}

const MCollapsePanelStub = {
  name: 'MCollapsePanel',
  template: '<div class="stub-MCollapsePanel"><slot name="header" /><slot /></div>',
}

const baseProps = {
  moduleName: 'task',
  resourceId: 99,
  resource: { id: 99 },
}

const mountContainer = (props = {}) =>
  mount(SignatureContainer, {
    props: { ...baseProps, ...props },
    global: {
      stubs: {
        FlotoCrudContainer: FlotoCrudContainerStub,
        MCollapse: MCollapseStub,
        MCollapsePanel: MCollapsePanelStub,
      },
    },
  })

describe('SignatureContainer', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    capturedReplaceItem = null
    capturedItems = null
  })

  describe('rendering', () => {
    it('renders without errors', () => {
      const wrapper = mountContainer()
      expect(wrapper.exists()).toBe(true)
    })

    it('renders the FlotoCrudContainer with the fetch+update fns', () => {
      const wrapper = mountContainer()
      const crud = wrapper.findComponent({ name: 'FlotoCrudContainer' })
      expect(crud.exists()).toBe(true)
      expect(typeof crud.props('fetchFn')).toBe('function')
      expect(typeof crud.props('updateFn')).toBe('function')
    })

    it('forwards the disabled prop to FlotoCrudContainer', () => {
      const wrapper = mountContainer({ disabled: true })
      const crud = wrapper.findComponent({ name: 'FlotoCrudContainer' })
      expect(crud.props('disabled')).toBe(true)
    })
  })

  describe('signature request fetching', () => {
    it('fetchAllSignatureRequests calls searchResourceDigitalSignaturesApi with module + resource', async () => {
      mountContainer({ moduleName: 'task', resourceId: 42 })
      await flushPromises()
      expect(searchResourceDigitalSignaturesApi).toHaveBeenCalledWith('task', 42, undefined, 25, 0)
    })

    it('renders one MCollapsePanel per signature request', async () => {
      searchResourceDigitalSignaturesApi.mockResolvedValueOnce({
        items: [
          { id: 1, signers: [], digitalSignatureStatus: 'pending', subject: 'Req 1' },
          { id: 2, signers: [], digitalSignatureStatus: 'signed', subject: 'Req 2' },
        ],
        total: 2,
      })
      const wrapper = mountContainer()
      await flushPromises()
      expect(wrapper.findAllComponents({ name: 'MCollapsePanel' }).length).toBe(2)
    })

    it('renders SignatureHeader for each panel', async () => {
      searchResourceDigitalSignaturesApi.mockResolvedValueOnce({
        items: [{ id: 1, signers: [], digitalSignatureStatus: 'pending', subject: 'Hello' }],
        total: 1,
      })
      const wrapper = mountContainer()
      await flushPromises()
      expect(wrapper.findComponent({ name: 'SignatureHeader' }).exists()).toBe(true)
    })

    it('passes the per-request signers to SignatureSignersList', async () => {
      searchResourceDigitalSignaturesApi.mockResolvedValueOnce({
        items: [
          {
            id: 5,
            signers: [{ id: 11 }],
            digitalSignatureStatus: 'pending',
            subject: 's',
          },
        ],
        total: 1,
      })
      const wrapper = mountContainer({ moduleName: 'request' })
      await flushPromises()
      const list = wrapper.findComponent({ name: 'SignatureSignersList' })
      expect(list.exists()).toBe(true)
      expect(list.props('signers')).toEqual([{ id: 11 }])
      expect(list.props('approvalId')).toBe(5)
      expect(list.props('moduleName')).toBe('request')
    })

    it('hideAction = props.disabled when not portal login', async () => {
      searchResourceDigitalSignaturesApi.mockResolvedValueOnce({
        items: [{ id: 5, signers: [], digitalSignatureStatus: 'pending', subject: 's' }],
        total: 1,
      })
      const wrapper = mountContainer({ disabled: true })
      await flushPromises()
      expect(wrapper.findComponent({ name: 'SignatureSignersList' }).props('hideAction')).toBe(true)
    })

    it('getSignatureRequest reloads the envelope signers via the signer api and emits refresh', async () => {
      const wrapper = mountContainer({ moduleName: 'task', resourceId: 99 })
      await flushPromises()
      searchApprovalSignersByQualApi.mockResolvedValueOnce({ items: [{ id: 3 }], total: 1 })
      const updateFn = wrapper.findComponent({ name: 'FlotoCrudContainer' }).props('updateFn')
      const result = await updateFn({ id: 7, subject: 's' })
      expect(searchApprovalSignersByQualApi).toHaveBeenCalledWith(7, undefined, 1000, 0)
      expect(result).toEqual({ id: 7, subject: 's', signers: [{ id: 3 }] })
      expect(wrapper.emitted('refresh')).toBeTruthy()
    })
  })

  describe('onCardToggle — lazy signer loading', () => {
    // The card is a DetailCard now, so expansion arrives as `update:open`
    // (boolean) on the card that owns the envelope — no panel-key parsing.
    const expandCard = (wrapper, index = 0) =>
      wrapper.findAllComponents({ name: 'DetailCard' })[index].vm.$emit('update:open', true)

    it('loads signers via byqual API when a card is expanded for the first time', async () => {
      searchResourceDigitalSignaturesApi.mockResolvedValueOnce({
        items: [{ id: 7, signers: [], digitalSignatureStatus: 'pending', subject: 's' }],
        total: 1,
      })
      searchApprovalSignersByQualApi.mockResolvedValueOnce({
        items: [{ id: 901, approverName: 'Alice' }],
        total: 1,
      })

      const wrapper = mountContainer()
      await flushPromises()
      await expandCard(wrapper)
      await flushPromises()

      expect(searchApprovalSignersByQualApi).toHaveBeenCalledWith(7, undefined, 1000, 0)
    })

    it('does not call signers API on re-expand once signers are loaded', async () => {
      searchResourceDigitalSignaturesApi.mockResolvedValueOnce({
        items: [{ id: 7, signers: [], digitalSignatureStatus: 'pending', subject: 's' }],
        total: 1,
      })
      searchApprovalSignersByQualApi.mockResolvedValueOnce({
        items: [{ id: 901, approverName: 'Alice' }],
        total: 1,
      })

      const wrapper = mountContainer()
      await flushPromises()
      await expandCard(wrapper)
      await flushPromises()
      searchApprovalSignersByQualApi.mockClear()
      await expandCard(wrapper)
      await flushPromises()

      expect(searchApprovalSignersByQualApi).not.toHaveBeenCalled()
    })

    it('skips loading when item already has signers populated', async () => {
      searchResourceDigitalSignaturesApi.mockResolvedValueOnce({
        items: [
          {
            id: 9,
            signers: [{ id: 22 }],
            digitalSignatureStatus: 'pending',
            subject: 's',
          },
        ],
        total: 1,
      })

      const wrapper = mountContainer()
      await flushPromises()
      await expandCard(wrapper)
      await flushPromises()

      expect(searchApprovalSignersByQualApi).not.toHaveBeenCalled()
    })

    it('does not load signers when the card is collapsed', async () => {
      searchResourceDigitalSignaturesApi.mockResolvedValueOnce({
        items: [{ id: 13, signers: [], digitalSignatureStatus: 'pending', subject: 's' }],
        total: 1,
      })

      const wrapper = mountContainer()
      await flushPromises()
      await wrapper.findAllComponents({ name: 'DetailCard' })[0].vm.$emit('update:open', false)
      await flushPromises()

      expect(searchApprovalSignersByQualApi).not.toHaveBeenCalled()
    })

    it('loads only the expanded card’s envelope when several are listed', async () => {
      searchResourceDigitalSignaturesApi.mockResolvedValueOnce({
        items: [
          { id: 11, signers: [], digitalSignatureStatus: 'pending', subject: 'a' },
          { id: 12, signers: [], digitalSignatureStatus: 'pending', subject: 'b' },
        ],
        total: 2,
      })

      const wrapper = mountContainer()
      await flushPromises()
      await expandCard(wrapper, 1)
      await flushPromises()

      expect(searchApprovalSignersByQualApi).toHaveBeenCalledTimes(1)
      expect(searchApprovalSignersByQualApi).toHaveBeenCalledWith(12, undefined, 1000, 0)
    })

    it('onSignerRemoved reloads only the affected envelope via byqual (not a full list refresh)', async () => {
      searchResourceDigitalSignaturesApi.mockResolvedValueOnce({
        items: [
          {
            id: 21,
            signers: [{ id: 1 }, { id: 2 }],
            digitalSignatureStatus: 'pending',
            subject: 'a',
          },
          { id: 22, signers: [{ id: 3 }], digitalSignatureStatus: 'pending', subject: 'b' },
        ],
        total: 2,
      })
      // After removing signer 1 from envelope 21, the backend returns the remaining signer.
      searchApprovalSignersByQualApi.mockResolvedValueOnce({
        items: [{ id: 2, approverName: 'Bob' }],
        total: 1,
      })
      const wrapper = mountContainer()
      await flushPromises()
      const crud = wrapper.findComponent({ name: 'FlotoCrudContainer' })
      const refreshSpy = vi.spyOn(crud.vm, 'refresh')

      const firstList = wrapper.findAllComponents({ name: 'SignatureSignersList' })[0]
      await firstList.vm.$emit('signer-removed', { approvalId: 21 })
      await flushPromises()

      // Reloads signers for ONLY envelope 21 via the byqual API…
      expect(searchApprovalSignersByQualApi).toHaveBeenCalledTimes(1)
      expect(searchApprovalSignersByQualApi).toHaveBeenCalledWith(21, undefined, 1000, 0)
      // …and never blows away the whole list (which would reset every panel's signers).
      expect(refreshSpy).not.toHaveBeenCalled()

      // The affected envelope now shows only the surviving signer; the sibling is untouched.
      const lists = wrapper.findAllComponents({ name: 'SignatureSignersList' })
      expect(lists[0].props('signers')).toEqual([{ id: 2, approverName: 'Bob' }])
      expect(lists[1].props('signers')).toEqual([{ id: 3 }])
    })

    it('onSignerRemoved with isLastSigner refetches the whole list and emits refresh (TFS-42387)', async () => {
      searchResourceDigitalSignaturesApi.mockResolvedValueOnce({
        items: [{ id: 31, signers: [{ id: 1 }], digitalSignatureStatus: 'pending', subject: 'a' }],
        total: 1,
      })
      const wrapper = mountContainer()
      await flushPromises()
      const crud = wrapper.findComponent({ name: 'FlotoCrudContainer' })
      const refreshSpy = vi.spyOn(crud.vm, 'refresh')
      searchApprovalSignersByQualApi.mockClear()

      const list = wrapper.findAllComponents({ name: 'SignatureSignersList' })[0]
      await list.vm.$emit('signer-removed', { approvalId: 31, isLastSigner: true })
      await flushPromises()

      // The last signer is gone → refetch the full request list so the now-empty
      // accordion disappears, and bubble a refresh to the parent page…
      expect(refreshSpy).toHaveBeenCalled()
      expect(wrapper.emitted('refresh')).toBeTruthy()
      // …and do NOT reload the single envelope via byqual (it no longer exists).
      expect(searchApprovalSignersByQualApi).not.toHaveBeenCalled()
    })

    it('does nothing when items list is empty', async () => {
      searchResourceDigitalSignaturesApi.mockResolvedValueOnce({ items: [], total: 0 })
      const wrapper = mountContainer()
      await flushPromises()
      const collapse = wrapper.findComponent({ name: 'MCollapse' })
      // No panel rendered at all; change shouldn't crash and should be a no-op
      if (collapse.exists()) {
        await collapse.vm.$emit('change', [1])
        await flushPromises()
      }
      expect(searchApprovalSignersByQualApi).not.toHaveBeenCalled()
    })
  })

  describe('props', () => {
    it('declares moduleName / resourceId / resource as required', () => {
      expect(SignatureContainer.props.moduleName.required).toBe(true)
      expect(SignatureContainer.props.resourceId.required).toBe(true)
      expect(SignatureContainer.props.resource.required).toBe(true)
    })

    it('disabled defaults to false', () => {
      expect(SignatureContainer.props.disabled.default).toBe(false)
    })
  })
})
