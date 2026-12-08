import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest'
import { mount, flushPromises } from '@vue/test-utils'
import { defineComponent, h } from 'vue'
import { slotStub, crudContainerStub } from '@tests/helpers/slot-stub'

vi.mock('@/composables/useI18n', () => ({ useI18n: () => ({ t: (k) => k, tc: (k) => k }) }))
vi.mock('@/filters/datetime', () => ({ default: (v) => `dt:${v}` }))

const ctl = vi.hoisted(() => ({ allowed: null }))
vi.mock('@/state/preference/helpers', async () => {
  const { ref } = await import('vue')
  ctl.allowed = ref([])
  return { usePreferenceComputed: () => ({ theme: ref('light'), myAllowedModules: ctl.allowed }) }
})
const api = vi.hoisted(() => ({
  removeSignerFromEnvelopeApi: vi.fn(),
  remindSignerApi: vi.fn(),
  downloadSignerApi: vi.fn(),
}))
vi.mock('@/modules/digital-signature/digital-signature-api', () => api)

import SignersList from '../signature-signers-list.vue'

const SIGNER = {
  id: 11,
  userId: 3,
  approverName: 'Asha',
  approverEmail: 'asha@x.io',
  digitalSignatureSignerStatus: 'sent',
  deleteableOob: true,
  approvedUserEmail: 'asha@x.io',
  signedTime: 999,
}

const IconStub = defineComponent({
  name: 'SignatureStatusIcon',
  props: ['status'],
  setup: () => () => h('i', { class: 'sig-icon' }),
})

let wrappers = []
const mountList = (props = {}, { items = [SIGNER] } = {}) => {
  const crud = crudContainerStub({ items })
  const wrapper = mount(SignersList, {
    props: { moduleName: 'task', approvalId: 50, digitalSignatureStatus: 'in_progress', ...props },
    global: {
      stubs: {
        FlotoCrudContainer: crud.stub,
        MTooltip: slotStub('MTooltip'),
        SignatureStatusIcon: IconStub,
        FlotoDeleteBtn: defineComponent({
          name: 'FlotoDeleteBtn',
          props: ['disabled', 'message'],
          emits: ['confirm'],
          setup: () => () => h('div', { class: 'del' }),
        }),
      },
    },
  })
  wrappers.push(wrapper)
  return { wrapper, ...crud }
}
const remind = (w) => w.find('.button-warning')
const del = (w) => w.findComponent({ name: 'FlotoDeleteBtn' })

beforeEach(() => {
  vi.clearAllMocks()
  ctl.allowed.value = ['task.digital_signature.delete']
  Object.values(api).forEach((f) => f.mockResolvedValue({}))
})
afterEach(() => {
  wrappers.forEach((w) => w.unmount())
  wrappers = []
})

describe('signer cells', () => {
  it('shows avatar, name and email under it', () => {
    const { wrapper } = mountList()
    expect(wrapper.find('.stub-FlotoUserAvatar').exists()).toBe(true)
    expect(wrapper.text()).toContain('Asha')
    expect(wrapper.find('[title="asha@x.io"]').exists()).toBe(true)
  })

  it('external signers without a user have no avatar', () => {
    const { wrapper } = mountList({}, { items: [{ ...SIGNER, userId: undefined }] })
    expect(wrapper.find('.stub-FlotoUserAvatar').exists()).toBe(false)
  })

  it('passes the signer status to the icon', () => {
    expect(mountList().wrapper.findComponent(IconStub).props('status')).toBe('sent')
  })

  it.each([
    ['both', { approvedUserEmail: 'a@b.c', signedTime: 5 }, ['a@b.c', 'dt:5'], false],
    ['email only', { approvedUserEmail: 'a@b.c', signedTime: undefined }, ['a@b.c'], false],
    ['time only', { approvedUserEmail: '', signedTime: 5 }, ['dt:5'], false],
    ['neither', { approvedUserEmail: '', signedTime: undefined }, [], true],
  ])('signed-by cell with %s', (_n, extra, texts, placeholder) => {
    const { wrapper } = mountList({}, { items: [{ ...SIGNER, ...extra }] })
    const cell = wrapper.findAll('td').find((td) => td.classes().includes('truncate'))
    texts.forEach((t) => expect(cell.text()).toContain(t))
    expect(cell.text() === '---').toBe(placeholder)
    expect(cell.attributes('title')).toBe(extra.approvedUserEmail || undefined)
  })

  it('lists every signer without paging, and loads them from the prop', async () => {
    const { wrapper } = mountList()
    const fetch = wrapper.findComponent({ name: 'FlotoCrudContainer' }).vm.$attrs['fetch-fn']
    await expect(fetch(25, 0)).resolves.toEqual({ items: [], total: 0 })
    await wrapper.setProps({ signers: [SIGNER, { ...SIGNER, id: 12 }] })
    await expect(fetch(25, 0)).resolves.toMatchObject({ total: 2 })
  })

  it('shows a skeleton while loading', () => {
    const { wrapper } = mountList({ loading: true })
    expect(wrapper.find('.stub-FlotoTableSkeleton').exists()).toBe(true)
    expect(wrapper.find('[data-testid="floto-crud-container"]').exists()).toBe(false)
  })
})

