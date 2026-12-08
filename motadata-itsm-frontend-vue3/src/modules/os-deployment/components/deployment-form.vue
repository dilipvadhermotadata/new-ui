<template>
  <FlotoFixedView>
    <div class="flex h-full">
      <!-- Left: Title + Stepper sidebar -->
      <div class="shrink-0 border-r border-neutral-lighter p-4 w-[280px]">
        <h5 class="text-regular font-semibold m-0">
          {{ t('create_module', { module: t('deployment') }) }}
        </h5>
        <p class="text-neutral-darker text-sm mt-2">
          {{ t('create_deployment_task_desc') }}
        </p>
        <div class="mt-6">
          <MSteps :current="currentStep" direction="vertical" size="small">
            <MStep>
              <template #title>
                <p
                  class="text-md"
                  :class="{
                    'font-bold': currentStep === 0,
                    'text-neutral-darker': currentStep !== 0,
                  }"
                >
                  {{ t('image_selection') }}
                </p>
              </template>
            </MStep>
            <MStep>
              <template #title>
                <p
                  class="text-md"
                  :class="{
                    'font-bold': currentStep === 1,
                    'text-neutral-darker': currentStep !== 1,
                  }"
                >
                  {{ t('schedule_deployment') }}
                </p>
              </template>
            </MStep>
          </MSteps>
        </div>
      </div>

      <!-- Middle: Form content -->
      <div class="flex-1 flex flex-col min-h-0">
        <div class="flex-1 overflow-y-auto">
          <FlotoScrollView class="h-full">
            <div class="p-4">
              <!-- Step 1: Image Selection -->
              <div v-show="currentStep === 0">
                <h6 class="text-regular font-semibold text-lg mb-1">{{ t('image_selection') }}</h6>
                <p class="text-neutral-darker text-sm mb-4">
                  {{ t('image_selection_desc') }}
                </p>
                <FlotoForm ref="imageFormRef" @submit="onImageStepValid">
                  <MRow :gutter="16">
                    <MCol :size="6">
                      <FlotoFormItem
                        v-model="formData.deploymentName"
                        :label="t('deployment_name')"
                        rules="required"
                        :placeholder="t('name')"
                      />
                    </MCol>
                    <MCol :size="6">
                      <FlotoFormItem
                        v-model="formData.imageId"
                        :label="t('image_singular')"
                        rules="required"
                      >
                        <OsImagePicker
                          v-model="formData.imageId"
                          as-input
                          :placeholder="t('select')"
                        />
                      </FlotoFormItem>
                    </MCol>
                  </MRow>
                  <template #submit><span /></template>
                </FlotoForm>
              </div>

              <!-- Step 2: Passcode And Schedule -->
              <div v-show="currentStep === 1">
                <h6 class="text-regular font-semibold text-lg mb-1">
                  {{ t('passcode_and_schedule') }}
                </h6>
                <p class="text-neutral-darker text-sm mb-4">
                  {{ t('passcode_and_schedule_desc') }}
                </p>
                <FlotoForm ref="scheduleFormRef" @submit="onScheduleStepValid">
                  <!-- Deployment Type + Deployment Applies To -->
                  <div class="flex gap-4 mb-8 items-stretch">
                    <div class="flex-1 flex flex-col">
                      <label class="!text-primary text-base font-semibold mb-2 block">
                        {{ t('deployment_type') }}
                      </label>
                      <div
                        class="flex flex-1 items-start gap-2 p-3 bg-neutral-lightest rounded border border-neutral-lighter"
                      >
                        <MIcon
                          name="key"
                          class="text-neutral-darker mt-0.5 shrink-0 rotate-[135deg]"
                          size="2xl"
                        />
                        <div>
                          <p class="text-regular text-sm font-medium m-0">
                            {{ t('passcode_based_deployment') }}
                          </p>
                          <p class="text-neutral-darker text-[11px] mt-1 m-0">
                            {{ t('passcode_based_deployment_desc') }}
                          </p>
                        </div>
                      </div>
                    </div>
                    <div class="flex-1 flex flex-col">
                      <label class="!text-primary text-base font-semibold mb-2 block">
                        {{ t('deployment_applies_to') }}
                      </label>
                      <div
                        class="flex flex-1 items-start gap-2 p-3 bg-neutral-lightest rounded border border-neutral-lighter"
                      >
                        <MIcon
                          name="desktop"
                          class="text-neutral-darker mt-0.5 shrink-0"
                          size="2xl"
                        />
                        <div>
                          <p class="text-regular text-sm font-medium m-0">
                            {{ t('all_machines') }}
                          </p>
                          <p class="text-neutral-darker text-[11px] mt-1 m-0">
                            {{ t('all_machines_desc') }}
                          </p>
                        </div>
                      </div>
                    </div>
                  </div>

                  <!-- Passcode Validity -->
                  <div class="mb-4">
                    <div class="!flex items-center gap-1">
                      <label class="!text-primary text-base font-semibold">
                        {{ t('passcode_validity') }}
                      </label>
                      <MTooltip>
                        <template #trigger>
                          <MIcon class="text-primary mx-1" name="info-circle" size="lg" />
                        </template>
                        {{ t('passcode_validity_info') }}
                      </MTooltip>
                    </div>
                    <MRow :gutter="16">
                      <MCol :size="6">
                        <FlotoFormItem
                          v-model="formData.startDate"
                          :label="t('start_date')"
                          rules="required|nonzero"
                        >
                          <FlotoDatePicker
                            v-model="formData.startDate"
                            :show-time="true"
                            :min-date="Date.now()"
                            :disabled-time="disabledStartTime"
                          />
                        </FlotoFormItem>
                      </MCol>
                      <MCol :size="6">
                        <FlotoFormItem
                          v-model="formData.expiresOn"
                          :label="t('expires_on')"
                          :rules="formData.expiresOn ? { min_date: minExpiryTime } : {}"
                        >
                          <FlotoDatePicker
                            v-model="formData.expiresOn"
                            :show-time="true"
                            :min-date="minExpiryTime"
                          />
                        </FlotoFormItem>
                      </MCol>
                    </MRow>
                  </div>

                  <template #submit><span /></template>
                </FlotoForm>
              </div>
            </div>
          </FlotoScrollView>
        </div>

        <!-- Bottom buttons -->
        <div class="shrink-0 border-t border-neutral-lighter px-4 py-3 flex justify-end">
          <MButton
            v-if="currentStep < 1"
            :loading="validatingImage"
            class="mx-1"
            @click="handleNext"
          >
            {{ t('next') }}
          </MButton>
          <MButton v-else :loading="processing" class="mx-1" @click="handleSubmit">
            {{ t('save') }}
          </MButton>
          <FlotoLink :to="backRoute" as-button variant="default">{{ t('cancel') }}</FlotoLink>
        </div>
      </div>

      <!-- Right: Imaging Guidelines -->
      <ImagingGuidelines type="deployment" />
    </div>
  </FlotoFixedView>
