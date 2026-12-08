<template>
  <span>
    <MButton variant="default" class="mr-2" @click="handleTrigger">
      {{ tc('database_backup_setting', 2) }}
    </MButton>
    <FlotoDrawerForm :open="isDrawerOpen" @submit="handleUpdate" @cancel="handleCancel">
      <template #header>
        {{ tc('database_backup_settings') }}
      </template>
      <DatabaseBackupSettingForm :form-data="formData" />
      <template #actions="{ submit, hide, processing: formProcessing }">
        <MButton id="update-btn" :loading="processing || formProcessing" @click="submit">
          {{ t('update') }}
        </MButton>
        <MButton id="cancel-btn" variant="default" @click="hide">
          {{ t('cancel') }}
        </MButton>
      </template>
    </FlotoDrawerForm>
  </span>
</template>

<script setup>
import { ref } from 'vue'
import CloneDeep from 'lodash/cloneDeep'
import { useI18n } from '@/composables/useI18n'
import { updateDatabaseBackupScheduleApi } from '../api/database-backup-api'
import DatabaseBackupSettingForm from './database-backup-setting-form.vue'

defineOptions({ name: 'DatabaseBackupSetting' })

const props = defineProps({
  configData: { type: Object, required: true },
})

const emit = defineEmits(['refresh'])

const { t, tc } = useI18n()

const formData = ref({})
const isDrawerOpen = ref(false)
const processing = ref(false)

function getDatabaseBackup() {
  formData.value = CloneDeep(props.configData)
}

function handleCancel() {
  isDrawerOpen.value = false
}

function handleUpdate() {
  processing.value = true
  return updateDatabaseBackupScheduleApi(formData.value)
    .then(() => {
      isDrawerOpen.value = false
      emit('refresh')
    })
    .finally(() => {
      processing.value = false
    })
}

function handleTrigger() {
  getDatabaseBackup()
  setTimeout(() => {
    isDrawerOpen.value = true
  }, 400)
}
</script>
