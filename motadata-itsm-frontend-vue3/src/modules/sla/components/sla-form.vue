<template>
  <FlotoFixedView :gutter="0">
    <MRow :gutter="0" class="px-4">
      <MCol :lg="8" :sm="10" auto-size>
        <FlotoPageHeader
          use-divider
          :use-padding="false"
          :back-link="backRoute"
          :title="t('value_sla', { value: t(sla.id ? 'edit' : 'create') })"
        >
          <template v-slot:after-title>
            <div class="inline-flex justify-end">
              <MButton id="create-update-sla-btn" :loading="processing" @click="triggerSubmit">
                {{ t(sla.id ? 'update' : 'create') }}
              </MButton>
              <FlotoLink id="cancel-btn" :to="backRoute" as-button variant="default">
                {{ t('cancel') }}
              </FlotoLink>
            </div>
          </template>
        </FlotoPageHeader>
      </MCol>
    </MRow>
    <FlotoScrollView v-floto-popup-scroll>
      <MRow :gutter="0" class="mb-4 px-4">
        <MCol :lg="8" :sm="10" auto-size>
          <FlotoForm ref="flotoFormRef" @submit="handleSubmit">
            <FlotoFormItem
              id="sla-name-input"
              v-model="sla.name"
              :label="t('sla_name')"
              :placeholder="t('name')"
              rules="required|short_text"
            />
            <FlotoFormItem :label="t('type')">
              <MRadioGroup
                v-model="sla.slaType"
                :disabled="Boolean(sla.id)"
                as-button
                :options="[
                  {
                    text: t('slaModule.sla_and_ola'),
                    value: 'sla_and_ola',
                  },
                  {
                    text: t('slaModule.uc'),
                    value: 'uc',
                  },
                ]"
                @change="resetFormData"
              />
            </FlotoFormItem>
            <FlotoFormItem v-if="showModuleSelection" :label="t('module')">
              <FlotoModuleSelector
                v-model="sla.moduleName"
                confirm
                :disabled="Boolean(sla.id)"
                :available-modules="availableModules"
                @update:model-value="resetFormData"
              />
            </FlotoFormItem>
            <FlotoFormItem :label="t('slaModule.operational_hours_type')">
              <MRadioGroup
                v-model="sla.operational_hours_type"
                as-button
                :options="[
                  {
                    text: t('slaModule.calendar_hours'),
                    value: 'calendar_hours',
                  },
                  {
                    text: t('slaModule.business_hours'),
                    value: 'business_hours',
                  },
                ]"
              />
            </FlotoFormItem>
            <MRow
              v-if="sla.slaType === 'uc' && sla.operational_hours_type === 'business_hours'"
              :gutter="0"
            >
              <MCol :lg="6" :sm="10" auto-size class="pr-2">
                <FlotoFormItem
                  v-model="sla.businessHour"
                  :label="t('slaModule.business_hours')"
                  rules="required|nonzero"
                >
                  <FlotoBusinessHourPicker v-model="sla.businessHour" as-input searchable />
                </FlotoFormItem>
              </MCol>
            </MRow>
            <FlotoFormItem
              id="description-input"
              v-model="sla.description"
              :rows="4"
              rules="description"
              :label="t('description')"
              :placeholder="t('description_instruction')"
              type="textarea"
            />
            <MRow :gutter="0">
              <MCol :lg="6" :sm="10" auto-size class="pr-2">
                <FlotoFormItem :label="tc('owner')">
                  <FlotoTechnicianPicker
                    v-model="sla.technicianId"
                    :module-name="sla.moduleName"
                    as-input
                    searchable
                  />
                </FlotoFormItem>
              </MCol>
              <MCol :lg="6" :sm="10" auto-size class="pl-2">
                <FlotoFormItem :label="tc('vendor')">
                  <VendorPicker v-model="sla.vendorId" as-input searchable />
                </FlotoFormItem>
              </MCol>
            </MRow>
            <FlotoFormItem :label="tc('condition', 2)">
              <QualificationList
                ref="qualificationListRef"
                :disabled="sla.id && !sla.canEdit"
                :model-value="sla.qualifications.groups"
                :module-name="sla.moduleName"
                :parent-id="sla.parentId || parentId"
                :operators="sla.qualifications.operators"
                :qualification-options="qualificationOptions"
              />
            </FlotoFormItem>
            <MDivider dark-variant />
            <template
              v-if="
                [Constants.REQUEST, Constants.SERVICE_CATALOG].indexOf(sla.moduleName) >= 0 &&
                sla.slaType === 'sla_and_ola'
              "
            >
              <FlotoFormItem
                :label="t('slaModule.max_response_time')"
                :rules="responseTimeValidations"
                v-model="sla.responseTime"
              >
                <div style="max-width: 250px">
                  <FlotoEstimatedTimePicker
                    v-model="sla.responseTime"
                    :allowed-units="['hours', 'minutes', 'days']"
                    v-model:time-unit="sla.responseTimeUnit"
                    as-input
                  />
                </div>
              </FlotoFormItem>
              <FlotoFormItem>
                <EscalationInputList
                  v-model="sla.responseEscalations"
                  :max="5"
                  :module-name="sla.moduleName"
                  :action-options="actionOptions"
                  :parent-id="parentId"
                />
              </FlotoFormItem>
              <FlotoFormItem>
                <PenaltyInputList
                  type="response"
                  :value="sla.responsePenalty"
                  :max="5"
                  :module-name="sla.moduleName"
                  @change="handleChange({ responsePenalty: $event })"
                />
              </FlotoFormItem>
              <MDivider dark-variant />
            </template>
            <FlotoFormItem
              :label="t('slaModule.max_resolution_time')"
              :rules="resolutionTimeValidations"
              v-model="sla.resolutionTime"
            >
              <div style="max-width: 250px">
                <FlotoEstimatedTimePicker
                  v-model="sla.resolutionTime"
                  :allowed-units="['hours', 'minutes', 'days']"
                  v-model:time-unit="sla.resolutionTimeUnit"
                  as-input
                />
              </div>
            </FlotoFormItem>
            <FlotoFormItem>
              <EscalationInputList
                v-model="sla.resolutionEscalations"
                :max="5"
                :module-name="sla.moduleName"
                :action-options="actionOptions"
                :parent-id="parentId"
              />
            </FlotoFormItem>
            <FlotoFormItem>
              <PenaltyInputList
                type="resolution"
                :value="sla.resolutionPenalty"
                :max="5"
                :module-name="sla.moduleName"
                @change="handleChange({ resolutionPenalty: $event })"
              />
            </FlotoFormItem>
            <MDivider dark-variant />
            <FlotoFormItem
              v-if="sla.moduleName === Constants.REQUEST && sla.slaType === 'sla_and_ola'"
              id="operational-level-agreement-switch"
              :label="tc('operational_level_agreement')"
            >
              <MSwitch
                :checked="sla.olaEnabled"
                size="small"
                @change="(checked) => (sla.olaEnabled = checked)"
              />
            </FlotoFormItem>
            <FlotoFormItem
              v-if="sla.olaEnabled"
              v-model="sla.olaConfigs"
              :rules="olaEnabledValidations"
              :validation-label="tc('ola_config')"
            >
              <OlaConfigInputList v-model="sla.olaConfigs" :max="5" :module-name="sla.moduleName" />
            </FlotoFormItem>
            <FlotoFormItem v-if="sla.olaEnabled">
              <EscalationInputList
                v-model="sla.olaEscalations"
                :max="1"
                :module-name="sla.moduleName"
                :action-options="actionOptions"
                :parent-id="parentId"
              />
            </FlotoFormItem>
            <FlotoFormItem v-if="sla.olaEnabled">
              <PenaltyInputList
                type="ola"
                :value="sla.olaPenalty"
                :max="5"
                :module-name="sla.moduleName"
                @change="handleChange({ olaPenalty: $event })"
              />
            </FlotoFormItem>
            <FlotoFormItem :label="tc('attachment')">
              <FlotoAttachment v-model="sla.fileAttachments" />
            </FlotoFormItem>
            <template #submit>
              <span />
            </template>
          </FlotoForm>
        </MCol>
      </MRow>
    </FlotoScrollView>
  </FlotoFixedView>
