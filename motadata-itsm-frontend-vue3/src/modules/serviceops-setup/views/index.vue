<template>
  <FlotoFixedView class="bg-neutral-lightest">
    <MRow class="h-full min-h-0" :gutter="0">
      <MCol :size="2" class="bg-white border-r border-neutral-lighter h-full flex flex-col">
        <div class="px-6 py-6 border-neutral-lighter">
          <h2 class="text-lg font-semibold text-neutral-darkest m-0">
            {{ t('serviceops_setup') }}
          </h2>
        </div>

        <div class="flex-1 flex flex-col justify-between px-6 py-6">
          <MSteps :active="currentStep" direction="vertical" class="custom-steps">
            <MStep
              v-for="(step, index) in steps"
              :key="index"
              :title="step.title"
              :status="getStepStatus(index)"
            />
          </MSteps>

          <div class="absolute bottom-0 left-4 right-4 pt-2 border-neutral-lighter">
            <div class="flex items-center justify-between">
              <div class="text-neutral mb-1">
                {{ currentStep + 1 === steps.length ? 'Completed' : 'Progress' }}
              </div>
              <div class="text-sm font-semibold text-neutral-darkest mb-2">
                {{ currentStep + 1 }}/{{ steps.length }}
              </div>
            </div>
            <ProgressViewer
              :model-value="progressPercent"
              :size="10"
              :stroke-width="16"
              type="line"
              :show-info="false"
              stroke-color="var(--primary)"
            />
          </div>
        </div>
      </MCol>

      <MCol :size="10" class="h-full relative">
        <FlotoScrollView class="h-full pb-20">
          <component
            :is="currentStepComponent"
            @next="handleNext"
            @technician-invites-updated="handleTechnicianInvitesUpdated"
            @goto-email-setup="gotoEmailSetup"
            @email-config-deleted="handleEmailConfigDeleted"
            @email-config-status-change="handleEmailConfigStatusChange"
            @email-config-saved="handleEmailConfigSaved"
            ref="stepRef"
            v-bind="currentStepProps"
          />
        </FlotoScrollView>

        <div class="absolute bottom-0 left-0 right-0 flex justify-between items-center px-12 py-4">
          <MButton v-if="currentStep > 0" @click="handleBack">{{ t('back') }}</MButton>
          <div v-else></div>
          <div class="flex items-center gap-2">
            <MButton
              v-if="canSkipCurrentStep"
              variant="default"
              :disabled="isProceeding"
              @click="handleSkip"
            >
              {{ t('skip') }}
            </MButton>
            <MButton
              v-if="currentStep < steps.length - 1"
              variant="primary"
              :loading="isProceeding"
              :disabled="isNextDisabled"
              @click="handleNext"
            >
              {{ t('next') }}
            </MButton>
            <MButton v-else variant="primary" @click="handleFinish">
              {{ t('launch_serviceops') }}
            </MButton>
          </div>
        </div>
      </MCol>
    </MRow>
  </FlotoFixedView>
</template>

<script setup>
import { ref, computed, markRaw, onMounted, nextTick, watch } from 'vue'
import { useRouter } from 'vue-router'
import { useModulesStore } from '@state/modulesStore'
import { useOrganizationComputed, useOrganizationMethods } from '@state/organization/helpers'
import WelcomeStep from '../components/WelcomeStep.vue'
import BrandingStep from '../components/BrandingStep.vue'
import EmailSetupStep from '../components/EmailSetupStep.vue'
import TechnicianInviteStep from '../components/TechnicianInviteStep.vue'
import FinalReviewStep from '../components/FinalReviewStep.vue'
import ProgressViewer from '@/components/numeric-slider/progress-viewer.vue'
import { getProductWizardApi, updateProductWizardApi } from '../api'
import { useI18n } from '@/composables/useI18n'

// Component name
const { t } = useI18n()
defineOptions({
  name: 'ServiceOpsSetup',
})

// Router & stores
const router = useRouter()
const { organization } = useOrganizationComputed()
const { updateOrganization, fetchOrganization } = useOrganizationMethods()

// Reactive data
const currentStep = ref(0)
const stepKeys = ['step-1-welcome', 'step-2-branding', 'step-3-email', 'step-4-technician-invites']

// Wizard state management
const wizardState = ref({
  'step-1-welcome': {
    status: 'pending',
  },
  'step-2-branding': {
    status: 'pending',
  },
  'step-3-email': {
    status: 'pending',
  },
  'step-4-technician-invites': {
    status: 'pending',
    technician_invites: [],
  },
})

const steps = [
  { title: t('welcome'), component: markRaw(WelcomeStep) },
  { title: t('branding'), component: markRaw(BrandingStep) },
  { title: t('email_setup'), component: markRaw(EmailSetupStep) },
  { title: t('technician_invite'), component: markRaw(TechnicianInviteStep) },
  { title: t('final_review'), component: markRaw(FinalReviewStep) },
]

