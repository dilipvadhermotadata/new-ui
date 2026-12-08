import { describe, it, expect, vi, beforeEach } from 'vitest'
import { mount, flushPromises } from '@vue/test-utils'

vi.mock('../../../ssl-certificate-api', () => ({
  validateSslCertificateApi: vi.fn(),
  applySslCertificateApi: vi.fn(),
}))
vi.mock('../../../composables/useSslCertificateDisplay', () => ({
  useSslCertificateDisplay: () => ({ serviceTypeLabel: (t) => `label(${t})` }),
}))
vi.mock('@components/password-input.vue', () => ({
  default: { name: 'PasswordInput', props: ['modelValue', 'rules'], template: '<div />' },
}))
// Covered by its own spec; stubbed here so the preview step does not need the full display composable.
vi.mock('../../ssl-certificate/ssl-certificate-facts.vue', () => ({
  default: { name: 'SslCertificateFacts', props: ['certificate'], template: '<div />' },
}))

import { validateSslCertificateApi, applySslCertificateApi } from '../../../ssl-certificate-api'
import UploadModal from '../../ssl-certificate/ssl-certificate-upload-modal.vue'

const MModalStub = {
  name: 'MModal',
  props: ['open', 'width'],
  template: '<div class="stub-MModal"><slot name="title" /><slot /><slot name="footer" /></div>',
}

// The real FlotoFormItem exposes addError(); the global stub does not, and the
// component calls it when the server returns per-field validation errors.
const FlotoFormItemStub = {
  name: 'FlotoFormItem',
  props: ['modelValue', 'label', 'validationLabel', 'rules'],
  template: '<div><slot /></div>',
  setup() {
    const added = []
    return { added, addError: (m) => added.push(m) }
  },
}

const mountModal = (props = {}) =>
  mount(UploadModal, {
    props: { open: true, ...props },
    global: { stubs: { MModal: MModalStub, FlotoFormItem: FlotoFormItemStub } },
  })

const state = (wrapper) => wrapper.vm.$.setupState
const file = (name) => new File(['x'], name)

const validResult = {
  valid: true,
  validationToken: 'tok-1',
  preview: { subjectCommonName: '*.example.com' },
  fieldErrors: {},
  generalErrors: [],
  hostnameMismatchWarning: null,
  otherWarnings: [],
  targets: ['web_server'],
}

