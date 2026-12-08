<template>
  <FlotoContentLoader :loading="loading">
    <MRow class="mb-4" :gutter="0">
      <MCol :md="4" :lg="4" :xxl="4" auto-size>
        <FlotoForm layout="vertical" @submit="handleSubmit">
          <FlotoFormItem
            id="log-level-picker"
            v-model="formData.level"
            :label="tc('log_level')"
            rules="required"
          >
            <FlotoDropdownPicker
              v-model="formData.level"
              :options="logLevelOptions()"
              :allow-clear="false"
              searchable
              as-input
            />
          </FlotoFormItem>
          <template #submit>
            <div class="flex justify-end">
              <MButton id="update-btn" type="submit">
                {{ t('update') }}
              </MButton>
              <FlotoLink id="cancel-btn" :to="adminRoute" as-button variant="default">
                {{ t('cancel') }}
              </FlotoLink>
            </div>
          </template>
        </FlotoForm>
      </MCol>
    </MRow>
  </FlotoContentLoader>
</template>

<script setup>
import { ref, computed, onMounted } from 'vue'
import { useModulesStore } from '@/state/modulesStore'
import { useI18n } from '@/composables/useI18n'
import { getLogInfoApi, updateLogInfoApi } from '../support-console-api'

defineOptions({
  name: 'LogDownloadConfig',
})

// Composables
const modulesStore = useModulesStore()
const { t, tc } = useI18n()

// Reactive data
const loading = ref(true)
const formData = ref({})

// Computed properties
const adminRoute = computed(() => modulesStore.getModuleRoute('admin'))

// Log level options
const logLevelOptions = () => [
  { text: 'TRACE', key: 'TRACE' },
  { text: 'DEBUG', key: 'DEBUG' },
  { text: 'INFO', key: 'INFO' },
  { text: 'ERROR', key: 'ERROR' },
]

// Methods
const getData = async () => {
  try {
    const data = await getLogInfoApi()
    formData.value = data
    loading.value = false
  } catch (error) {
    console.error('Error fetching log info:', error)
    loading.value = false
  }
}

const handleSubmit = async () => {
  try {
    await updateLogInfoApi(formData.value)
    await getData()
  } catch (error) {
    console.error('Error updating log info:', error)
  }
}

// Lifecycle
onMounted(() => {
  getData()
})
</script>
