<template>
  <MRow :gutter="0">
    <MCol :size="12" :sm="6" class="!px-2">
      <FlotoFormItem id="enabled-switch" :label="`${t('delegate_approval')}`">
        <MSwitch v-model:checked="data.enabled" size="small" :disabled="disabled" />
      </FlotoFormItem>
    </MCol>
    <MCol v-if="data.enabled" :size="12" :sm="6" class="!px-2">
      <FlotoFormItem
        id="delegation-to"
        v-model="data.userId"
        :label="`${t('delegate_to')}`"
        rules="required|nonzero"
      >
        <FlotoRequesterPicker
          v-model="data.userId"
          :disabled="(data.id > 0 && data.userId > 0) || disabled ? true : false"
          as-input
        />
      </FlotoFormItem>
    </MCol>
    <MCol v-if="data.enabled" :size="12" :sm="6" class="!px-2">
      <FlotoFormItem
        v-model="data.startTime"
        id="delegation-to-start-date"
        class="!pt-2"
        :label="`${t('delegation_start_date')}`"
        rules="required|nonzero"
      >
        <FlotoDatePicker
          v-model="data.startTime"
          :disabled="(data.id > 0 && data.startTime > 0) || disabled ? true : false"
          :max-date="data.endTime"
          :min-date="MomentRef().valueOf()"
          :show-time="false"
        />
      </FlotoFormItem>
    </MCol>
    <MCol v-if="data.enabled" :size="12" :sm="6" class="!px-2">
      <FlotoFormItem
        id="delegation-end-date"
        v-model="data.endTime"
        class="!pt-2"
        :label="`${t('delegation_end_date')}`"
      >
        <FlotoDatePicker
          v-model="data.endTime"
          :min-date="data.startTime"
          :show-time="false"
          end-of-day
          :disabled="disabled"
        />
      </FlotoFormItem>
    </MCol>
    <MCol v-if="data.enabled" :size="12" :sm="24" class="px-2">
      <FlotoFormItem
        id="comments"
        v-model="data.comment"
        :label="`${t('comment', 2)}`"
        type="textarea"
        :rows="3"
        :disabled="disabled"
        style="min-height: 75px"
      />
    </MCol>
  </MRow>
</template>

<script setup>
import { ref, watch, computed, onMounted } from 'vue'
import Moment from 'moment'
import { useAuthComputed } from '@state/auth/helpers'
import { getDelegateApprovalApi } from './api'
import { useI18n } from '@/composables/useI18n'

defineOptions({
  name: 'DelegateApprovalForm',
})

const props = defineProps({
  modelValue: { type: Object, required: false, default: undefined },
  disabled: { type: Boolean, default: false },
  resourceId: { type: Number, default: undefined },
})

const emit = defineEmits(['change', 'update:modelValue'])
const { t } = useI18n()

// Make Moment available in template
const MomentRef = Moment

// Fetch initial data on mount
const { user } = useAuthComputed()

// Computed property for two-way binding
const data = computed({
  get() {
    return props.modelValue
  },
  set(value) {
    emit('update:modelValue', value)
  },
})

// Watch for external changes to modelValue
// watch(() => props.modelValue, (newValue) => {
//   if (newValue) {
//     data.value = newValue;
//   }
// }, { immediate: true });

onMounted(() => {
  getDelegateApprovalApi(props.resourceId ? props.resourceId : (user.value || {}).id).then(
    (apiData) => {
      data.value = apiData
      emit('update:modelValue', apiData)
    }
  )
})
</script>
