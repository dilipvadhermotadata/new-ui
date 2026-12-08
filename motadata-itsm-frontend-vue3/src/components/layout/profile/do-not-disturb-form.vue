<template>
  <MRow :gutter="0">
    <MCol v-if="!isPortalLogin" :size="12" :sm="6" class="px-2">
      <FlotoFormItem id="do-not-disturb" :label="t('do_not_disturb')">
        <MSwitch
          v-model:checked="data.doNotDisturb"
          size="small"
          :disabled="isDoNotDisturbDisabled && !data.doNotDisturb"
        />
      </FlotoFormItem>
    </MCol>
    <MCol v-if="!isPortalLogin" :size="12" :sm="6" class="px-2">
      <FlotoFormItem id="do-not-disturb" :label="`${t('schedule_do_not_disturb')}`">
        <MSwitch
          v-model:checked="data.enableDndSchedule"
          size="small"
          :disabled="isDoNotDisturbDisabled && !data.enableDndSchedule"
        />
      </FlotoFormItem>
    </MCol>
    <MCol v-if="data.enableDndSchedule" :size="6" class="px-2">
      <FlotoFormItem
        id="start-at-picker"
        v-model="data.startAt"
        :label="t('start_at')"
        :rules="{
          required: true,
          nonzero: true,
          // eslint-disable-next-line
          min_date: Moment().subtract(1, 'minutes').valueOf(),
        }"
      >
        <FlotoDatePicker
          v-model="data.startAt"
          :disabled="isDoNotDisturbDisabled"
          :min-date="Moment().valueOf()"
        />
      </FlotoFormItem>
    </MCol>
    <MCol v-if="data.enableDndSchedule" :size="6" class="px-2">
      <FlotoFormItem
        id="start-at-picker"
        v-model="data.endAt"
        :rules="{
          required: true,
          nonzero: true,
          // eslint-disable-next-line
          min_date: Moment(data.startAt).add(1, 'milliseconds').valueOf(),
        }"
        :label="t('end_at')"
      >
        <FlotoDatePicker
          v-model="data.endAt"
          :disabled="isDoNotDisturbDisabled"
          :min-date="data.startAt"
        />
      </FlotoFormItem>
    </MCol>
  </MRow>
</template>

<script setup>
import { ref, computed, watch, onMounted } from 'vue'
import Moment from 'moment'
import { useAuthComputed } from '@state/auth/helpers'
import { getTenantPrefrencesApi } from '@modules/organization/tenant-prefrences-api'
import { useI18n } from '@/composables/useI18n'
defineOptions({
  name: 'DoNotDisturbForm',
})

const { t } = useI18n()

const props = defineProps({
  modelValue: { type: Object, required: false, default: undefined },
})

const emit = defineEmits(['change', 'update:modelValue'])

// Auth computed (for isPortalLogin)
const { isPortalLogin } = useAuthComputed()

// Local state
const isDoNotDisturbDisabled = ref(false)

const data = computed({
  get() {
    return props.modelValue
  },
  set(value) {
    emit('update:modelValue', value)
  },
})

onMounted(() => {
  getTenantPrefrencesApi().then((resp) => {
    isDoNotDisturbDisabled.value = !(resp || {}).allowTechnicianToChangeDoNotDisturb
  })
})
</script>