describe('remind and delete availability', () => {
  it.each([
    ['active envelope, awaiting signer', 'in_progress', 'sent', false],
    ['pending envelope, viewed signer', 'PENDING', 'Viewed', false],
    ['active envelope, signer without status', 'in_progress', undefined, false],
    ['signed signer', 'in_progress', 'signed', true],
    ['completed envelope', 'completed', 'sent', true],
    ['envelope without status', null, 'sent', true],
  ])('%s -> disabled %s', (_n, envelope, signerStatus, disabled) => {
    const { wrapper } = mountList(
      { digitalSignatureStatus: envelope },
      { items: [{ ...SIGNER, digitalSignatureSignerStatus: signerStatus }] }
    )
    expect(remind(wrapper).attributes('disabled')).toBe(String(disabled))
  })

  it('the delete confirm is also locked for undeletable signers', () => {
    const { wrapper } = mountList({}, { items: [{ ...SIGNER, deleteableOob: false }] })
    expect(del(wrapper).props('disabled')).toBe(true)
    expect(del(mountList().wrapper).props('disabled')).toBe(false)
  })

  it('hideAction removes both buttons', () => {
    const { wrapper } = mountList({ hideAction: true })
    expect(remind(wrapper).exists()).toBe(false)
    expect(del(wrapper).exists()).toBe(false)
  })

  it('delete needs the module permission; service catalog inherits request', () => {
    ctl.allowed.value = []
    expect(del(mountList().wrapper).exists()).toBe(false)
    ctl.allowed.value = ['request.digital_signature.delete']
    expect(del(mountList({ moduleName: 'service_catalog' }).wrapper).exists()).toBe(true)
    expect(del(mountList({ moduleName: 'task' }).wrapper).exists()).toBe(false)
  })
})

describe('actions', () => {
  it('remind calls the API for this signer; the signer’s own envelope id wins', async () => {
    const { wrapper } = mountList({}, { items: [{ ...SIGNER, approvalId: 77 }] })
    await remind(wrapper).trigger('click')
    await flushPromises()
    expect(api.remindSignerApi).toHaveBeenCalledWith(77, 11)
  })

  it('remind falls back to the prop approval id', async () => {
    const { wrapper } = mountList()
    await remind(wrapper).trigger('click')
    expect(api.remindSignerApi).toHaveBeenCalledWith(50, 11)
  })

  it('marks the row busy while reminding', async () => {
    let release
    api.remindSignerApi.mockReturnValue(new Promise((r) => (release = r)))
    const { wrapper } = mountList()
    await remind(wrapper).trigger('click')
    await flushPromises()
    expect(remind(wrapper).attributes('disabled')).toBe('true')
    expect(wrapper.find('[name="spinner-third"]').exists()).toBe(true)
    release({})
    await flushPromises()
    expect(remind(wrapper).attributes('disabled')).toBe('false')
  })

  it('does nothing without an approval id', async () => {
    const { wrapper } = mountList({ approvalId: null })
    await remind(wrapper).trigger('click')
    expect(api.remindSignerApi).not.toHaveBeenCalled()
    del(wrapper).vm.$emit('confirm')
    await flushPromises()
    expect(api.removeSignerFromEnvelopeApi).not.toHaveBeenCalled()
    expect(wrapper.emitted('signer-removed')).toBeUndefined()
  })

  it('removing one of several signers reports it and refreshes the list', async () => {
    const { wrapper, exposed } = mountList({}, { items: [SIGNER, { ...SIGNER, id: 12 }] })
    wrapper.findAllComponents({ name: 'FlotoDeleteBtn' })[0].vm.$emit('confirm')
    await flushPromises()
    expect(api.removeSignerFromEnvelopeApi).toHaveBeenCalledWith(50, 11)
    expect(wrapper.emitted('signer-removed')[0][0]).toEqual({ approvalId: 50, isLastSigner: false })
    expect(exposed.refresh).toHaveBeenCalled()
  })

  it('removing the last signer flags it and skips the refresh', async () => {
    const { wrapper, exposed } = mountList()
    del(wrapper).vm.$emit('confirm')
    await flushPromises()
    expect(wrapper.emitted('signer-removed')[0][0]).toEqual({ approvalId: 50, isLastSigner: true })
    expect(exposed.refresh).not.toHaveBeenCalled()
  })

  it('refreshes when the signers prop changes', async () => {
    const { wrapper, exposed } = mountList()
    await wrapper.setProps({ signers: [SIGNER] })
    expect(exposed.refresh).toHaveBeenCalled()
  })
})
