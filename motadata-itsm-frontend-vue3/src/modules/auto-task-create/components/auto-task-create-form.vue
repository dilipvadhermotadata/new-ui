<template>
  <FlotoFixedView>
    <div v-if="!currentLoading" class="flex flex-col h-full">
      <div class="flex-shrink-0">
        <MRow :gutter="0" class="px-4">
          <MCol :lg="8" :sm="10" auto-size>
            <FlotoPageHeader
              use-divider
              :use-padding="false"
              :back-link="getModuleRoute('auto-task-create', '')"
              :title="
                t('value_task_schedule', {
                  value: t(defaultValue.id ? 'edit' : 'create'),
                })
              "
            >
              <template v-slot:after-title>
                <MButton id="create-update-btn" :loading="processing" @click="submitForm">
                  {{ t(defaultValue.id ? 'update' : 'create') }}
                </MButton>
                <FlotoLink
                  id="cancel-btn"
                  :to="getModuleRoute('auto-task-create', '')"
                  variant="default"
                  as-button
                >
                  {{ t('cancel') }}
                </FlotoLink>
              </template>
            </FlotoPageHeader>
          </MCol>
        </MRow>
      </div>
      <div class="flex-1 min-h-0">
        <FlotoScrollView class="h-full">
          <FlotoForm ref="taskFormRef" @submit="handleSubmit">
            <MRow :gutter="0" class="px-4">
              <MCol :lg="8" :sm="10" auto-size>
                <MDivider class="mt-0" />
                <FlotoFormItem
                  id="schedule-name-input"
                  v-model="formData.name"
                  auto-focus
                  :label="tc('schedule_name')"
                  :placeholder="tc('schedule_name')"
                  rules="required|short_text"
                />
                <ScheduleForm v-model="formData.flotoSchedule">
                  <template v-slot:additional-form-item>
                    <MCol :size="6">
                      <FlotoFormItem
                        id="notify-before-picker"
                        v-model="formData.notifyBeforeForSchedule"
                        :vid="`${guid}-notify-before-picker`"
                        :label="tc('notify_before')"
                        :rules="notifyBeforeHoursValidations"
                        :validation-label="
                          tc('notify_before_unit', {
                            unit: tc(formData.notifyBeforeHoursTimeUnitForSchedule, 2),
                          })
                        "
                      >
                        <FlotoEstimatedTimePicker
                          v-model="formData.notifyBeforeForSchedule"
                          :allowed-units="['hours', 'minutes']"
                          v-model:time-unit="formData.notifyBeforeHoursTimeUnitForSchedule"
                          as-input
                        />
                      </FlotoFormItem>
                    </MCol>
                  </template>
                </ScheduleForm>

                <h5>{{ tc('task_detail') }}</h5>
                <div class="-mx-2">
                  <FormConsumer
                    v-if="customFields.length"
                    ref="formRef"
                    :model-value="formData"
                    :module-name="moduleName"
                    :form-fields="customFields"
                    :avoid-default-value="avoidDefaultValue"
                    :with-submit="false"
                    @update:model-value="handleChange"
                  />
                </div>
              </MCol>
            </MRow>
            <template v-slot:submit>
              <span />
            </template>
          </FlotoForm>
        </FlotoScrollView>
      </div>
    </div>
  </FlotoFixedView>
</template>

<script setup>
import { ref, computed, onMounted } from 'vue'
import { useI18n } from '@/composables/useI18n'
import { useFormComputed } from '@/state/form/helpers'
import { useModules } from '@/composables/useModules'
import { generateId } from '@/utils/id'
import { getValidationRulesForEstimatedTime } from '@/components/task/utils.js'
import { useInitTaskModule } from '@/modules/my-tasks/composables/useInitTaskModule'
import FormConsumer from '@/components/form-consumer.vue'
import ScheduleForm from './schedule-form.vue'

defineOptions({ name: 'AutoTaskCreateForm' })

const { t, tc } = useI18n()
const { getModuleRoute } = useModules()
const formComputed = useFormComputed()

const guid = generateId()

const props = defineProps({
  moduleName: { type: String, required: true },
  processing: { type: Boolean, required: true },
  avoidDefaultValue: { type: Boolean, required: true },
  defaultValue: {
    type: Object,
    default() {
      return {}
    },
  },
})

const initTaskModule = useInitTaskModule()

const emit = defineEmits(['submit'])

const formRef = ref(null)
const taskFormRef = ref(null)

// Submit button lives in the fixed header, outside FlotoForm — trigger via ref
function submitForm() {
  taskFormRef.value?.submit()
}

const formData = ref({
  ...props.defaultValue,
  flotoSchedule: {
    monthlyScheduleType: 'date',
    ...(props.defaultValue.flotoSchedule || {}),
  },
  notifyBeforeHoursTimeUnitForSchedule: props.defaultValue.notifyBeforeHoursTimeUnitForSchedule
    ? props.defaultValue.notifyBeforeHoursTimeUnitForSchedule
    : 'hours',
})

const notifyBeforeHoursValidations = computed(() => {
  return {
    ...getValidationRulesForEstimatedTime(formData.value.notifyBeforeHoursTimeUnitForSchedule),
  }
})

// Pre-load technician picker data via workflow fetcher
// ensurePickerData(["technician", "technicianGroup"], props.moduleName);

onMounted(async () => {
  await initTaskModule(props.moduleName, false)
})

const currentLoading = computed(() => {
  return formComputed[`${props.moduleName}Loading`]?.value
})

const customFields = computed(() => {
  const fieldsFn = formComputed[`${props.moduleName}Fields`]
  if (!fieldsFn) {
    throw new Error(`Fields Not found for module ${props.moduleName}`)
  }
  return fieldsFn({
    exclude: ['attachment', 'estimated_time', 'task_completion', 'task_duration'],
    excludeEmptySection: false,
  }).map((f) => ({
    ...f,
    fields: f.fields.map((sf) => ({ ...sf, required: false })),
    required: ['subject'].indexOf(f.inputType) >= 0 ? f.required : false,
  }))
})

function handleSubmit() {
  emit('submit', formData.value)
}

function handleChange(c) {
  formData.value = {
    ...formData.value,
    ...c,
  }
}
</script>
