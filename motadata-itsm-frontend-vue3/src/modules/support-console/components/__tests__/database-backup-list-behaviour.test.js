import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest'
import { defineComponent, h } from 'vue'
import { flushPromises } from '@vue/test-utils'

const { api } = vi.hoisted(() => ({ api: { get: null, now: null, del: null } }))

vi.mock('@utils/get-module-translator', () => ({
  getRootTranslator: vi.fn(() => (k) => k),
  getRootPluaralTranslator: vi.fn(() => (k) => k),
  getModuleTranslator: vi.fn(() => (k) => k),
  getModulePluaralTranslator: vi.fn(() => (k) => k),
}))
vi.mock('@/composables/useI18n', () => ({
  useI18n: () => ({ t: (k) => k, tc: (k) => k, __t: (k) => k, __tc: (k) => k }),
}))
vi.mock('../../api/database-backup-api', () => ({
  getDatabaseBackupApi: (...a) => api.get(...a),
  backupNowApi: (...a) => api.now(...a),
  deleteDatabaseBackupApi: (...a) => api.del(...a),
}))
vi.mock('@/filters/datetime', () => ({ default: (v) => `dt(${v})` }))
vi.mock('@/filters/bytes', () => ({ default: (v, u) => `${v}${u}` }))

import { mountWithPlugins } from '@/tests/helpers/mount-helper'
import { slotStub } from '@tests/helpers/slot-stub'
import { fetchingCrudStub } from '@tests/helpers/fetching-crud'
import DatabaseBackupList from '../database-backup-list.vue'

const child = (name) =>
  defineComponent({
    name,
    props: ['configData'],
    emits: ['refresh'],
    setup: (p) => () => h('div', { class: name }, p.configData.dbBackupLocation),
  })

const wrappers = []
afterEach(() => wrappers.splice(0).forEach((w) => w.unmount()))

async function mountIt() {
  const crud = fetchingCrudStub()
  const w = mountWithPlugins(DatabaseBackupList, {
    global: {
      stubs: {
        FlotoCrudContainer: crud.stub,
        MTooltip: slotStub('MTooltip'),
        FlotoDownloadLink: defineComponent({
          name: 'FlotoDownloadLink',
          props: ['fileName', 'url'],
          setup:
            (p, { slots }) =>
            () =>
              h('div', { class: 'dl', 'data-url': p.url, 'data-file': p.fileName }, [
                slots.trigger({ downloading: true }),
              ]),
        }),
        DatabaseBackupSchedule: child('DatabaseBackupSchedule'),
        DatabaseBackupSetting: child('DatabaseBackupSetting'),
      },
    },
  })
  wrappers.push(w)
  await flushPromises()
  return { w, crud }
}

describe('DatabaseBackupList', () => {
  beforeEach(() => {
    api.get = vi.fn().mockResolvedValue({
      items: [
        { dbBackupFileName: 'a.gz', dbBackupDate: 111, dbBackupSize: 4 },
        { dbBackupFileName: 'b.gz', dbBackupDate: 222, dbBackupSize: 8 },
      ],
      total: 2,
      configData: { dbBackupLocation: 'ftp', backupEntriesRetainCount: 3 },
    })
    api.now = vi.fn().mockResolvedValue({})
    api.del = vi.fn().mockResolvedValue({})
  })

  it('formats the backup date and size per row', async () => {
    const { w } = await mountIt()
    expect(w.find('[data-row="0"] [data-col="dbBackupDate"]').text()).toBe('dt(111)')
    expect(w.find('[data-row="1"] [data-col="dbBackupSize"]').text()).toBe('8mb')
  })

  it('passes server config to schedule and setting after the first fetch', async () => {
    const { w } = await mountIt()
    expect(w.find('.DatabaseBackupSchedule').text()).toBe('ftp')
    expect(w.find('.DatabaseBackupSetting').text()).toBe('ftp')
  })

  it('links each row to its download url and shows the download label', async () => {
    const { w } = await mountIt()
    const links = w.findAll('.dl')
    expect(links.map((l) => l.attributes('data-url'))).toEqual([
      'download/dbbackup/a.gz',
      'download/dbbackup/b.gz',
    ])
    expect(links[0].attributes('data-file')).toBe('a.gz')
    expect(links[0].text()).toBe('download_backup')
  })

  it('deletes the row backup by file name', async () => {
    const { w } = await mountIt()
    w.findAllComponents({ name: 'FlotoDeleteBtn' })[1].vm.$emit('confirm')
    expect(api.del).toHaveBeenCalledWith('b.gz')
  })

  it('refresh button reloads the list', async () => {
    const { w, crud } = await mountIt()
    await w.find('[data-slot="trigger"] .stub-MButton').trigger('click')
    expect(crud.refresh).toHaveBeenCalledTimes(1)
  })

  it('Backup now triggers a backup and then refreshes', async () => {
    const { w, crud } = await mountIt()
    const btn = w.findAll('.stub-MButton').find((b) => b.text() === 'backup_now')
    await btn.trigger('click')
    expect(api.now).toHaveBeenCalledTimes(1)
    await flushPromises()
    expect(crud.refresh).toHaveBeenCalledTimes(1)
  })

  it('refreshes when the schedule or setting drawer saves', async () => {
    const { w, crud } = await mountIt()
    w.findComponent({ name: 'DatabaseBackupSchedule' }).vm.$emit('refresh')
    w.findComponent({ name: 'DatabaseBackupSetting' }).vm.$emit('refresh')
    expect(crud.refresh).toHaveBeenCalledTimes(2)
  })

  it('refresh() tolerates an unmounted list ref', async () => {
    const { w } = await mountIt()
    w.vm.$.setupState.listRef = null
    expect(() => w.vm.$.setupState.refresh()).not.toThrow()
  })
})
