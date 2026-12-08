import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest'
import { defineComponent, h, reactive, nextTick } from 'vue'
import { flushPromises } from '@vue/test-utils'

const { api } = vi.hoisted(() => ({ api: { check: null, update: null } }))

vi.mock('@utils/get-module-translator', () => ({
  getRootTranslator: vi.fn(() => (k) => k),
  getRootPluaralTranslator: vi.fn(() => (k) => k),
  getModuleTranslator: vi.fn(() => (k) => k),
  getModulePluaralTranslator: vi.fn(() => (k) => k),
}))
vi.mock('@/composables/useI18n', () => ({
  useI18n: () => ({ t: (k) => k, tc: (k) => k, __t: (k) => k, __tc: (k) => k }),
}))
vi.mock('../../api/database-backup-api', async (importOriginal) => ({
  ...(await importOriginal()),
  checkPathAccessApi: (...a) => api.check(...a),
  updateDatabaseBackupScheduleApi: (...a) => api.update(...a),
}))

import { mountWithPlugins } from '@/tests/helpers/mount-helper'
import { slotStub } from '@tests/helpers/slot-stub'
import DatabaseBackupSetting from '../database-backup-setting.vue'
import DatabaseBackupSettingForm from '../database-backup-setting-form.vue'

const wrappers = []
afterEach(() => {
  wrappers.splice(0).forEach((w) => w.unmount())
  vi.useRealTimers()
})

describe('DatabaseBackupSettingForm', () => {
  const mountForm = (formData) => {
    const w = mountWithPlugins(DatabaseBackupSettingForm, {
      props: { formData },
      global: {
        stubs: { PasswordInput: { name: 'PasswordInput', template: '<div class="pw" />' } },
      },
    })
    wrappers.push(w)
    return w
  }
  const items = (w) => w.findAll('.stub-FlotoFormItem').map((e) => e.attributes('id'))

  beforeEach(() => {
    api.check = vi.fn().mockResolvedValue({})
  })

  it('shows folder path and Check access for a local backup', () => {
    const w = mountForm({ dbBackupLocation: 'local', localdbbackupFolderPath: '/b' })
    expect(items(w)).toContain('folder-path-input')
    expect(items(w)).not.toContain('host-input')
    expect(w.find('#check-access-btn').exists()).toBe(true)
  })

  it('shows host, port, credentials, remote path and Test connection for ftp', () => {
    const w = mountForm({ dbBackupLocation: 'ftp' })
    expect(items(w)).toEqual(
      expect.arrayContaining(['host-input', 'port-input', 'username-input', 'folder-path-input'])
    )
    expect(w.find('.pw').exists()).toBe(true)
    expect(w.find('#test-connection-input').exists()).toBe(true)
    expect(w.find('#check-access-btn').exists()).toBe(false)
  })

  it('defaults the ftp port to 22 only when none is set', async () => {
    const formData = reactive({ dbBackupLocation: 'local' })
    mountForm(formData)
    formData.dbBackupLocation = 'ftp'
    await nextTick()
    expect(formData.port).toBe(22)
    const kept = reactive({ dbBackupLocation: 'ftp', port: 2222 })
    mountForm(kept)
    expect(kept.port).toBe(2222)
  })

  it('writes field edits into the form model', async () => {
    const formData = { dbBackupLocation: 'ftp' }
    const w = mountForm(formData)
    const byId = (id) =>
      w.findAllComponents({ name: 'FlotoFormItem' }).find((c) => c.attributes('id') === id)
    byId('host-input').vm.$emit('update:modelValue', 'ftp.example')
    byId('username-input').vm.$emit('update:modelValue', 'bob')
    byId('number-of-backups-to-retain-input').vm.$emit('update:modelValue', 7)
    w.findComponent({ name: 'MRadioGroup' }).vm.$emit('update:modelValue', 'ftp')
    expect(formData).toMatchObject({
      host: 'ftp.example',
      username: 'bob',
      backupEntriesRetainCount: 7,
    })
  })

  it('Check access sends the server-shaped config', async () => {
    const w = mountForm({
      dbBackupLocation: 'local',
      enabled: true,
      localdbbackupFolderPath: '/b',
      backupEntriesRetainCount: 6,
    })
    await w.find('#check-access-btn').trigger('click')
    expect(api.check).toHaveBeenCalledWith(
      expect.objectContaining({
        disabled: false,
        dbBackupLocation: 'local',
        localdbbackupFolderPath: '/b',
        ftpConfiguration: expect.objectContaining({ port: null }),
      })
    )
  })

  it('Test connection coerces the port to a number for ftp', async () => {
    const w = mountForm({ dbBackupLocation: 'ftp', host: 'h', port: '2021', enabled: true })
    await w.find('#test-connection-input').trigger('click')
    expect(api.check.mock.calls[0][0].ftpConfiguration).toMatchObject({ host: 'h', port: 2021 })
  })
})

describe('DatabaseBackupSetting', () => {
  const FormStub = defineComponent({
    name: 'DatabaseBackupSettingForm',
    props: ['formData'],
    setup: () => () => h('div', { class: 'form' }),
  })
  const mountIt = (configData = { dbBackupLocation: 'ftp', host: 'h' }) => {
    const w = mountWithPlugins(DatabaseBackupSetting, {
      props: { configData },
      global: {
        stubs: {
          DatabaseBackupSettingForm: FormStub,
          FlotoDrawerForm: slotStub('FlotoDrawerForm', {
            slotProps: { actions: { submit: () => {}, hide: () => {}, processing: true } },
          }),
        },
      },
    })
    wrappers.push(w)
    return w
  }

  beforeEach(() => {
    vi.useFakeTimers()
    api.update = vi.fn()
  })

  it('hands a copy of the saved config to the form and opens after 400ms', async () => {
    const config = { dbBackupLocation: 'ftp', host: 'h' }
    const w = mountIt(config)
    await w.find('.stub-MButton').trigger('click')
    expect(w.vm.$.setupState.isDrawerOpen).toBe(false)
    vi.advanceTimersByTime(400)
    expect(w.vm.$.setupState.isDrawerOpen).toBe(true)
    const formData = w.findComponent(FormStub).props('formData')
    expect(formData).toEqual(config)
    expect(formData).not.toBe(config)
  })

  it('submit saves the settings, closes the drawer and asks the list to refresh', async () => {
    api.update.mockResolvedValue({})
    const w = mountIt()
    await w.find('.stub-MButton').trigger('click')
    vi.advanceTimersByTime(400)
    w.findComponent({ name: 'FlotoDrawerForm' }).vm.$emit('submit')
    expect(w.vm.$.setupState.processing).toBe(true)
    await flushPromises()
    expect(api.update).toHaveBeenCalledWith({ dbBackupLocation: 'ftp', host: 'h' })
    expect(w.vm.$.setupState.isDrawerOpen).toBe(false)
    expect(w.vm.$.setupState.processing).toBe(false)
    expect(w.emitted('refresh')).toHaveLength(1)
  })

  it('cancel closes the drawer without saving', async () => {
    const w = mountIt()
    await w.find('.stub-MButton').trigger('click')
    vi.advanceTimersByTime(400)
    w.findComponent({ name: 'FlotoDrawerForm' }).vm.$emit('cancel')
    await nextTick()
    expect(w.vm.$.setupState.isDrawerOpen).toBe(false)
    expect(api.update).not.toHaveBeenCalled()
  })

  it('shows the Update button as loading while the form is processing', () => {
    const w = mountIt()
    expect(w.find('#update-btn').attributes('loading')).toBe('true')
  })
})
