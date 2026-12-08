<template>
  <a @click="handleTrigger">
    <MButton variant="default">
      {{ t('schedule') }}
    </MButton>
    <FlotoDrawerForm :open="isDrawerOpen" @cancel="handleCancel" @submit="handleUpdate">
      <template #header>
        {{ t('edit_schedule') }}
      </template>
      <MRow v-if="!editing" :key="renderCount" class="mb-3">
        <MCol :size="12">
          <div class="flex items-center">
            <MSwitch
              id="enabled-switch"
              :checked="formData.enabled"
              class="mr-2"
              @change="handleToggle"
            >
              <template #checked>
                {{ t('yes') }}
              </template>
              <template #unchecked>
                {{ t('no') }}
              </template>
            </MSwitch>
            <div class="ml-2">
              {{ t('enable') }}
            </div>
          </div>
        </MCol>
      </MRow>
      <div class="p-4 border border-solid rounded border-neutral-lighter relative">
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
        <MRow>
          <MCol :size="6">
            <FlotoFormItem
              id="frequency-picker"
              :label="t('schedule_type')"
              rules="required"
              v-model="formData.frequency"
            >
              <FlotoDropdownPicker
                v-if="editing"
                v-model="formData.frequency"
                as-input
                :options="scheduleFrequencyOptions"
              />
              <span v-else>
                {{
                  formData.frequency
                    ? (scheduleFrequencyOptions.find((o) => o.key === formData.frequency) || {})
                        .text
                    : '---'
                }}
              </span>
            </FlotoFormItem>
          </MCol>
        </MRow>
        <OnceInput v-if="formData.frequency === 'once'" v-model="formData" :disabled="!editing" />
        <DailyInput v-if="formData.frequency === 'daily'" v-model="formData" :disabled="!editing" />
        <WeeklyInput
          v-if="formData.frequency === 'weekly'"
          v-model="formData"
          :disabled="!editing"
        />
        <MonthlyInput
          v-if="formData.frequency === 'monthly'"
          v-model="formData"
          :disabled="!editing"
        />
      </div>

      <template #actions="{ submit, hide }">
        <MButton v-if="editing" id="update-btn" :loading="processing" @click="submit">
          {{ t('update') }}
        </MButton>
        <MButton id="cancel-done-btn" variant="default" class="ml-2" @click="hide">
          {{ editing ? t('cancel') : tc('done') }}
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

import {
  getScheduleApi,
  updateScheduleApi,
  toggleScheduleApi,
} from '../../api/software-normalization-rule-api'

defineOptions({ name: 'NormalizationScheduleDrawer' })

const emit = defineEmits(['trigger', 'done'])

const { t, tc } = useI18n()

const renderCount = ref(1)
const editing = ref(false)
const processing = ref(false)
const isDrawerOpen = ref(false)
const formData = ref({})
const defaultData = ref({})

const scheduleFrequencyOptions = computed(() => {
  return [
    { text: tc('once'), key: 'once' },
    { text: t('daily'), key: 'daily' },
    { text: t('weekly'), key: 'weekly' },
    { text: t('monthly'), key: 'monthly' },
  ]
})

function handleCancel() {
  isDrawerOpen.value = false
  formData.value = {}
}

function cancelEditing() {
  editing.value = false
  formData.value = CloneDeep(defaultData.value)
}

function getSchedule() {
  getScheduleApi().then((data) => {
    formData.value = CloneDeep(data)
    defaultData.value = CloneDeep(data)
  })
}

function handleTrigger() {
  emit('trigger')
  setTimeout(() => {
    isDrawerOpen.value = true
    editing.value = false
    getSchedule()
  }, 400)
}

function handleUpdate() {
  processing.value = true
  updateScheduleApi(formData.value)
    .then((data) => {
      formData.value = CloneDeep(data)
      defaultData.value = CloneDeep(data)
      isDrawerOpen.value = false
      editing.value = false
      emit('done')
    })
    .finally(() => (processing.value = false))
}

function handleToggle(data) {
  toggleScheduleApi({ enabled: data }).then((data) => {
    formData.value = CloneDeep(data)
    defaultData.value = CloneDeep(data)
    renderCount.value = renderCount.value + 1
  })
}
</script>
