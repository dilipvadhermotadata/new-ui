<template>
  <!-- <FlotoFixedView> -->
  <FlotoContentLoader :loading="loading">
    <MRow>
      <MCol :size="8">
        <FlotoForm layout="vertical" @submit="handleSubmit">
          <MSwitch v-model="formData.autoAddEndpointScope" size="small" class="!mr-2" />
          <span class="font-medium">{{ __t('enable_auto_add_endpoint_scope') }}</span>
          <FlotoFormItem v-if="formData.autoAddEndpointScope" class="mt-4">
            <QualificationList
              :key="`endpoint-${formData.autoAddEndpointScopeQual.groups.length}`"
              ref="endpointQualificationListRef"
              v-model="formData.autoAddEndpointScopeQual"
              :module-name="Constants.AGENT"
              :qualification-options="endpointQualificationOptions"
            />
          </FlotoFormItem>

          <FlotoFormItem
            v-if="formData.autoAddEndpointScope"
            id="notify-to-picker"
            :label="__t('notify_to')"
            style="width: 60%"
          >
            <FlotoTechnicianPicker v-model="formData.notifyTechnicianIds" as-input multiple />
          </FlotoFormItem>

          <template #submit>
            <div class="flex justify-end pb-4">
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
  <!-- </FlotoFixedView> -->
</template>

<script setup>
import { ref, reactive, computed } from 'vue'
import Constants from '@/constants'
import { useI18n } from '@/composables/useI18n'
import { useModules } from '@/composables/useModules'
import QualificationList from '@/components/qualification/qualification-list.vue'
import {
  getEndpointSettingsApi,
  updateEndpointSettingsApi,
  getEndpointScopeQualificationSupportedDataApi,
} from '../api/discovery-agents-api'

defineOptions({ name: 'EndpointScopePolicy' })

const { t, __t } = useI18n()
const { getModuleRoute } = useModules()

const endpointQualificationListRef = ref(null)

const loading = ref(true)
const processing = ref(false)
const formData = reactive({
  autoAddEndpointScope: true,
  notifyTechnicianIds: [],
  autoAddEndpointScopeQual: {
    groups: [],
    operators: [],
    qualType: 'batchQual',
  },
})
const allQualificationOptions = ref([])

const endpointQualificationOptions = computed(() => {
  if (!allQualificationOptions.value || !allQualificationOptions.value.length) {
    return []
  }
  return allQualificationOptions.value
})

Promise.all([getEndpointSettingsApi(), getEndpointScopeQualificationSupportedDataApi()])
  .then(([settings, qualOptions]) => {
    allQualificationOptions.value = qualOptions || []
    if (settings) {
      formData.autoAddEndpointScope = settings.autoAddEndpointScope ?? true
      formData.notifyTechnicianIds = settings.notifyTechnicianIds || []
      formData.autoAddEndpointScopeQual = settings.autoAddEndpointScopeQual || {
        groups: [],
        operators: [],
        qualType: 'batchQual',
      }
    }
  })
  .catch(() => {
    allQualificationOptions.value = []
  })
  .finally(() => {
    loading.value = false
  })

function handleSubmit() {
  processing.value = true
  updateEndpointSettingsApi({ ...formData })
    .then((data) => {
      if (data) {
        Object.assign(formData, data)
      }
    })
    .finally(() => {
      processing.value = false
    })
}
</script>
