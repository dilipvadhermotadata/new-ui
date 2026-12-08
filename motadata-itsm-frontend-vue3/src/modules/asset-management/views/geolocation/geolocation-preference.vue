<template>
  <FlotoContentLoader :loading="loading">
    <MRow>
      <MCol :size="6">
        <FlotoForm layout="vertical" @submit="handleSubmit">
          <MRow>
            <MCol :size="6">
              <FlotoFormItem
                id="enable-geolocation-and-tracking"
                :label="tc('enable_geolocation_and_tracking')"
              >
                <MSwitch v-model="formData.enableGeoLocation" size="small" />
              </FlotoFormItem>
            </MCol>
          </MRow>
          <MDivider />
          <template #submit>
            <div class="flex justify-end mb-2">
              <MButton id="update-btn" type="submit" :loading="processing">
                {{ t('update') }}
              </MButton>
              <FlotoLink id="cancel-btn" :to="getModuleRoute('admin')" as-button variant="default">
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
import { ref } from 'vue'
import { useI18n } from '@/composables/useI18n'
import { useModules } from '@/composables/useModules'
import {
  getGeolocationPreferencesApi,
  updateGeolocationPreferencesApi,
} from '../../api/geolocation-api.js'

defineOptions({ name: 'GeolocationPreference' })

const { t, tc } = useI18n()
const { getModuleRoute } = useModules()

const loading = ref(true)
const processing = ref(false)
const formData = ref({})

getGeolocationPreferencesApi().then((data) => {
  formData.value = { ...data }
  loading.value = false
})

const handleSubmit = () => {
  processing.value = true
  updateGeolocationPreferencesApi(formData.value)
    .then((data) => {
      formData.value = { ...data }
    })
    .finally(() => (processing.value = false))
}
</script>
