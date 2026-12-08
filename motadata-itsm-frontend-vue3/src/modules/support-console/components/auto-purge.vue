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
          <FlotoDrawerForm :open="isDrawerOpen" @cancel="cancelAction" @submit="handleRequestPurge">
            <template #header>
              {{ t('edit_value_auto_purging_rules', { value: tc(moduleName) }) }}
            </template>
            <AutoPurgeForm :form-data="formData" />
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
        <AutoPurgeItem :request-purge="requestPurge" />
      </MCol>
    </MRow>
  </FlotoContentLoader>
</template>

<script setup>
import { ref, computed, watch } from 'vue'
import { useI18n } from '@/composables/useI18n'
import Constants from '@constants'
import { useLicenseComputed } from '@/state/license/helpers'
import AutoPurgeItem from './auto-purge-item.vue'
import AutoPurgeForm from './auto-purge-form.vue'
import { updateAutoPurgeApi, getAutoPurgeApi } from '../api/data-archive-api'

defineOptions({ name: 'AutoPurge' })

const props = defineProps({
  moduleName: { type: String, required: true },
})

const { t, tc } = useI18n()
const { availableModules } = useLicenseComputed()

const formData = ref({})
const requestPurge = ref({})
const isDrawerOpen = ref(false)
const loading = ref(true)
const processing = ref(false)

const dataPurgeSupportedLicense = computed(() => {
  const modules = [...(availableModules.value || [])]
  if (modules.indexOf(Constants.REQUEST) >= 0) {
    if (modules.indexOf(Constants.EMAIL) === -1) {
      modules.push(Constants.EMAIL)
    }
    if (modules.indexOf(Constants.EMAIL_INCOMING_ADMIN_AUDIT) === -1) {
      modules.push(Constants.EMAIL_INCOMING_ADMIN_AUDIT)
    }
    if (modules.indexOf(Constants.EMAIL_OUTGOING_ADMIN_AUDIT) === -1) {
      modules.push(Constants.EMAIL_OUTGOING_ADMIN_AUDIT)
    }
  }
  return modules
})

const getAutoPurge = (moduleName) => {
  getAutoPurgeApi(moduleName).then((data) => {
    requestPurge.value = { ...data }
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
  formData.value = { ...requestPurge.value }
}

const handleRequestPurge = () => {
  processing.value = true
  return updateAutoPurgeApi(formData.value)
    .then((data) => {
      isDrawerOpen.value = false
      requestPurge.value = { ...data }
      formData.value = { ...data }
    })
    .finally(() => (processing.value = false))
}

watch(
  () => props.moduleName,
  (newVal, prevVal) => {
    if (newVal !== prevVal && dataPurgeSupportedLicense.value.indexOf(newVal) >= 0) {
      getAutoPurge(newVal)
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