// Computed
const currentStepComponent = computed(() => steps[currentStep.value].component)

const progressPercent = computed(() => {
  return Math.round(((currentStep.value + 1) / steps.length) * 100)
})

const currentStepStatus = computed(() => {
  const key = stepKeys[currentStep.value]
  return wizardState.value?.[key]?.status || 'pending'
})

const finalReviewProps = computed(() => ({
  brandingStatus: wizardState.value['step-2-branding']?.status || 'pending',
  emailStatus: wizardState.value['step-3-email']?.status || 'pending',
  technicianStatus: wizardState.value['step-4-technician-invites']?.status || 'pending',
}))

const isEmailSetupCompleted = computed(() => {
  const status = wizardState.value['step-3-email']?.status || 'pending'
  return typeof status === 'string' && status.trim().toLowerCase() === 'completed'
})

const canSkipCurrentStep = computed(() => {
  if (currentStep.value >= steps.length - 1 || currentStep.value === 1 || currentStep.value === 0) {
    return false
  }
  const status = currentStepStatus.value
  return typeof status !== 'string' || status.trim().toLowerCase() !== 'completed'
})

const currentStepProps = computed(() => {
  if (currentStep.value === steps.length - 1) {
    return finalReviewProps.value
  }
  if (currentStep.value === 3) {
    return {
      isEmailSetupCompleted: isEmailSetupCompleted.value,
    }
  }
  return {}
})

// Methods
const getStepStatus = (index) => {
  if (index === currentStep.value) {
    return 'process'
  }

  if (index < currentStep.value) {
    return 'finish'
  }

  return 'wait'
}

const stepRef = ref(null)
const isProceeding = ref(false)
const emailConfigReady = ref(false)
const isNextDisabled = computed(() => {
  if (isProceeding.value) {
    return true
  }

  if (currentStep.value === 2) {
    return !emailConfigReady.value
  }

  if (currentStep.value === 3) {
    const invites = wizardState.value['step-4-technician-invites']?.technician_invites || []
    const hasActiveInvites = invites.some((invite) => !invite.cancelled)
    return !isEmailSetupCompleted.value || !hasActiveInvites
  }

  return false
})

// Initialize wizard state from API
const initializeWizardState = async () => {
  try {
    let organizationData = organization.value
    if (!organizationData || Object.keys(organizationData).length === 0) {
      try {
        organizationData = await fetchOrganization({ force: true })
      } catch (error) {
        organizationData = organization.value
      }
    }
    if (organizationData?.productSetupDone) {
      const modulesStore = useModulesStore()
      router.replace(modulesStore.getModuleRoute('dashboard'))
      return
    }

    const existingData = await getProductWizardApi()
    if (existingData && typeof existingData === 'object') {
      // Merge existing data with default structure
      wizardState.value = {
        'step-1-welcome': existingData['step-1-welcome'] || {
          status: 'pending',
        },
        'step-2-branding': existingData['step-2-branding'] || {
          status: 'pending',
        },
        'step-3-email': existingData['step-3-email'] || { status: 'pending' },
        'step-4-technician-invites': existingData['step-4-technician-invites'] || {
          status: 'pending',
          technician_invites: [],
        },
      }
    } else {
      // First time - initialize default state
      wizardState.value = {
        'step-1-welcome': { status: 'pending' },
        'step-2-branding': { status: 'pending' },
        'step-3-email': { status: 'pending' },
        'step-4-technician-invites': {
          status: 'pending',
          technician_invites: [],
        },
      }
    }
  } catch (error) {
    // Continue with default state
    wizardState.value = {
      'step-1-welcome': { status: 'pending' },
      'step-2-branding': { status: 'pending' },
      'step-3-email': { status: 'pending' },
      'step-4-technician-invites': {
        status: 'pending',
        technician_invites: [],
      },
    }
  }

  syncCurrentStepWithProgress()
}

const syncCurrentStepWithProgress = () => {
  const isDone = (status) =>
    typeof status === 'string' && ['completed', 'skipped'].includes(status.toLowerCase())

  for (let i = 0; i < stepKeys.length; i += 1) {
    const stepStatus = wizardState.value?.[stepKeys[i]]?.status
    if (!isDone(stepStatus)) {
      currentStep.value = i
      return
    }
  }

  currentStep.value = steps.length - 1
}

// Load technician invites when step 4 is reached
const loadTechnicianInvites = () => {
  if (
    currentStep.value === 3 &&
    stepRef.value &&
    typeof stepRef.value.loadInvitedUsers === 'function'
  ) {
    const invites = wizardState.value['step-4-technician-invites'].technician_invites
    if (Array.isArray(invites) && invites.length > 0) {
      stepRef.value.loadInvitedUsers(invites)
    }
  }
}

