<template>
  <DetailMetaRow :entries="metaEntries">
    <!-- Same hook asset movement and ticket use for a person: the entry carries
         no text value and the drawer renders the name. -->
    <template #entry-icon="{ entry }">
      <FlotoUserDrawer
        v-if="entry.key === 'owner'"
        show-avatar
        :size="16"
        :disabled="true"
        :user-id="resource.owner"
      />
      <FlotoDot v-else-if="entry.color" :size="8" :bg="entry.color" />
    </template>
  </DetailMetaRow>
</template>

<script setup>
import { computed } from 'vue'
import { useI18n } from '@/composables/useI18n'
import datetime from '@/filters/datetime'
import DetailMetaRow from '@/components/detail-card/detail-meta-row.vue'
import { LIVE } from '@/modules/user-survey/helpers/utils'
import {
  SURVEY_STATUS_LABEL_KEY,
  surveyStatusColor,
} from '@/modules/user-survey/helpers/options-map'

defineOptions({ name: 'UserSurveyPrimaryRowV2' })

const props = defineProps({
  resource: { type: Object, required: true },
  moduleName: { type: String, required: true },
})

const { t, tc } = useI18n()

const STATUS_COLOR = surveyStatusColor()

// Legacy duration printed the absolute values; the server can store them signed.
const surveyDate = (ts) => (ts ? datetime(Math.abs(ts)) : '---')
const count = (v) => (v != null ? String(v) : '---')

const metaEntries = computed(() => {
  const r = props.resource
  const statusKey = SURVEY_STATUS_LABEL_KEY[r.surveyStatus]
  const entries = [
    { key: 'createdAt', label: t('created'), value: r.createdAt ? datetime(r.createdAt) : '---' },
    {
      key: 'status',
      label: tc('status'),
      value: statusKey ? t(statusKey) : '---',
      color: STATUS_COLOR[r.surveyStatus],
    },
    r.owner
      ? { key: 'owner', label: tc('assignee') }
      : { key: 'owner-empty', label: tc('assignee'), value: '---' },
    { key: 'surveyStartDate', label: t('survey_start_date'), value: surveyDate(r.surveyStartDate) },
    { key: 'surveyEndDate', label: t('survey_end_date'), value: surveyDate(r.surveyEndDate) },
  ]
  // The legacy response-count boxes, shown while the survey is collecting responses.
  if (r.surveyStatus === LIVE) {
    entries.push(
      { key: 'totalRequests', label: tc('total_requests'), value: count(r.totalRequests) },
      {
        key: 'receivedResponses',
        label: tc('received_responses'),
        value: count(r.receivedResponses),
      },
      { key: 'pendingResponses', label: tc('pending_responses'), value: count(r.pendingResponses) },
      { key: 'completion', label: tc('completion'), value: count(r.completion) }
    )
  }
  return entries
})
</script>
