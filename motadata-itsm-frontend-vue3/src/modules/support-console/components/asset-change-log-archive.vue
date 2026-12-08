<template>
  <FlotoContentLoader :loading="loading">
    <MRow>
      <MCol :size="8">
        <span>
          <FlotoAnchorLink :aria-label="t('edit')" @click="trigger">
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
          </FlotoAnchorLink>
          <FlotoDrawerForm
            :open="isDrawerOpen"
            width="60%"
            @cancel="cancelAction"
            @submit="handleSubmit"
          >
            <template #header>
              {{ t('edit_change_log') }}
            </template>
            <AssetChangeLogForm :form-data="formData" :support-data="supportData" />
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
        <AssetChangeLogItem :change-log-archive="changeLog" />
      </MCol>
    </MRow>
  </FlotoContentLoader>
</template>

<script setup>
import { ref, onMounted } from 'vue'
import { useI18n } from '@/composables/useI18n'
import Constants from '@constants'
import AssetChangeLogItem from './asset-change-log-item.vue'
import AssetChangeLogForm from './asset-change-log-form.vue'
import {
  updateAssetChangeLogArchiveApi,
  getAssetChangeLogArchiveApi,
} from '../api/data-archive-api'
import { getSupportDataApi } from '@modules/workflow/workflow-api'

defineOptions({ name: 'AssetChangeLogArchive' })

const { t } = useI18n()

const formData = ref({})
const changeLog = ref({})
const isDrawerOpen = ref(false)
const loading = ref(true)
const supportData = ref({})
const processing = ref(false)

const getSupportData = () => {
  return getSupportDataApi(Constants.ASSET_HARDWARE).then((data) => {
    supportData.value = Object.freeze(data)
  })
}

const trigger = () => {
  setTimeout(() => {
    isDrawerOpen.value = true
  }, 400)
}

const cancelAction = () => {
  isDrawerOpen.value = false
  formData.value = { ...changeLog.value }
}

const handleSubmit = () => {
  processing.value = true
  return updateAssetChangeLogArchiveApi(formData.value)
    .then((data) => {
      isDrawerOpen.value = false
      changeLog.value = { ...data }
      formData.value = { ...data }
    })
    .finally(() => (processing.value = false))
}

onMounted(() => {
  getSupportData().then(() => {
    getAssetChangeLogArchiveApi().then((data) => {
      changeLog.value = { ...data }
      formData.value = { ...data }
      loading.value = false
    })
  })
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