</template>

<script setup>
import { ref, computed } from 'vue'
import { useI18n } from '@/composables/useI18n'
import Constants from '@constants'
import { useNotifications } from '@/composables/useNotifications'
import QualificationList from '@components/qualification/qualification-list.vue'
import VendorPicker from '@components/data-picker/vendor-picker.vue'
import EscalationInputList from './escalation-input-list.vue'
import OlaConfigInputList from './ola-config-input-list.vue'
import PenaltyInputList from './penalty-input-list.vue'
import { getValidationRulesForResponseTime, availableModules } from '../helpers/utils'

defineOptions({ name: 'SLAForm' })

const { t, tc } = useI18n()
const { errorNotification } = useNotifications()

const props = defineProps({
  parentId: { type: Number, default: undefined },
  defaultValue: { type: Object, required: true },
  supportData: { type: Object, required: true },
  processing: { type: Boolean, default: false },
  backRoute: { type: Object, required: true },
})

const emit = defineEmits(['save', 'module-change'])

const flotoFormRef = ref(null)
const qualificationListRef = ref(null)

const sla = ref({
  ...props.defaultValue,
})

const responseTimeValidations = computed(() => {
  const validations = {
    required: true,
    nonzero: true,
    ...getValidationRulesForResponseTime(sla.value.responseTimeUnit),
  }
  return validations
})

const resolutionTimeValidations = computed(() => {
  const validations = {
    required: true,
    nonzero: true,
    ...getValidationRulesForResponseTime(sla.value.resolutionTimeUnit),
  }
  return validations
})

const showModuleSelection = computed(() => {
  if (sla.value.moduleName === Constants.SERVICE_CATALOG) {
    return false
  }
  return true
})

const qualificationOptions = computed(() => {
  return props.supportData.qualifications || []
})

const actionOptions = computed(() => {
  return props.supportData.actions || []
})

const olaEnabledValidations = computed(() => {
  const validations = {
    required: sla.value.olaEnabled,
  }
  return validations
})

function triggerSubmit() {
  flotoFormRef.value?.submit()
}

function handleSubmit() {
  const qualifications = qualificationListRef.value.collectQualifications()
  // ignore required qualification validation for service catalog sla
  if (!qualifications.groups.length && sla.value.moduleName !== Constants.SERVICE_CATALOG) {
    return errorNotification({
      duration: 5,
      message: tc('condition_are_required', 2),
      description: t('please_add_at_least_one_condition'),
    })
  }
  const data = {
    ...sla.value,
    qualifications,
  }
  emit('save', data)
}

function resetFormData() {
  sla.value = {
    ...sla.value,
    qualifications: {
      groups: [],
      operators: [],
    },
    resolutionEscalations: [],
    responseEscalations: [],
    resolutionPenalty: [],
    responsePenalty: [],
    olaEnabled: sla.value.moduleName !== Constants.REQUEST ? false : sla.value.olaEnabled,
  }
  emit('module-change', sla.value.moduleName)
}

function handleChange(change) {
  sla.value = {
    ...sla.value,
    ...change,
  }
}
</script>
