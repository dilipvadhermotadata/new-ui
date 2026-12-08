<template>
  <FlotoContentLoader :loading="loading">
    <MRow>
      <MCol :size="8">
        <span>
          <a @click="trigger">
            <div class="trigger-container">
              <slot>
                <MTooltip>
                  <template #trigger>
                    <MIcon id="edit-icon" name="pencil" size="lg" class="text-light" />
                  </template>
                  {{ t('edit') }}
                </MTooltip>
              </slot>
            </div>
          </a>
          <FlotoDrawerForm
            :open="isDrawerOpen"
            width="60%"
            @cancel="cancelAction"
            @submit="handleSubmit"
          >
            <template #header>
              {{ t('edit_rdp_event_data_cleanup') }}
            </template>
            <CleanRdpRecordingForm :form-data="formData" />
            <template #actions="{ submit, hide }">
              <MButton id="save-btn" :loading="processing" @click="submit">
                {{ t('save') }}
              </MButton>
              <MButton id="cancel-btn" variant="default" @click="hide">
                {{ t('cancel') }}
              </MButton>
            </template>
          </FlotoDrawerForm>
        </span>
        <CleanRdpRecordingItem :clean-rdp-recording-data="cleanRdpRecordingData" />
      </MCol>
    </MRow>
  </FlotoContentLoader>
</template>

<script setup>
import { ref, onMounted } from 'vue'
import { useI18n } from '@/composables/useI18n'
import CleanRdpRecordingItem from './clean-rdp-recording-item.vue'
import CleanRdpRecordingForm from './clean-rdp-recording-form.vue'
import {
  getRdpConfigurationApi,
  updateRdpConfigurationApi,
} from '../../asset-management/api/rdp-configuration-api'

defineOptions({ name: 'CleanRdpRecording' })

const emit = defineEmits(['updated'])

const { t } = useI18n()

const formData = ref({})
const cleanRdpRecordingData = ref({})
const isDrawerOpen = ref(false)
const loading = ref(true)
const processing = ref(false)

const getRdpEventCleanupData = () => {
  getRdpConfigurationApi().then((data) => {
    cleanRdpRecordingData.value = { ...data }
    formData.value = { ...data }
    loading.value = false
  })
}

const trigger = () => {
  setTimeout(() => {
    isDrawerOpen.value = true
  }, 400)
}

const cancelAction = () => {
  isDrawerOpen.value = false
  formData.value = { ...cleanRdpRecordingData.value }
}

const handleSubmit = () => {
  processing.value = true
  return updateRdpConfigurationApi(formData.value)
    .then((data) => {
      isDrawerOpen.value = false
      cleanRdpRecordingData.value = { ...data }
      formData.value = { ...data }
    })
    .finally(() => {
      processing.value = false
      emit('updated')
    })
}

onMounted(() => {
  getRdpEventCleanupData()
})
</script>

<style lang="less" scoped>
.trigger-container {
  position: absolute;
  top: 4px;
  right: 22px;
  z-index: 2;
}
</style>