</template>

<script setup>
import { ref, reactive, computed, watch } from 'vue'
import moment from 'moment'
import { useI18n } from '@/composables/useI18n'
import { useModules } from '@/composables/useModules'
import ImagingGuidelines from './imaging-guidelines.vue'
import OsImagePicker from './os-image-picker.vue'

defineOptions({ name: 'DeploymentForm' })

const { t } = useI18n()
const { getModuleRoute } = useModules()

const props = defineProps({
  defaultValue: { type: Object, required: true },
  processing: { type: Boolean, default: false },
})

const emit = defineEmits(['submit', 'validate-image'])

const backRoute = computed(() => getModuleRoute('os-deployment', 'deployment-list'))

const currentStep = ref(0)
const validatingImage = ref(false)
const imageFormRef = ref(null)
const scheduleFormRef = ref(null)

const formData = reactive({
  deploymentName: props.defaultValue.deploymentName || '',
  imageId: props.defaultValue.imageId || undefined,
  startDate: props.defaultValue.startDate || '',
  expiresOn: props.defaultValue.expiresOn || '',
})

const minExpiryTime = computed(() => {
  const base = formData.startDate || Date.now()
  return moment(base).add(1, 'hour').valueOf()
})

const disabledStartTime = computed(() => {
  return (date) => {
    const now = new Date()
    return date < now
  }
})

watch(
  () => formData.startDate,
  () => {
    if (formData.expiresOn && formData.expiresOn < minExpiryTime.value) {
      formData.expiresOn = 0
    }
  }
)

function handleNext() {
  imageFormRef.value?.submit()
}

function onImageStepValid() {
  validatingImage.value = true
  validatingImage.value = false
  currentStep.value = 1
}

function handleSubmit() {
  scheduleFormRef.value?.submit()
}

function onScheduleStepValid() {
  const startTime = formData.startDate ? Number(formData.startDate) : Date.now()
  const expiryTime = formData.expiresOn ? Number(formData.expiresOn) : 0

  emit('submit', {
    displayName: formData.deploymentName,
    imageId: formData.imageId,
    deploymentType: 'manual',
    expiryTime,
    startTime,
  })
}
</script>
