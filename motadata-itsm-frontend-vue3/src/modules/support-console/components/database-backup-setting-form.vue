<template>
  <MRow :gutter="0">
    <MCol :lg="12" :sm="12" auto-size>
      <MRow>
        <MCol :size="6">
          <FlotoFormItem
            id="databse-backup-path"
            :model-value="formData.dbBackupLocation"
            rules="required"
            :label="tc('database_backup_path')"
          >
            <MRadioGroup v-model="formData.dbBackupLocation" :options="databaseBackupPathOptions" />
          </FlotoFormItem>
        </MCol>
      </MRow>
      <MRow v-if="formData.dbBackupLocation === 'local'">
        <MCol :size="6">
          <FlotoFormItem
            id="folder-path-input"
            v-model="formData.localdbbackupFolderPath"
            rules="required"
            :placeholder="tc('folder_path')"
            :label="tc('folder_path')"
          />
        </MCol>
        <MCol :size="6">
          <MButton id="check-access-btn" class="ml-2 mt-6" @click="checkAccess">
            {{ tc('check_access') }}
          </MButton>
        </MCol>
      </MRow>
      <MRow v-if="formData.dbBackupLocation === 'ftp'">
        <MCol :size="6">
          <FlotoFormItem
            id="host-input"
            v-model="formData.host"
            :placeholder="tc('ip_or_host')"
            :label="tc('ip_or_host')"
            rules="required"
          />
        </MCol>
        <MCol :size="6">
          <FlotoFormItem
            id="port-input"
            v-model="formData.port"
            type="number"
            :precision="0"
            :placeholder="tc('port')"
            :label="tc('port')"
            rules="required|numeric|min_value:1|max_value:65535|nonzero"
          />
        </MCol>
        <MCol :size="6">
          <FlotoFormItem
            id="username-input"
            v-model="formData.username"
            :placeholder="tc('username')"
            :label="tc('username')"
            rules="short_text|required"
          />
        </MCol>
        <MCol :size="6">
          <PasswordInput
            id="password-input"
            v-model="formData.password"
            rules="required"
            :label="tc('password')"
            :enabled-encryption="false"
            :placeholder="tc('password')"
          />
        </MCol>
        <MCol :size="6">
          <FlotoFormItem
            id="folder-path-input"
            v-model="formData.backupFoldetPath"
            rules="required"
            :placeholder="tc('folder_path')"
            :label="tc('folder_path')"
          />
        </MCol>
        <MCol :size="6">
          <MButton id="test-connection-input" class="mb-2" @click="checkAccess">
            {{ tc('test_connection') }}
          </MButton>
        </MCol>
      </MRow>
      <MRow>
        <MCol :size="6">
          <FlotoFormItem
            id="number-of-backups-to-retain-input"
            v-model="formData.backupEntriesRetainCount"
            type="number"
            :precision="0"
            :placeholder="tc('number_of_backups_to_retain')"
            :label="tc('number_of_backups_to_retain')"
            rules="min_value:5|max_value:99|nonzero"
          />
        </MCol>
      </MRow>
    </MCol>
  </MRow>
</template>

<script setup>
import { ref, watch } from 'vue'
import { useI18n } from '@/composables/useI18n'
import PasswordInput from '@components/password-input.vue'
import { databaseBackupPathOptions as getBackupPathOptions } from '../helpers/option-map'
import {
  checkPathAccessApi,
  transformDatabaseBackupConfigForServer,
} from '../api/database-backup-api'

defineOptions({ name: 'DatabaseBackupSettingForm' })

const props = defineProps({
  formData: { type: Object, required: true },
})

const { tc } = useI18n()

const databaseBackupPathOptions = getBackupPathOptions()
const defaultPort = ref(22)

watch(
  () => props.formData.dbBackupLocation,
  (value) => {
    if (value === 'ftp' && !props.formData.port) {
      props.formData.port = defaultPort.value
    }
  },
  { immediate: true }
)

function checkAccess() {
  const serverData = transformDatabaseBackupConfigForServer(props.formData)
  return checkPathAccessApi(serverData)
}
</script>
