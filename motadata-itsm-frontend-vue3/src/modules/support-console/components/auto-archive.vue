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
                    <MButton
                      variant="transparent"
                      class="small-icon-button"
                      :aria-label="t('edit')"
                    >
                      <MIcon name="pencil" size="lg" />
                    </MButton>
                  </template>
                  {{ t('edit') }}
                </MTooltip>
              </slot>
            </div>
          </FlotoAnchorLink>
          <FlotoDrawerForm
            :open="isDrawerOpen"
            @cancel="cancelAction"
            @submit="handleRequestArchive"
          >
            <template #header>
              {{ t('edit_value_archive', { value: tc(moduleName) }) }}
            </template>
            <AutoArchiveForm
              :form-data="formData"
              :reset-form="resetForm"
              :status-options="statusOptions"
              :module-name="moduleName"
            />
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
      </MCol>
      <MCol :size="8">
        <AutoArchiveItem
          :request-archive="requestArchive"
          :status-options="statusOptions"
          :module-name="moduleName"
        />
      </MCol>
    </MRow>
  </FlotoContentLoader>
</template>

<script setup>
import { ref, computed, watch } from 'vue'
import { useI18n } from '@/composables/useI18n'
import Constants from '@constants'
import { useLicenseComputed } from '@/state/license/helpers'
import { useStatusComputed, useStatusMethods } from '@/state/status/helpers'
import AutoArchiveItem from './auto-archive-item.vue'
import AutoArchiveForm from './auto-archive-form.vue'
import { updateAutoArchiveApi, getAutoArchiveApi } from '../api/data-archive-api'
import projectStatus from '@modules/project/helpers/status'

defineOptions({ name: 'AutoArchive' })

const props = defineProps({
  moduleName: { type: String, required: true },
})

const { t, tc } = useI18n()
const { availableModules } = useLicenseComputed()
const statusComputed = useStatusComputed()
const statusMethods = useStatusMethods()

const formData = ref({})
const requestArchive = ref({})
const isDrawerOpen = ref(false)
const loading = ref(true)
const processing = ref(false)

const getStatusAdditionalOptions = computed(() => {
  if (props.moduleName === Constants.PROJECT) {
    return [
      {
        id: 'any',
        key: 'any',
        text: tc('any'),
        color: '#099DD9',
      },
    ]
  }
  return [
    {
      id: -1,
      value: -1,
      key: -1,
      label: t('any'),
      name: t('any'),
      color: '#099DD9',
    },
  ]
})

const statusOptions = computed(() => {
  let closedStatus = []
  if (props.moduleName === Constants.PROJECT) {
    closedStatus = projectStatus().filter((i) => i.id === 'closed')
  } else {
    // Use reactive computed from useStatusComputed — mirrors Vue 2's `this[`${moduleName}FindStatus`]('closed')`
    const findStatusFn = statusComputed[`${props.moduleName}FindStatus`]
    if (findStatusFn) {
      const found = findStatusFn.value('closed')
      if (found) {
        closedStatus = [found]
      }
    }
  }
  return getStatusAdditionalOptions.value.concat(closedStatus)
})

const getAutoArchive = (moduleName) => {
  if (moduleName !== Constants.PROJECT) {
    statusMethods.fetch(moduleName)
  }
  getAutoArchiveApi(moduleName).then((data) => {
    formData.value = { ...data }
    requestArchive.value = { ...data }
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
  formData.value = { ...requestArchive.value }
}

const resetForm = (data) => {
  formData.value = { ...data }
}

const handleRequestArchive = () => {
  processing.value = true
  return updateAutoArchiveApi(formData.value)
    .then((data) => {
      isDrawerOpen.value = false
      requestArchive.value = { ...data }
      formData.value = { ...data }
    })
    .finally(() => {
      processing.value = false
    })
}

watch(
  () => props.moduleName,
  (newVal, prevVal) => {
    if (newVal !== prevVal && (availableModules.value || []).indexOf(newVal) >= 0) {
      getAutoArchive(newVal)
    }
  },
  { immediate: true }
)
</script>

<style scoped>
.trigger-container {
  position: absolute;
  top: 4px;
  right: 22px;
  z-index: 2;
}
</style>
