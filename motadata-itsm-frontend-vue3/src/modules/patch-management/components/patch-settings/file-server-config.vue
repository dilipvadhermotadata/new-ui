<template>
  <FlotoContentLoader :loading="loading">
    <MRow>
      <MCol :size="4">
        <FlotoForm layout="vertical" @submit="handleSubmit">
          <FlotoFormItem :label="tc('remove_superseded_patches')">
            <MSwitch
              id="remove-superseded-patch"
              :checked="formData.removeSupersededPatches"
              size="small"
              @change="(val) => (formData.removeSupersededPatches = val)"
            />
          </FlotoFormItem>
          <FlotoFormItem :label="tc('remove_older_patches')">
            <MSwitch
              id="remove-older-patch"
              :checked="formData.removeOldPatches"
              size="small"
              @change="(val) => (formData.removeOldPatches = val)"
            />
          </FlotoFormItem>
          <FlotoFormItem
            v-if="formData.removeOldPatches"
            id="older-release-months-input"
            v-model="formData.patchAge"
            :label="tc('older_release_months')"
            rules="min_value:3|max_value:24|nonzero"
            type="number"
            :precision="0"
            style="width: 80%"
          />
          <FlotoFormItem :label="__t('notify_on_space_over_utilization')">
            <MSwitch
              id="notify-on-space-over-utilization"
              :checked="formData.notifyOnSizeExceed"
              size="small"
              @change="(val) => (formData.notifyOnSizeExceed = val)"
            />
          </FlotoFormItem>
          <FlotoFormItem
            v-if="formData.notifyOnSizeExceed"
            :model-value="formData.maxSize"
            :label="__t('threshold_size')"
            rules="min_value:1|nonzero"
            style="width: 80%"
          >
            <MInputNumber id="threshold-size-input" v-model="formData.maxSize" :precision="0" />
          </FlotoFormItem>
          <FlotoFormItem
            v-if="formData.notifyOnSizeExceed"
            id="notify-to-input"
            :label="__t('notify_to')"
            style="width: 80%"
          >
            <FlotoTechnicianPicker v-model="formData.notifyTechnicianIds" as-input multiple />
          </FlotoFormItem>
          <MDivider />
          <template v-slot:submit>
            <div class="flex justify-end">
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
import {
  getStorageConfigApi,
  updateStorageConfigApi,
} from '@modules/patch-management/patch-management-api'
import { FILESERVER_HOST_SUFFIX } from '@modules/patch-management/helpers/utils'

defineOptions({ name: 'FileServerConfiguration' })

const { t, tc, __t } = useI18n()
const { getModuleRoute } = useModules()

const fileserverHostSuffix = FILESERVER_HOST_SUFFIX
const loading = ref(true)
const processing = ref(false)
const formData = reactive({})
const isProcessRunning = ref(false)

function getStorageConfig() {
  getStorageConfigApi().then((data) => {
    Object.assign(formData, data)
    loading.value = false
  })
}

function handleSubmit() {
  processing.value = true
  updateStorageConfigApi(formData)
    .then((data) => {
      Object.assign(formData, data)
      getStorageConfig()
    })
    .finally(() => (processing.value = false))
}

// created
getStorageConfig()
</script>
