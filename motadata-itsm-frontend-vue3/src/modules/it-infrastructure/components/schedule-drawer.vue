<template>
  <FlotoAnchorLink :aria-label="t('create_schedule')" @click="triggerSchedule">
    <slot>
      <MButton
        variant="transparent"
        class="small-icon-button cursor-pointer"
        @click="currentSelectedItemId = item.id"
      >
        <MTooltip>
          <template v-slot:trigger>
            <MIcon name="calendar" size="lg" />
          </template>
          {{ t('create_schedule') }}
        </MTooltip>
      </MButton>
    </slot>
    <FlotoDrawerForm
      :open="isDrawerOpen"
      class="flex"
      @cancel="cancelAction"
      @submit="handleSchedule"
    >
      <template v-slot:header>
        {{ t('schedule_for_name', { name: item.name }) }}
      </template>
      <div v-if="!editing && !scheduleValue.id">
        <MRow class="mb-4" :gutter="0">
          <MCol :size="12" class="text-right">
            <MButton variant="primary" @click="editing = true">
              {{ t('create_schedule') }}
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
        <MButton
          v-if="editing"
          variant="transparent"
          class="small-icon-button"
          :style="{ position: 'absolute', top: '5px', right: '10px' }"
          @keydown.enter.space.stop="cancelEditing"
          @click="cancelEditing"
        >
          <MIcon name="times" size="lg" />
        </MButton>
        <!-- <MIcon
          v-if="!editing"
          name="trash-alt"
          size="1x"
          class="md-text-lg text-primary cursor-pointer"
          variant="default"
          :style="{
            color: '#f04e3e',
            position: 'absolute',
            top: '5px',
            right: '40px',
          }"
          @click="deleteSchedule"
        /> -->
        <div style="position: absolute; top: 5px; right: 40px">
          <FlotoDeleteBtn
            v-if="!editing"
            only-icon
            :message="t('confirm_delete_item', { item: __t('ldap_scheduler') })"
            @confirm="deleteSchedule"
          />
        </div>

        <MTooltip v-if="!editing">
          <template v-slot:trigger>
            <MButton
              variant="transparent"
              class="small-icon-button"
              :style="{ position: 'absolute', top: '5px', right: '14px' }"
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
              :label="t('schedule_type')"
              rules="required"
              v-model="scheduleValue.frequency"
            >
              <FlotoDropdownPicker
                v-if="editing"
                :model-value="scheduleValue.frequency"
                as-input
                :options="scheduleFrequencyOptions"
                @update:model-value="scheduleValue.frequency = $event"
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
        <IntervalInput
          v-if="scheduleValue.frequency === 'interval'"
          v-model="scheduleValue"
          :disabled="!editing"
          :allowed-units="['hours']"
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
      <template v-slot:actions="{ hide, submit }">
        <MButton v-if="editing" class="mr-2" :loading="processing" @click="submit">
          {{ tc('save') }}
        </MButton>
        <MButton variant="default" @click="hide">
          {{ t('cancel') }}
        </MButton>
      </template>
    </FlotoDrawerForm>
  </FlotoAnchorLink>
</template>

<script setup>
import { ref, computed } from 'vue'
import CloneDeep from 'lodash/cloneDeep'
import { useI18n } from '@/composables/useI18n'
import IntervalInput from '@components/schedule/interval-input.vue'
import DailyInput from '@components/schedule/daily-input.vue'
import WeeklyInput from '@components/schedule/weekly-input.vue'
import MonthlyInput from '@components/schedule/monthly-input.vue'
import OnceInput from '@components/schedule/once-input.vue'

import {
  getLdapScheduleApi,
  createLdapScheduleApi,
  updateLdapScheduleApi,
  deleteLdapScheduleApi,
} from '../api/ldap-configurations-api'

defineOptions({ name: 'ScheduleDrawer' })

const props = defineProps({
  item: { type: Object, required: true },
  resourceId: { type: Number, required: true },
})

const emit = defineEmits(['refresh', 'trigger'])

const { t, tc, __t } = useI18n()

const isDrawerOpen = ref(false)
const processing = ref(false)
const editing = ref(false)
const scheduleValue = ref({ parentId: props.resourceId, timeIntervalUnit: 'hours' })
const unTouchedData = ref({})

const scheduleFrequencyOptions = computed(() => [
  { text: tc('once'), key: 'once' },
  { text: tc('hourly'), key: 'interval' },
  { text: t('daily'), key: 'daily' },
  { text: t('weekly'), key: 'weekly' },
  { text: t('monthly'), key: 'monthly' },
])

function cancelEditing() {
  editing.value = false
  scheduleValue.value = CloneDeep(unTouchedData.value)
}

function getLdapSchedule() {
  return getLdapScheduleApi(props.resourceId).then((data) => {
    scheduleValue.value = {
      ...data,
      parentId: props.resourceId,
    }
    unTouchedData.value = {
      ...data,
      parentId: props.resourceId,
    }
  })
}

function createLdapSchedule(item) {
  return createLdapScheduleApi(item).then((data) => {
    scheduleValue.value = data
    editing.value = false
    cancelAction()
    emit('refresh')
  })
}

function updateLdapSchedule(item) {
  return updateLdapScheduleApi(item).then((data) => {
    scheduleValue.value = data
    editing.value = true
    cancelAction()
    emit('refresh')
  })
}

function deleteLdapScheduleFn(id) {
  return deleteLdapScheduleApi(id).then(() => {
    emit('refresh')
  })
}

function triggerSchedule() {
  emit('trigger')
  setTimeout(() => {
    isDrawerOpen.value = true
    getLdapSchedule()
  }, 400)
}

function cancelAction() {
  isDrawerOpen.value = false
}

function deleteSchedule() {
  deleteLdapScheduleFn(scheduleValue.value.parentId)
}

function handleSchedule() {
  if (scheduleValue.value.id) {
    updateLdapSchedule(scheduleValue.value)
  } else {
    createLdapSchedule(scheduleValue.value)
  }
}
</script>
