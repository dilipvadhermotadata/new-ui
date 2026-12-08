<template>
  <FlotoContentLoader :loading="loading" skeleton="form">
    <MRow :gutter="0" class="my-2">
      <MCol :size="6">
        <FlotoForm layout="vertical" @submit="handleSubmit">
          <MRow>
            <MCol>
              <FlotoFormItem
                id="allow-user-to-reopen-closed-task"
                class="switch-form-item"
                :validation-label="t('allow_user_to_reopen_closed_task')"
                :label="t('allow_user_to_reopen_closed_task')"
              >
                <MSwitch
                  :checked="formData.allowUserToReopenClosedTasks"
                  class="mr-2"
                  :size="switchSize"
                  @change="formData.allowUserToReopenClosedTasks = $event"
                />
              </FlotoFormItem>
            </MCol>
          </MRow>
          <MRow>
            <MCol>
              <FlotoFormItem
                id="allow-user-to-delete-task"
                class="switch-form-item"
                :validation-label="t('allow_user_to_delete_task')"
                :label="t('allow_user_to_delete_task')"
              >
                <MSwitch
                  :checked="formData.allowUserToDeleteTasks"
                  class="mr-2"
                  :size="switchSize"
                  @change="formData.allowUserToDeleteTasks = $event"
                />
              </FlotoFormItem>
            </MCol>
          </MRow>

          <MDivider />
          <template v-slot:submit>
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
import { ref, reactive } from 'vue'
import { useI18n } from '@/composables/useI18n'
import { useModules } from '@/composables/useModules'
import { usePreferenceMethods } from '@/state/preference/helpers'
import { getTenantPrefrencesApi, updateTenantPrefrencesApi } from '../tenant-prefrences-api'

defineOptions({ name: 'TaskPreferencesForm' })

const props = defineProps({
  availableFields: {
    type: Array,
    default() {
      return []
    },
  },
  type: { type: String, required: true },
})

const { t } = useI18n()
const { getModuleRoute } = useModules()
const { fetchTenantPreferences } = usePreferenceMethods()

const switchSize = 'small'
const loading = ref(true)
const processing = ref(false)
const formData = reactive({})

getTenantPrefrencesApi().then((data) => {
  Object.assign(formData, data)
  loading.value = false
})

function handleSubmit() {
  processing.value = true
  updateTenantPrefrencesApi(formData, props.type)
    .then((data) => {
      Object.assign(formData, data)
      fetchTenantPreferences()
    })
    .finally(() => (processing.value = false))
}
</script>
