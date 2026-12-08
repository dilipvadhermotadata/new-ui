<template>
  <div class="w-full p-12">
    <div class="mb-8 text-center">
      <h1 class="font-semibold text-neutral-darkest mb-1">
        {{ t('final_review_title') }}
      </h1>
      <h5 class="text-light m-0">
        {{ t('final_review_subtitle') }}
      </h5>
    </div>
    <MRow class="flex justify-center">
      <MCol :span="12">
        <div class="bg-white border border-neutral-lighter rounded-lg p-6 mb-6">
          <div
            v-for="section in statusSections"
            :key="section.key"
            class="flex items-start gap-3 mb-4"
          >
            <div class="flex-shrink-0 w-5 h-5 flex items-center justify-center mt-0.5">
              <MIcon
                :name="section.completed ? 'check-circle' : 'exclamation-triangle'"
                :class="section.completed ? 'text-success' : 'text-warning'"
              />
            </div>
            <div class="flex-1">
              <h4 class="text-sm font-semibold text-neutral-darkest m-0 mb-1">
                {{ t(section.completed ? section.successTitleKey : section.warningTitleKey) }}
              </h4>
              <p
                v-if="!section.completed && section.warningSubtitleKey"
                class="text-xs text-neutral-light m-0"
              >
                {{ t(section.warningSubtitleKey) }}
              </p>
            </div>
          </div>
        </div>
      </MCol>
    </MRow>
  </div>
</template>

<script setup>
import { computed } from 'vue'
import { useRouter } from 'vue-router'
import { useModulesStore } from '@state/modulesStore'

defineOptions({
  name: 'FinalReviewStep',
})

defineEmits(['back'])

const props = defineProps({
  brandingStatus: { type: String, default: 'pending' },
  emailStatus: { type: String, default: 'pending' },
  technicianStatus: { type: String, default: 'pending' },
})

import { useI18n } from '@/composables/useI18n'

const router = useRouter()
const modulesStore = useModulesStore()
const { t } = useI18n()

const normalizeStatus = (status) => {
  if (typeof status === 'string') {
    const normalized = status.trim().toLowerCase()
    if (['completed', 'skipped'].includes(normalized)) {
      return normalized
    }
  }
  return 'pending'
}

const statusSections = computed(() => [
  {
    key: 'branding',
    completed: normalizeStatus(props.brandingStatus) === 'completed',
    successTitleKey: 'branding_success_title',
    warningTitleKey: 'branding_warning_title',
    warningSubtitleKey: 'branding_warning_subtitle',
  },
  {
    key: 'email',
    completed: normalizeStatus(props.emailStatus) === 'completed',
    successTitleKey: 'email_success_title',
    warningTitleKey: 'email_warning_title',
    warningSubtitleKey: 'email_warning_subtitle',
  },
  {
    key: 'technician',
    completed: normalizeStatus(props.technicianStatus) === 'completed',
    successTitleKey: 'technician_success_title',
    warningTitleKey: 'technician_warning_title',
    warningSubtitleKey: 'technician_warning_subtitle',
  },
])

// Methods
const launchServiceOps = () => {
  // Navigate to dashboard or main app
  router.push(modulesStore.getModuleRoute('dashboard'))
}
</script>

<style lang="less" scoped>
// No custom styles - using Tailwind utility classes
</style>
