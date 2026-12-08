<template>
  <div
    class="p-4"
    :class="{
      'bg-gradient bordered border-neutral-light rounded': markBgColor,
    }"
  >
    <MRow>
      <MCol :size="4">
        <FlotoFormItemReadOnly :label="t('status')">
          {{ requestPurge.status ? t('enabled') : t('disabled') }}
        </FlotoFormItemReadOnly>
      </MCol>
      <MCol :size="4">
        <FlotoFormItemReadOnly :label="tc('last_execution_time')">
          <template v-if="requestPurge.lastFiredTime">
            {{ datetime(requestPurge.lastFiredTime) }}
          </template>
          <template v-else> --- </template>
        </FlotoFormItemReadOnly>
      </MCol>
      <MCol :size="4">
        <FlotoFormItemReadOnly :label="tc('next_execution_time')">
          <template v-if="requestPurge.nextFireTime">
            {{ datetime(requestPurge.nextFireTime) }}
          </template>
          <template v-else> --- </template>
        </FlotoFormItemReadOnly>
      </MCol>
      <MCol :size="4">
        <FlotoFormItemReadOnly :label="t('schedule_type')">
          {{ requestPurge.frequency ? tc(requestPurge.frequency) : '---' }}
        </FlotoFormItemReadOnly>
      </MCol>
      <MCol :size="4">
        <FlotoFormItemReadOnly :label="archivedSinceLabel">
          {{ requestPurge.durationBefore || '---' }} ({{
            requestPurge.durationBeforeUnit || '---'
          }})
        </FlotoFormItemReadOnly>
      </MCol>
      <MCol :size="4">
        <FlotoFormItemReadOnly :label="tc('execution_complete_time')">
          {{
            !requestPurge.executionCompleteTime
              ? '---'
              : datetime(requestPurge.executionCompleteTime)
          }}
        </FlotoFormItemReadOnly>
      </MCol>
    </MRow>
  </div>
</template>

<script setup>
import { computed } from 'vue'
import { useI18n } from '@/composables/useI18n'
import Constants from '@constants'
import datetime from '@/filters/datetime'

defineOptions({ name: 'AutoPurgeItem' })

const props = defineProps({
  requestPurge: { type: Object, required: true },
  markBgColor: { type: Boolean, default: true },
  disabled: { type: Boolean, default: false },
})

const { t, tc, __t } = useI18n()

const archivedSinceLabel = computed(() => {
  return [Constants.EMAIL_INCOMING_ADMIN_AUDIT, Constants.EMAIL_OUTGOING_ADMIN_AUDIT].indexOf(
    props.requestPurge.model
  ) >= 0
    ? __t('duration_before')
    : __t('archived_since')
})
</script>
