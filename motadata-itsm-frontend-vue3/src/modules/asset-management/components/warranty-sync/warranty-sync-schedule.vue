<template>
  <div>
    <div v-if="!alreadyCreated && !editing">
      <MRow class="mb-4" :gutter="0">
        <MCol :size="12" class="text-right">
          <MButton variant="primary" @click="editing = true">
            {{ __t('warranty_sync_schedule') }}
          </MButton>
        </MCol>
        <MCol :size="12" class="text-center mt-8">
          <FlotoNoData>
            <template #message>
              {{ t('not_scheduled') }}
            </template>
          </FlotoNoData>
        </MCol>
      </MRow>
    </div>
    <div v-else class="p-4 border border-solid rounded border-neutral-lighter relative">
      <MIcon
        v-if="editing"
        name="times"
        size="1x"
        class="md-text-lg text-neutral cursor-pointer"
        variant="default"
        :style="{ position: 'absolute', top: '5px', right: '10px' }"
        @click="cancelEditing"
      />
      <MIcon
        v-if="!editing"
        name="pencil"
        size="1x"
        class="md-text-lg text-primary cursor-pointer"
        variant="default"
        :style="{ position: 'absolute', top: '5px', right: '10px' }"
        @click="editing = true"
      />
      <FlotoForm ref="form" layout="vertical" @submit="handleSave">
        <MRow>
          <MCol :size="6">
            <FlotoFormItem id="scheduler-enabled-switch" :label="t('enable_schedule')">
              <MSwitch
                v-model="formData.schedularEnabled"
                size="small"
                class="mr-2"
                :disabled="!editing"
              />
            </FlotoFormItem>
          </MCol>
        </MRow>
        <MRow>
          <MCol :size="6">
            <FlotoFormItem
              id="frequency-picker"
              v-model="scheduleFrequency"
              :label="t('schedule_type')"
              rules="required"
            >
              <FlotoDropdownPicker
                v-if="editing"
                v-model="scheduleFrequency"
                as-input
                :options="scheduleFrequencyOptions"
              />
              <span v-else>
                {{
                  scheduleFrequency
                    ? (scheduleFrequencyOptions.find((o) => o.key === scheduleFrequency) || {}).text
                    : '---'
                }}
              </span>
            </FlotoFormItem>
          </MCol>
        </MRow>
        <OnceInput
          v-if="scheduleFrequency === 'once'"
          v-model="formData.syncSchedule"
          :disabled="!editing"
        />
        <DailyInput
          v-if="scheduleFrequency === 'daily'"
          v-model="formData.syncSchedule"
          :disabled="!editing"
        />
        <WeeklyInput
          v-if="scheduleFrequency === 'weekly'"
          v-model="formData.syncSchedule"
          :disabled="!editing"
        />
        <MonthlyInput
          v-if="scheduleFrequency === 'monthly'"
          v-model="formData.syncSchedule"
          :disabled="!editing"
        />
        <MRow>
          <MCol :size="6">
            <FlotoFormItem id="technician-group" :label="t('notify_technician_group')">
              <FlotoTechnicianGroupPicker v-model="formData.notifyGroupIds" multiple as-input />
            </FlotoFormItem>
          </MCol>
          <MCol :size="6">
            <FlotoFormItem id="technician" :label="t('notify_technician')">
              <FlotoTechnicianPicker
                :model-value="formData.notifyUserIds"
                multiple
                as-input
                @update:model-value="formData.notifyUserIds = $event"
              />
            </FlotoFormItem>
          </MCol>
        </MRow>
        <MRow>
          <MCol :size="6">
            <FlotoFormItem id="discovery-emails-picker" :label="t('notify_emails')">
              <FlotoTagsPicker v-model="formData.notifyEmails" :disabled="!editing" type="email" />
              <span v-if="!(formData.notifyEmails || []).length && !editing"> --- </span>
            </FlotoFormItem>
          </MCol>
        </MRow>
        <template #submit>
          <span />
        </template>
      </FlotoForm>
    </div>
  </div>
</template>

<script setup>
import { ref, computed, watch } from 'vue'
import cloneDeep from 'lodash/cloneDeep'
import omit from 'lodash/omit'
import { useI18n } from '@/composables/useI18n'
import OnceInput from '@/components/schedule/once-input.vue'
import DailyInput from '@/components/schedule/daily-input.vue'
import WeeklyInput from '@/components/schedule/weekly-input.vue'
import MonthlyInput from '@/components/schedule/monthly-input.vue'

defineOptions({
  name: 'WarrantySyncSchedule',
})

const props = defineProps({
  defaultData: { type: Object, required: true },
  updateFn: { type: Function, default: undefined },
})

const emit = defineEmits(['current-editing', 'submit'])

const { t, __t } = useI18n()

const form = ref(null)
const editing = ref(false)
const formData = ref(cloneDeep(props.defaultData))

const scheduleFrequencyOptions = [
  { text: t('once'), key: 'once' },
  { text: t('daily'), key: 'daily' },
  { text: t('weekly'), key: 'weekly' },
  { text: t('monthly'), key: 'monthly' },
]

const scheduleFrequency = computed({
  get() {
    return formData.value.syncSchedule?.frequency
  },
  set(value) {
    formData.value.syncSchedule = {
      ...formData.value.syncSchedule,
      frequency: value,
    }
  },
})

const alreadyCreated = computed(() => {
  return props.defaultData.syncSchedule && props.defaultData.syncSchedule.frequency
})

watch(
  editing,
  (newValue) => {
    emit('current-editing', newValue)
  },
  { immediate: true }
)

const cancelEditing = () => {
  editing.value = false
  formData.value = cloneDeep(props.defaultData)
}

const submit = () => {
  form.value?.submit()
}

const handleSave = () => {
  const payload = omit(formData.value, ['clientSecret', 'clientId'])
  emit('submit', payload)
}

defineExpose({ submit })
</script>
