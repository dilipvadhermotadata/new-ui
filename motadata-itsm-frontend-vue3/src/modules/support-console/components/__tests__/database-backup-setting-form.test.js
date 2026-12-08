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
vi.mock('../../helpers/option-map', () => ({
  databaseBackupPathOptions: vi.fn(() => [
    { text: 'Local', value: 'local' },
    { text: 'FTP', value: 'ftp' },
  ]),
}))

const mockCheckPathAccessApi = vi.fn()
const mockTransform = vi.fn((d) => ({ ...d, transformed: true }))
vi.mock('../../api/database-backup-api', () => ({
  checkPathAccessApi: (...a) => mockCheckPathAccessApi(...a),
  transformDatabaseBackupConfigForServer: (...a) => mockTransform(...a),
}))

vi.mock('@components/password-input.vue', () => ({
  default: {
    name: 'PasswordInput',
    template: '<input />',
    props: ['modelValue', 'label', 'enabledEncryption', 'placeholder', 'rules'],
  },
}))

import { mount } from '@vue/test-utils'
import DatabaseBackupSettingForm from '../database-backup-setting-form.vue'

const tabStubs = {
  MRow: { template: '<div><slot /></div>' },
  MCol: { template: '<div><slot /></div>' },
  MButton: { template: '<button><slot /></button>' },
  MRadioGroup: { template: '<div />', props: ['options', 'modelValue'] },
  FlotoFormItem: {
    props: ['id', 'label', 'rules', 'type', 'precision', 'modelValue', 'placeholder'],
    template:
      '<div :id="id" :data-rules="rules" :data-label="label" :data-type="type"><slot /></div>',
  },
}

describe('database-backup-setting-form.vue', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    mockCheckPathAccessApi.mockResolvedValue({ accessible: true })
  })

  it('mounts with required formData', () => {
    const w = mount(DatabaseBackupSettingForm, {
      props: { formData: {} },
      global: { stubs: tabStubs },
    })
    expect(w.exists()).toBe(true)
  })

  it('databaseBackupPathOptions is exposed from setupState', () => {
    const w = mount(DatabaseBackupSettingForm, {
      props: { formData: {} },
      global: { stubs: tabStubs },
    })
    expect(w.vm.$.setupState.databaseBackupPathOptions).toEqual([
      { text: 'Local', value: 'local' },
      { text: 'FTP', value: 'ftp' },
    ])
  })

  describe('template branches', () => {
    it('renders local-path inputs when dbBackupLocation=local', () => {
      const w = mount(DatabaseBackupSettingForm, {
        props: { formData: { dbBackupLocation: 'local' } },
        global: { stubs: tabStubs },
      })
      expect(w.html()).toContain('check_access')
    })

    it('renders FTP inputs when dbBackupLocation=ftp', () => {
      const w = mount(DatabaseBackupSettingForm, {
        props: { formData: { dbBackupLocation: 'ftp' } },
        global: { stubs: tabStubs },
      })
      expect(w.html()).toContain('test_connection')
    })

    it('host field accepts plain IP/hostname: rules is required with no url rule', () => {
      const w = mount(DatabaseBackupSettingForm, {
        props: { formData: { dbBackupLocation: 'ftp' } },
        global: { stubs: tabStubs },
      })
      const host = w.find('#host-input')
      expect(host.exists()).toBe(true)
      expect(host.attributes('data-rules')).toBe('required')
      expect(host.attributes('data-rules')).not.toContain('url')
    })

    it('host field is relabelled to ip_or_host', () => {
      const w = mount(DatabaseBackupSettingForm, {
        props: { formData: { dbBackupLocation: 'ftp' } },
        global: { stubs: tabStubs },
      })
      expect(w.find('#host-input').attributes('data-label')).toBe('ip_or_host')
    })

    it('renders a required numeric Port input with 1-65535 range rules', () => {
      const w = mount(DatabaseBackupSettingForm, {
        props: { formData: { dbBackupLocation: 'ftp' } },
        global: { stubs: tabStubs },
      })
      const port = w.find('#port-input')
      expect(port.exists()).toBe(true)
      expect(port.attributes('data-type')).toBe('number')
      expect(port.attributes('data-rules')).toBe(
        'required|numeric|min_value:1|max_value:65535|nonzero'
      )
    })

    it('ftp folder path only requires a value (no sftp_path format rule)', () => {
      const w = mount(DatabaseBackupSettingForm, {
        props: { formData: { dbBackupLocation: 'ftp' } },
        global: { stubs: tabStubs },
      })
      expect(w.find('#folder-path-input').attributes('data-rules')).toBe('required')
    })

    it('local folder path only requires a value', () => {
      const w = mount(DatabaseBackupSettingForm, {
        props: { formData: { dbBackupLocation: 'local' } },
        global: { stubs: tabStubs },
      })
      expect(w.find('#folder-path-input').attributes('data-rules')).toBe('required')
    })
  })

  describe('default port', () => {
    it('defaults port to 22 when dbBackupLocation=ftp and no port is set', () => {
      const formData = { dbBackupLocation: 'ftp' }
      mount(DatabaseBackupSettingForm, { props: { formData }, global: { stubs: tabStubs } })
      expect(formData.port).toBe(22)
    })

    it('does not override an existing port value', () => {
      const formData = { dbBackupLocation: 'ftp', port: 2121 }
      mount(DatabaseBackupSettingForm, { props: { formData }, global: { stubs: tabStubs } })
      expect(formData.port).toBe(2121)
    })

    it('does not set a port when dbBackupLocation=local', () => {
      const formData = { dbBackupLocation: 'local' }
      mount(DatabaseBackupSettingForm, { props: { formData }, global: { stubs: tabStubs } })
      expect(formData.port).toBeUndefined()
    })
  })

  describe('checkAccess', () => {
    it('transforms formData and calls checkPathAccessApi', async () => {
      const formData = { dbBackupLocation: 'ftp', host: 'h', username: 'u', password: 'p' }
      const w = mount(DatabaseBackupSettingForm, {
        props: { formData },
        global: { stubs: tabStubs },
      })
      await w.vm.$.setupState.checkAccess()
      expect(mockTransform).toHaveBeenCalledWith(formData)
      expect(mockCheckPathAccessApi).toHaveBeenCalledWith({ ...formData, transformed: true })
    })

    it('returns the promise from checkPathAccessApi', async () => {
      const w = mount(DatabaseBackupSettingForm, {
        props: { formData: { dbBackupLocation: 'local' } },
        global: { stubs: tabStubs },
      })
      const result = await w.vm.$.setupState.checkAccess()
      expect(result).toEqual({ accessible: true })
    })
  })
})
