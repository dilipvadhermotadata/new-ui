<template>
  <FlotoCrudContainer
    ref="listRef"
    as-table
    scrollable
    :fetch-fn="getDatabaseBackup"
    :delete-fn="deleteDatabaseBackup"
    :columns="tableColumns"
    prepend-new-item
    :use-padding="false"
    class="flex-1 min-h-full"
  >
    <template v-slot:add-controls="{ refreshList }">
      <MRow class="mb-4" :gutter="0">
        <MCol :size="12" class="!flex justify-end">
          <div style="display: inline-flex">
            <MTooltip>
              <template #trigger>
                <MButton
                  class="mr-1"
                  variant="neutral-lighter"
                  shape="circle"
                  :shadow="false"
                  @click="refreshList"
                >
                  <MIcon name="sync" size="md" />
                </MButton>
              </template>
              {{ t('refresh') }}
            </MTooltip>
            <MButton class="ml-1" variant="primary" @click="backupNow">
              {{ t('backup_now') }}
            </MButton>
            <DatabaseBackupSchedule
              v-if="configData"
              class="ml-1"
              :config-data="configData"
              @refresh="refreshList"
            />
            <DatabaseBackupSetting
              v-if="configData"
              class="ml-1"
              :config-data="configData"
              @refresh="refreshList"
            />
          </div>
        </MCol>
      </MRow>
    </template>
    <template v-slot:form><span /></template>
    <template v-slot:actions="{ item, remove }">
      <td class="text-ellipsis">
        <FlotoDownloadLink
          :file-name="item.dbBackupFileName"
          :url="`download/dbbackup/${item.dbBackupFileName}`"
        >
          <template v-slot:trigger="{ downloading }">
            <MButton size="small" variant="default" class="mr-2" :loading="downloading">
              {{ t('download_backup') }}
            </MButton>
          </template>
        </FlotoDownloadLink>
        <FlotoDeleteBtn
          only-icon
          size="lg"
          :message="t('confirm_delete_item', { item: tc('database_backup') })"
          @confirm="remove"
        />
      </td>
    </template>
    <template v-slot:dbBackupDate="{ item }">
      <td class="resource-link">
        {{ datetime(item.dbBackupDate) }}
      </td>
    </template>
    <template v-slot:dbBackupSize="{ item }">
      <td class="resource-link">
        {{ bytes(item.dbBackupSize, 'mb') }}
      </td>
    </template>
  </FlotoCrudContainer>
</template>

<script setup>
import { ref } from 'vue'
import { useI18n } from '@/composables/useI18n'
import datetime from '@/filters/datetime'
import bytes from '@/filters/bytes'
import {
  getDatabaseBackupApi,
  backupNowApi,
  deleteDatabaseBackupApi,
} from '../api/database-backup-api'
import DatabaseBackupSchedule from './database-backup-schedule.vue'
import DatabaseBackupSetting from './database-backup-setting.vue'

defineOptions({ name: 'DatabaseBackupList' })

const { t, tc, __t } = useI18n()

// Template ref
const listRef = ref(null)

// Reactive data
const configData = ref({
  dbBackupLocation: 'local',
  backupEntriesRetainCount: 10,
})

const tableColumns = ref([
  {
    name: __t('file_name'),
    key: 'dbBackupFileName',
  },
  {
    name: __t('file_path'),
    key: 'dbBackupFolderPath',
  },
  {
    name: __t('backup_taken'),
    key: 'dbBackupDate',
  },
  {
    name: __t('backup_size'),
    key: 'dbBackupSize',
  },
  {
    name: tc('action', 2),
    key: 'actions',
    width: '250px',
  },
])

// Methods
function refresh() {
  listRef.value?.refresh()
}

function getDatabaseBackup() {
  return getDatabaseBackupApi().then((data) => {
    configData.value = data.configData
    return {
      items: data.items,
      total: data.total,
    }
  })
}

function backupNow() {
  backupNowApi().then(() => {
    refresh()
  })
}

function deleteDatabaseBackup(item) {
  return deleteDatabaseBackupApi(item.dbBackupFileName)
}
</script>
