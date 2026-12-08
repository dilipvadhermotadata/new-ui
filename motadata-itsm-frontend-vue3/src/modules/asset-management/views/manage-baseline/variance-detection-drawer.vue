<template>
  <a class="mr-2" @click="triggerSchedule">
    <slot>
      <a variant="default" size="small">
        <MButton variant="primary">
          {{ tc('variance_detection_setting', 2) }}
        </MButton>
      </a>
    </slot>
    <FlotoDrawerForm
      :open="isDrawerOpen"
      class="flex"
      @cancel="cancelAction"
      @submit="handleSchedule"
    >
      <template #header>
        {{ tc('variance_detection_setting', 2) }}
      </template>
      <div v-if="!editing && !scheduleValue">
        <MRow class="mb-4" :gutter="0">
          <MCol :size="12" class="text-right">
            <MButton variant="primary" @click="editing = true">
              {{ t('create_schedule') }}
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
        <MTooltip v-if="!editing">
          <template #trigger>
            <MIcon
              name="pencil"
              size="1x"
              class="md-text-lg text-primary cursor-pointer flex"
              variant="default"
              :style="{ position: 'absolute', top: '5px', right: '10px' }"
              @click="editing = true"
            />
          </template>
          {{ t('edit') }}
        </MTooltip>

        <MRow>
          <MCol :size="6">
            <FlotoFormItem
              id="frequency-picker"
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
          <MCol v-if="scheduleValue.frequency" :size="6">
            <FlotoFormItem id="enable-schedule-switch" :label="tc('enabled')">
              <MSwitch
                v-if="editing"
                v-model="scheduleValue.enableSchedule"
                :disabled="!editing"
                size="small"
              />
              <span v-else>{{ tc(scheduleValue.enableSchedule ? 'yes' : 'no') }}</span>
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
      </div>
      <template #actions="{ hide, submit }">
        <MButton v-if="editing" id="save-btn" :loading="processing" @click="submit">
          {{ tc('save') }}
        </MButton>
        <MButton id="cancel-btn" variant="default" @click="hide">
          {{ t('cancel') }}
        </MButton>
      </template>
    </FlotoDrawerForm>
  </a>
</template>

<script setup>
import { ref, computed } from 'vue'
import CloneDeep from 'lodash/cloneDeep'
import { useI18n } from '@/composables/useI18n'
import DailyInput from '@/components/schedule/daily-input.vue'
import WeeklyInput from '@/components/schedule/weekly-input.vue'
import MonthlyInput from '@/components/schedule/monthly-input.vue'
import OnceInput from '@/components/schedule/once-input.vue'
import { getScheduleApi, createScheduleApi } from '../../api/manage-baseline-api'

defineOptions({ name: 'VarianceDetectionDrawer' })

const { t, tc } = useI18n()

const emit = defineEmits(['refresh', 'trigger'])

const isDrawerOpen = ref(false)
const processing = ref(false)
const editing = ref(false)
const scheduleValue = ref({})
const unTouchedData = ref({})

const scheduleFrequencyOptions = computed(() => {
  return [
    { text: tc('once'), key: 'once' },
    { text: t('daily'), key: 'daily' },
    { text: t('weekly'), key: 'weekly' },
    { text: t('monthly'), key: 'monthly' },
  ]
})

const cancelEditing = () => {
  editing.value = false
  scheduleValue.value = CloneDeep(unTouchedData.value)
}

const getSchedule = () => {
  return getScheduleApi().then((data) => {
    scheduleValue.value = data
    unTouchedData.value = data
  })
}

const createSchedule = (item) => {
  return createScheduleApi(item).then((data) => {
    scheduleValue.value = data
    editing.value = true
    cancelAction()
    emit('refresh')
  })
}

const triggerSchedule = () => {
  emit('trigger')
  setTimeout(() => {
    isDrawerOpen.value = true
    getSchedule()
  }, 400)
}

const cancelAction = () => {
  isDrawerOpen.value = false
  editing.value = false
  scheduleValue.value = {}
}

const handleSchedule = () => {
  createSchedule(scheduleValue.value)
}
</script>