describe('SslCertificateUploadModal', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    validateSslCertificateApi.mockResolvedValue(validResult)
    applySslCertificateApi.mockResolvedValue({ applyUuid: 'uuid-1' })
  })

  describe('initial state', () => {
    it('opens on the select step', () => {
      expect(state(mountModal()).step).toBe('select')
    })

    it('resets everything when reopened', async () => {
      const wrapper = mountModal({ open: false })
      const s = state(wrapper)
      s.step = 'preview'
      s.importFiles = [file('a.crt')]
      s.password = 'secret'
      s.generalErrors = ['old error']

      await wrapper.setProps({ open: true })

      expect(state(wrapper).step).toBe('select')
      expect(state(wrapper).importFiles).toEqual([])
      expect(state(wrapper).password).toBe('')
      expect(state(wrapper).generalErrors).toEqual([])
    })
  })

  describe('pfx vs crt branching', () => {
    it('detects a .pfx bundle', async () => {
      const wrapper = mountModal()
      state(wrapper).importFiles = [file('bundle.pfx')]
      await wrapper.vm.$nextTick()
      expect(state(wrapper).isPfx).toBe(true)
    })

    it('is case-insensitive about the extension', async () => {
      const wrapper = mountModal()
      state(wrapper).importFiles = [file('BUNDLE.PFX')]
      await wrapper.vm.$nextTick()
      expect(state(wrapper).isPfx).toBe(true)
    })

    it('treats a .crt as the key + chain flow', async () => {
      const wrapper = mountModal()
      state(wrapper).importFiles = [file('star.crt')]
      await wrapper.vm.$nextTick()
      expect(state(wrapper).isPfx).toBe(false)
    })

    it('is not pfx when nothing is selected yet', () => {
      expect(state(mountModal()).isPfx).toBe(false)
    })

    it('shows the password field only for a pfx', async () => {
      const wrapper = mountModal()
      expect(wrapper.findComponent({ name: 'PasswordInput' }).exists()).toBe(false)

      state(wrapper).importFiles = [file('bundle.pfx')]
      await wrapper.vm.$nextTick()
      expect(wrapper.findComponent({ name: 'PasswordInput' }).exists()).toBe(true)
    })

    it('marks the intermediate certificate field optional', () => {
      expect(state(mountModal()).intermediateLabel).toContain('optional')
    })
  })

  describe('validate', () => {
    it('sends the key and chain for a crt, and no password', async () => {
      const wrapper = mountModal()
      const s = state(wrapper)
      s.importFiles = [file('star.crt')]
      s.keyFiles = [file('star.key')]
      s.intermediateFiles = [file('inter.crt')]
      s.password = 'ignored'
      await wrapper.vm.$nextTick()

      s.handleValidate()
      await flushPromises()

      expect(validateSslCertificateApi).toHaveBeenCalledWith({
        importFile: s.importFiles[0],
        keyFile: s.keyFiles[0],
        intermediateFiles: s.intermediateFiles,
        password: '',
      })
    })

    it('sends the password and drops key/chain for a pfx', async () => {
      const wrapper = mountModal()
      const s = state(wrapper)
      s.importFiles = [file('bundle.pfx')]
      s.keyFiles = [file('stray.key')]
      s.intermediateFiles = [file('stray.crt')]
      s.password = 'secret'
      await wrapper.vm.$nextTick()

      s.handleValidate()
      await flushPromises()

      expect(validateSslCertificateApi).toHaveBeenCalledWith({
        importFile: s.importFiles[0],
        keyFile: null,
        intermediateFiles: [],
        password: 'secret',
      })
    })

    it('advances to preview and keeps the token on success', async () => {
      const wrapper = mountModal()
      state(wrapper).importFiles = [file('star.crt')]
      await wrapper.vm.$nextTick()

      state(wrapper).handleValidate()
      await flushPromises()

      expect(state(wrapper).step).toBe('preview')
      expect(state(wrapper).validationToken).toBe('tok-1')
    })

    it('stays on select and surfaces general errors when invalid', async () => {
      validateSslCertificateApi.mockResolvedValueOnce({
        valid: false,
        fieldErrors: {},
        generalErrors: ['no reachable service'],
      })
      const wrapper = mountModal()
      state(wrapper).importFiles = [file('star.crt')]
      await wrapper.vm.$nextTick()

      state(wrapper).handleValidate()
      await flushPromises()

      expect(state(wrapper).step).toBe('select')
      expect(state(wrapper).generalErrors).toEqual(['no reachable service'])
    })

    it('clears stale general errors before revalidating', async () => {
      const wrapper = mountModal()
      state(wrapper).generalErrors = ['stale']
      state(wrapper).importFiles = [file('star.crt')]
      await wrapper.vm.$nextTick()

      state(wrapper).handleValidate()
      expect(state(wrapper).generalErrors).toEqual([])
      await flushPromises()
    })

    it('toggles the validating flag around the request', async () => {
      let resolve
      validateSslCertificateApi.mockReturnValueOnce(new Promise((r) => (resolve = r)))
      const wrapper = mountModal()
      state(wrapper).importFiles = [file('star.crt')]
      await wrapper.vm.$nextTick()

      state(wrapper).handleValidate()
      expect(state(wrapper).validating).toBe(true)

      resolve(validResult)
      await flushPromises()
      expect(state(wrapper).validating).toBe(false)
    })

    it('clears validating even when the request fails', async () => {
      const swallow = () => {}
      process.on('unhandledRejection', swallow)
      try {
        validateSslCertificateApi.mockRejectedValueOnce(new Error('boom'))
        const wrapper = mountModal()
        state(wrapper).importFiles = [file('star.crt')]
        await wrapper.vm.$nextTick()

        state(wrapper).handleValidate()
        await flushPromises()
        await flushPromises()

        expect(state(wrapper).validating).toBe(false)
        expect(state(wrapper).step).toBe('select')
      } finally {
        process.off('unhandledRejection', swallow)
      }
    })
  })

  describe('per-field validation errors', () => {
    it('attaches a mapped error to its own field', async () => {
      const wrapper = mountModal()
      state(wrapper).applyFieldErrors({ importFile: 'bad cert' })
      await wrapper.vm.$nextTick()

      const item = wrapper.findAllComponents({ name: 'FlotoFormItem' })[0]
      expect(item.vm.added).toContain('bad cert')
    })

    it('folds an unmappable field error into the banner instead of dropping it', async () => {
      const wrapper = mountModal()
      state(wrapper).applyFieldErrors({ password: 'bad password' })
      await wrapper.vm.$nextTick()
      expect(state(wrapper).generalErrors).toContain('bad password')
    })

    it('renders general errors in the alert banner', async () => {
      const wrapper = mountModal()
      state(wrapper).generalErrors = ['first', 'second']
      await wrapper.vm.$nextTick()
      const text = wrapper.text()
      expect(text).toContain('first')
      expect(text).toContain('second')
    })
  })

  describe('confirm and apply', () => {
    const reachPreview = async () => {
      const wrapper = mountModal()
      state(wrapper).importFiles = [file('star.crt')]
      await wrapper.vm.$nextTick()
      state(wrapper).handleValidate()
      await flushPromises()
      return wrapper
    }

    it('applies with the token from validation', async () => {
      const wrapper = await reachPreview()
      state(wrapper).handleConfirmAndApply()
      await flushPromises()
      expect(applySslCertificateApi).toHaveBeenCalledWith('tok-1')
    })

    it('emits applied with the apply status and closes', async () => {
      const wrapper = await reachPreview()
      state(wrapper).handleConfirmAndApply()
      await flushPromises()

      expect(wrapper.emitted('applied')).toEqual([[{ applyUuid: 'uuid-1' }]])
      expect(wrapper.emitted('update:open')).toEqual([[false]])
    })

    it('does nothing without a token', async () => {
      const wrapper = mountModal()
      state(wrapper).handleConfirmAndApply()
      await flushPromises()
      expect(applySslCertificateApi).not.toHaveBeenCalled()
    })

    it('sends the admin back to upload when the token is spent or expired', async () => {
      const swallow = () => {}
      process.on('unhandledRejection', swallow)
      try {
        const wrapper = await reachPreview()
        applySslCertificateApi.mockRejectedValueOnce(new Error('token expired'))

        state(wrapper).handleConfirmAndApply()
        await flushPromises()
        await flushPromises()

        expect(state(wrapper).step).toBe('select')
        expect(state(wrapper).validationToken).toBeNull()
        expect(state(wrapper).validationResult).toBeNull()
        expect(wrapper.emitted('applied')).toBeUndefined()
      } finally {
        process.off('unhandledRejection', swallow)
      }
    })

    it('clears the applying flag afterwards', async () => {
      const wrapper = await reachPreview()
      state(wrapper).handleConfirmAndApply()
      await flushPromises()
      expect(state(wrapper).applying).toBe(false)
    })
  })

  describe('preview step', () => {
    const previewWith = async (overrides) => {
      validateSslCertificateApi.mockResolvedValueOnce({ ...validResult, ...overrides })
      const wrapper = mountModal()
      state(wrapper).importFiles = [file('star.crt')]
      await wrapper.vm.$nextTick()
      state(wrapper).handleValidate()
      await flushPromises()
      return wrapper
    }

    it('lists the services the certificate will be applied to', async () => {
      const wrapper = await previewWith({ targets: ['web_server', 'rdp'] })
      expect(wrapper.text()).toContain('label(web_server)')
      expect(wrapper.text()).toContain('label(rdp)')
    })

    it('shows the hostname mismatch warning when present', async () => {
      const wrapper = await previewWith({
        hostnameMismatchWarning: { code: 'HOSTNAME_MISMATCH', userMessage: 'name mismatch' },
      })
      expect(wrapper.text()).toContain('name mismatch')
    })

    it('shows other warnings as separate notices', async () => {
      const wrapper = await previewWith({
        otherWarnings: [{ code: 'WEAK', userMessage: 'sha1 signature' }],
      })
      expect(wrapper.text()).toContain('sha1 signature')
    })

    it('always notes that unreachable services are skipped', async () => {
      const wrapper = await previewWith({})
      expect(wrapper.text()).toContain('unreachable_services_skipped_note')
    })
  })

  describe('cancel', () => {
    it('closes without applying', () => {
      const wrapper = mountModal()
      state(wrapper).handleCancel()
      expect(wrapper.emitted('update:open')).toEqual([[false]])
      expect(applySslCertificateApi).not.toHaveBeenCalled()
    })
  })
})
