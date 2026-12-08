<template>
  <span>
    <MButton variant="default" class="mx-1" @click="handleTrigger">
      {{ t('schedule') }}
    </MButton>
    <FlotoDrawerForm
      :key="renderCount"
      :open="isDrawerOpen"
      @submit="handleUpdate"
      @cancel="handleCancel"
    >
      <template #header>
        {{ t('edit_schedule') }}
      </template>
      <div class="p-4 border border-solid rounded border-neutral-lighter relative">
        <MTooltip v-if="editing">
          <template #trigger>
            <MButton
              variant="transparent"
              class="small-icon-button"
              :style="{ position: 'absolute', top: '5px', right: '10px' }"
              @keydown.enter.space.stop="cancelEditing"
              @click="cancelEditing"
            >
              <MIcon name="times" size="lg" />
            </MButton>
          </template>
          {{ t('cancel') }}
        </MTooltip>
        <MTooltip v-if="!editing">
          <template #trigger>
            <MButton
              variant="transparent"
              class="small-icon-button"
              :style="{ position: 'absolute', top: '5px', right: '10px' }"
              @click="editing = true"
            >
              <MIcon name="pencil" size="lg" />
            </MButton>
          </template>
          {{ t('edit') }}
        </MTooltip>
        <MRow>
          <MCol :size="6">
            <FlotoFormItem
              id="schedule-type-picker"
              v-model="formData.frequency"
              :label="t('schedule_type')"
              rules="required"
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
          <MCol v-if="formData.frequency" :size="6">
            <FlotoFormItem :label="tc('enabled')">
              <MSwitch
                v-if="editing"
                id="enable-switch"
                v-model="formData.enabled"
                :disabled="!editing"
                size="small"
              />
              <span v-else>{{ tc(formData.enabled ? 'yes' : 'no') }}</span>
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
        <MButton v-if="editing" :loading="processing" @click="submit">
          {{ t('update') }}
        </MButton>
        <MButton variant="default" class="ml-2" @click="hide">
          {{ editing ? t('cancel') : tc('done') }}
        </MButton>
      </template>
    </FlotoDrawerForm>
  </span>
</template>

<script setup>
import { ref, computed } from 'vue'
import CloneDeep from 'lodash/cloneDeep'
import { useI18n } from '@/composables/useI18n'
import DailyInput from '@components/schedule/daily-input.vue'
import WeeklyInput from '@components/schedule/weekly-input.vue'
import MonthlyInput from '@components/schedule/monthly-input.vue'
import OnceInput from '@components/schedule/once-input.vue'
import { updateDatabaseBackupScheduleApi } from '../api/database-backup-api'

defineOptions({ name: 'DatabaseBackupSchedule' })

const props = defineProps({
  configData: { type: Object, required: true },
  updateFn: { type: Function, default: undefined },
})

const emit = defineEmits(['refresh'])

const { t, tc } = useI18n()

const renderCount = ref(1)
const editing = ref(false)
const processing = ref(false)
const isDrawerOpen = ref(false)
const formData = ref({})
const defaultData = ref({})

const scheduleFrequencyOptions = computed(() => [
  { text: tc('once'), key: 'once' },
  { text: t('daily'), key: 'daily' },
  { text: t('weekly'), key: 'weekly' },
  { text: t('monthly'), key: 'monthly' },
])

function handleCancel() {
  isDrawerOpen.value = false
  formData.value = {}
}

function cancelEditing() {
  editing.value = false
  formData.value = CloneDeep(defaultData.value)
}

function getSchedule() {
  formData.value = CloneDeep(props.configData)
  defaultData.value = CloneDeep(props.configData)
}

function handleTrigger() {
  setTimeout(() => {
    isDrawerOpen.value = true
    editing.value = false
    getSchedule()
  }, 400)
}

function handleUpdate() {
  processing.value = true
  const message = t('updated_successfully', {
    resource: t('database_backup_schedule'),
  })
  const data = {
    schedule: formData.value,
    ...formData.value,
  }
  updateDatabaseBackupScheduleApi(data, message, true)
    .then((response) => {
      formData.value = CloneDeep(response)
      defaultData.value = CloneDeep(response)
      isDrawerOpen.value = false
      editing.value = false
      emit('refresh')
    })
    .finally(() => {
      processing.value = false
    })
}
</script>
