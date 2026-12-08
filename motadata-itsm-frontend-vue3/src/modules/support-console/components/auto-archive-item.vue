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
          {{ requestArchive.status ? t('enabled') : t('disabled') }}
        </FlotoFormItemReadOnly>
      </MCol>
      <MCol :size="4">
        <FlotoFormItemReadOnly :label="tc('last_execution_time')">
          <template v-if="requestArchive.lastFiredTime">
            {{ datetime(requestArchive.lastFiredTime) }}
          </template>
          <template v-else> --- </template>
        </FlotoFormItemReadOnly>
      </MCol>
      <MCol :size="4">
        <FlotoFormItemReadOnly :label="tc('next_execution_time')">
          <template v-if="requestArchive.nextFireTime">
            {{ datetime(requestArchive.nextFireTime) }}
          </template>
          <template v-else> --- </template>
        </FlotoFormItemReadOnly>
      </MCol>
      <MCol :size="4">
        <FlotoFormItemReadOnly :label="__t('schedule_type')">
          {{ requestArchive.frequency ? tc(requestArchive.frequency) : '---' }}
        </FlotoFormItemReadOnly>
      </MCol>
      <MCol :size="4">
        <FlotoFormItemReadOnly :label="tc('status')">
          <FlotoDropdownPicker
            v-model="requestArchive.statusId"
            disabled
            text-only
            :options="statusOptions"
          />
        </FlotoFormItemReadOnly>
      </MCol>
      <MCol :size="4">
        <FlotoFormItemReadOnly :label="__t('eligibility_date')">
          {{ requestArchive.dateField ? __t(requestArchive.dateField) : '---' }}
        </FlotoFormItemReadOnly>
      </MCol>
      <MCol :size="4">
        <FlotoFormItemReadOnly :label="__t('duration_before')">
          {{ requestArchive.durationBefore || '---' }} ({{
            requestArchive.durationBeforeUnit || '---'
          }})
        </FlotoFormItemReadOnly>
      </MCol>
      <MCol :size="4">
        <FlotoFormItemReadOnly :label="tc('execution_complete_time')">
          {{
            !requestArchive.executionCompleteTime
              ? '---'
              : datetime(requestArchive.executionCompleteTime)
          }}
        </FlotoFormItemReadOnly>
      </MCol>
      <MCol v-if="moduleName === Constants.PROJECT" :size="4">
        <FlotoFormItemReadOnly :label="tc('associated_task_archive')">
          {{
            requestArchive.attributes && requestArchive.attributes.archiveTask
              ? t('enabled')
              : t('disabled')
          }}
        </FlotoFormItemReadOnly>
      </MCol>
    </MRow>
  </div>
</template>

<script setup>
import { useI18n } from '@/composables/useI18n'
import Constants from '@constants'
import datetime from '@/filters/datetime'

defineOptions({ name: 'AutoArchiveItem' })

defineProps({
  requestArchive: { type: Object, required: true },
  markBgColor: { type: Boolean, default: true },
  disabled: { type: Boolean, default: false },
  statusOptions: { type: Array, default: () => [] },
  moduleName: { type: String, required: true },
})

const { t, tc, __t } = useI18n()
</script>
