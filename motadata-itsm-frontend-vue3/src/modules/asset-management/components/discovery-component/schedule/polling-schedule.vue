<template>
  <div>
    <div v-if="!alreadyCreated && !editing">
      <MRow class="mb-4" :gutter="0">
        <MCol :size="12" class="text-right">
          <MButton variant="primary" @click="editing = true">
            {{ t('create_polling_schedule') }}
          </MButton>
        </MCol>
        <MCol :size="12" class="text-center mt-8">
          <FlotoNoData>
            <template v-slot:message>
              {{ __t('not_scheduled') }}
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
      <FlotoForm ref="formRef" layout="vertical" @submit="handleSave">
        <MRow>
          <MCol :size="6">
            <FlotoFormItem
              v-model="scheduleValue.frequency"
              :label="t('schedule_type')"
              rules="required"
            >
              <FlotoDropdownPicker
                v-if="editing"
                v-model="scheduleValue.frequency"
                as-input
                :options="scheduleFrequencyOptions"
              />
              <span v-else>
                {{
                  scheduleValue.frequency
                    ? (
                        scheduleFrequencyOptions.find((o) => o.key === scheduleValue.frequency) ||
                        {}
                      ).text
                    : '---'
                }}
              </span>
            </FlotoFormItem>
          </MCol>
        </MRow>
        <OnceInput
          v-if="scheduleValue.frequency === 'once'"
          v-model="scheduleValue"
          :disabled="!editing"
        />
        <DailyInput
          v-if="scheduleValue.frequency === 'daily'"
          v-model="scheduleValue"
          :disabled="!editing"
        />
        <WeeklyInput
          v-if="scheduleValue.frequency === 'weekly'"
          v-model="scheduleValue"
          :disabled="!editing"
        />
        <MonthlyInput
          v-if="scheduleValue.frequency === 'monthly'"
          v-model="scheduleValue"
          :disabled="!editing"
        />
        <IntervalInput
          v-if="scheduleValue.frequency === 'interval'"
          v-model="scheduleValue"
          :disabled="!editing"
        />
        <MRow>
          <MCol :size="6">
            <FlotoFormItem :label="tc('email_plural', 2)">
              <FlotoTagsPicker v-model="formData.pollingEmails" :disabled="!editing" type="email" />
              <span v-if="!(formData.pollingEmails || []).length && !editing"> --- </span>
            </FlotoFormItem>
          </MCol>
        </MRow>
        <template v-slot:submit>
          <span />
        </template>
      </FlotoForm>
    </div>
  </div>
</template>

<script setup>
import { ref, computed, watch } from 'vue'
import CloneDeep from 'lodash/cloneDeep'
import { useI18n } from '@/composables/useI18n'
import OnceInput from '@/components/schedule/once-input.vue'
import DailyInput from '@/components/schedule/daily-input.vue'
import WeeklyInput from '@/components/schedule/weekly-input.vue'
import MonthlyInput from '@/components/schedule/monthly-input.vue'
import IntervalInput from '@/components/schedule/interval-input.vue'

defineOptions({ name: 'PollingSchedule' })

const { t, tc, __t } = useI18n()

const props = defineProps({
  defaultData: { type: Object, required: true },
  updateFn: { type: Function, required: true },
})

const emit = defineEmits(['current-editing', 'submit'])

const editing = ref(false)
const formData = ref(CloneDeep(props.defaultData))
const formRef = ref(null)

const scheduleFrequencyOptions = computed(() => [
  { text: t('once'), key: 'once' },
  { text: t('daily'), key: 'daily' },
  { text: t('weekly'), key: 'weekly' },
  { text: t('monthly'), key: 'monthly' },
  { text: t('interval'), key: 'interval' },
])

const scheduleValue = computed({
  get() {
    return formData.value.pollingSchedule
  },
  set(value) {
    handleChange(value)
  },
})

const alreadyCreated = computed(() => {
  return props.defaultData.pollingSchedule && props.defaultData.pollingSchedule.frequency
})

watch(
  editing,
  (newValue) => {
    emit('current-editing', newValue)
  },
  { immediate: true }
)

function cancelEditing() {
  editing.value = false
  formData.value = CloneDeep(props.defaultData)
}

function handleChange(data) {
  formData.value = {
    ...formData.value,
    ...data,
  }
}

function submit() {
  formRef.value.submit()
}

function handleSave() {
  emit('submit', formData.value)
}

defineExpose({ submit })
</script>
