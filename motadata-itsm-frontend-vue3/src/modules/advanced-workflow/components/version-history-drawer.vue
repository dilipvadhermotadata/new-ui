<template>
  <FlotoAnchorLink :aria-label="__t('version_history')" @click="triggerConfiguration">
    <slot>
      <MTooltip placement="topLeft">
        <template #trigger>
          <MButton variant="neutral-lighter" class="mx-1" :shadow="false" shape="circle">
            <MIcon size="md" name="history" class="text-neutral-light" />
          </MButton>
        </template>
        {{ __t('version_history') }}
      </MTooltip>
    </slot>
    <FlotoDrawerForm width="40%" :open="isDrawerOpen" @cancel="cancelAction">
      <template #header>
        {{ __t('workflow_version_history') }}
      </template>
      <FlotoCrudContainer
        ref="crudContainerRef"
        :fetch-fn="fetchVersionHistory"
        :as-table="false"
        show-no-data
        scrollable
        :immediate="true"
      >
        <template #list-items="{ items }">
          <MRow :size="12">
            <MCol v-for="version in items" :key="version.id" class="mb-2" :size="12">
              <div class="bordered rounded-md p-3">
                <div class="flex flex-row items-start justify-between">
                  <span class="font-semibold text-base">
                    {{ tc('version') }} {{ version.version }}
                  </span>
                  <MTag
                    class="cursor-default"
                    :closable="false"
                    :style="getStyleForVersion(version)"
                  >
                    {{ tc(version.workflowVersionStatus) }}
                  </MTag>
                </div>
                <div class="text-xs text-neutral-light my-1 flex items-center">
                  <FlotoUserDrawer v-if="version.updatedBy" :user-id="version.updatedBy" disabled />
                  <span class="mx-1">•</span>
                  <span>{{ formatDateTime(version.updatedTime) }}</span>
                </div>
                <div class="mt-2 flex items-center">
                  <template
                    v-if="version.workflowVersionStatus === 'draft' && !(items.length === 1)"
                  >
                    <FlotoDeleteBtn
                      id="delete-btn"
                      :message="
                        t('confirm_delete_item', {
                          item: `${__t('workflow_version')}`,
                        })
                      "
                      @confirm="deleteVersion(version)"
                    >
                      <MIcon name="trash-alt" size="lg" class="mr-1" />
                      {{ t('delete') }}
                    </FlotoDeleteBtn>
                  </template>
                  <template v-else-if="version.workflowVersionStatus !== 'draft'">
                    <span
                      class="cursor-pointer mr-2 text-primary flex items-center"
                      @click="viewVersion(version)"
                    >
                      <MIcon name="eye" size="lg" class="mr-1" /> {{ t('view') }}
                    </span>
                    <span
                      class="cursor-pointer text-primary flex items-center"
                      @click="confirmRestore(version)"
                    >
                      <MIcon name="undo-alt" size="lg" class="mr-1" /> {{ t('restore') }}
                    </span>
                  </template>
                </div>
              </div>
            </MCol>
          </MRow>
        </template>
      </FlotoCrudContainer>
      <template #actions>
        <MButton id="cancel-btn" variant="default" @click="cancelAction">
          {{ t('cancel') }}
        </MButton>
      </template>
    </FlotoDrawerForm>
    <FlotoConfirmModal v-model="showRestoreConfirm" @confirm="handleRestoreConfirm">
      <template #icon>
        <MIcon name="undo-alt" class="w-full text-primary" size="2x" />
      </template>
      <template #message>
        {{ __t('confirm_restore_version') }}
      </template>
    </FlotoConfirmModal>
  </FlotoAnchorLink>
</template>

<script setup>
import { ref } from 'vue'
import { useI18n } from '@/composables/useI18n'
import { usePreferenceComputed } from '@/state/preference/helpers'
import { getTagStyleFromColor, colors } from '@utils/color'
import { formatDateTime } from '@utils/date'
import {
  getWorkflowHistoryByUuidApi,
  getWorkflowVersionByUuidAndVersionApi,
  restoreWorkflowVersionApi,
  deleteWorkflowVersionApi,
} from '../advanced-workflow-api'

defineOptions({ name: 'VersionHistoryDrawer' })

const props = defineProps({
  workflow: { type: Object, required: true },
})

const emit = defineEmits(['trigger', 'view-version', 'restore-version', 'delete-version'])

const { t, tc, __t } = useI18n()
const { theme } = usePreferenceComputed()

const isDrawerOpen = ref(false)
const showRestoreConfirm = ref(false)
const pendingRestoreVersion = ref(null)
const crudContainerRef = ref(null)

function fetchVersionHistory(limit, offset) {
  return getWorkflowHistoryByUuidApi(props.workflow.moduleName, props.workflow.uuid, limit, offset)
}

function cancelAction() {
  isDrawerOpen.value = false
}

function triggerConfiguration() {
  emit('trigger')
  setTimeout(() => {
    isDrawerOpen.value = true
  }, 400)
}

function viewVersion(data) {
  getWorkflowVersionByUuidAndVersionApi(
    props.workflow.moduleName,
    props.workflow.uuid,
    data.version
  ).then((res) => {
    emit('view-version', res)
    isDrawerOpen.value = false
  })
}

function confirmRestore(version) {
  pendingRestoreVersion.value = version
  showRestoreConfirm.value = true
}

function handleRestoreConfirm() {
  if (!pendingRestoreVersion.value) return
  showRestoreConfirm.value = false
  restoreWorkflowVersionApi(props.workflow, pendingRestoreVersion.value.version).then((res) => {
    emit('restore-version', res)
    isDrawerOpen.value = false
    pendingRestoreVersion.value = null
  })
}

function deleteVersion(version) {
  deleteWorkflowVersionApi(props.workflow.moduleName, props.workflow.uuid, version.version).then(
    () => {
      emit('delete-version', version)
      isDrawerOpen.value = false
    }
  )
}

function getColorByStatus(status) {
  switch (status) {
    case 'published':
      return colors.success
    default:
      return colors['neutral-light']
  }
}

function getStyleForVersion(version) {
  const color = getColorByStatus(version.workflowVersionStatus)
  return getTagStyleFromColor(color, theme.value) || {}
}
</script>