// Save wizard state to API
const saveWizardState = async () => {
  try {
    await updateProductWizardApi(wizardState.value)
  } catch (error) {
    // Continue even if save fails
  }
}

// Update step status in wizard state
const updateStepStatus = async (stepIndex, status) => {
  if (stepKeys[stepIndex]) {
    wizardState.value[stepKeys[stepIndex]].status = status

    // For technician invites step, also update the invites array
    if (stepIndex === 3 && stepRef.value && typeof stepRef.value.getInvitedUsers === 'function') {
      wizardState.value[stepKeys[stepIndex]].technician_invites = stepRef.value.getInvitedUsers()
    }
    // Save to API
    await saveWizardState()
  }
}

const handleTechnicianInvitesUpdated = async (invites) => {
  wizardState.value['step-4-technician-invites'].technician_invites = invites || []
  await saveWizardState()
}

const handleEmailConfigDeleted = async () => {
  emailConfigReady.value = false
  wizardState.value['step-3-email'].status = 'pending'
  await saveWizardState()
}

const handleEmailConfigStatusChange = (status) => {
  emailConfigReady.value = !!status
}

const markEmailStepCompleted = async () => {
  const status = wizardState.value['step-3-email']?.status || 'pending'
  if (typeof status === 'string' && status.trim().toLowerCase() === 'completed') {
    return
  }
  await updateStepStatus(2, 'completed')
}

const handleEmailConfigSaved = async () => {
  await markEmailStepCompleted()
}

const handleNext = async () => {
  // If current step is Welcome (index 0), initialize wizard state on first next
  if (currentStep.value === 0) {
    // Ensure wizard state is initialized (should already be done in onMounted, but double-check)
    if (!wizardState.value || Object.keys(wizardState.value).length === 0) {
      await initializeWizardState()
    }
  }

  // If current step is Branding (index 1), save branding before proceeding
  if (
    currentStep.value === 1 &&
    stepRef.value &&
    typeof stepRef.value.saveBranding === 'function'
  ) {
    try {
      isProceeding.value = true
      await stepRef.value.saveBranding()
    } catch (e) {
      // stay on step if save fails
      isProceeding.value = false
      return
    } finally {
      // ensure we stop loading if we don't advance for any reason
      // will be set again below if we advance
      // left intentionally to ensure consistent state
      isProceeding.value = false
    }
  }

  // Update wizard state for current step as completed
  await updateStepStatus(currentStep.value, 'completed')

  if (currentStep.value < steps.length - 1) {
    // brief guard to avoid flicker; keep disabled during step switch
    isProceeding.value = true
    currentStep.value++

    // Load technician invites if we're moving to step 4
    if (currentStep.value === 3) {
      // Use nextTick to ensure component is mounted
      await nextTick()
      loadTechnicianInvites()
    }

    // release loading after step change
    isProceeding.value = false
  }
}

const handleSkip = async () => {
  // Update wizard state for current step as skipped
  await updateStepStatus(currentStep.value, 'skipped')

  if (currentStep.value < steps.length - 1) {
    currentStep.value++
  }
}

const handleBack = () => {
  if (currentStep.value > 0) {
    currentStep.value--
  }
}

const handleFinish = async () => {
  // Ensure final step is marked as completed
  await updateStepStatus(currentStep.value, 'completed')
  await markProductSetupDone()

  // Navigate to dashboard
  const modulesStore = useModulesStore()
  router.push(modulesStore.getModuleRoute('product-setup'))
}

const markProductSetupDone = async () => {
  try {
    const organizationData = organization.value || {}
    if (organizationData.productSetupDone) {
      return
    }
    await updateOrganization({
      ...organizationData,
      productSetupDone: true,
    })
  } catch (error) {
    // swallow error to avoid blocking navigation
  }
}

const gotoEmailSetup = () => {
  currentStep.value = 2
}

// Watch for step changes to load technician invites
watch(currentStep, async (newStep) => {
  if (newStep === 3) {
    await nextTick()
    loadTechnicianInvites()
  }
})

// Lifecycle
onMounted(async () => {
  // Initialize wizard state from API
  await initializeWizardState()
})
onMounted(async () => {
  // Initialize wizard state from API
  await initializeWizardState()
})
</script>

<style lang="less" scoped>
.custom-steps {
  :deep(.ant-steps-item:hover .ant-steps-item-title) {
    color: inherit !important;
  }
  :deep(.ant-steps-item-title) {
    transition: color 0.2s ease !important;
  }
  :deep(.ant-steps-item-active .ant-steps-item-title) {
    color: var(--primary) !important;
  }
}
</style>
