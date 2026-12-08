<template>
  <FlotoContentLoader :loading="loading" class="h-full">
    <MRow :gutter="16">
      <!-- LEFT CARD — LIFECYCLE DETAILS -->
      <MCol :span="12" class="flex">
        <MCard class="flex-1 h-full flex flex-col mb-0">
          <!-- Title + Status -->
          <MRow :gutter="8" class="mb-3 items-center justify-between">
            <MCol :span="12">
              <h4 class="font-semibold">
                {{ t('support_lifecycle') }}
              </h4>
            </MCol>

            <MCol :span="12">
              <div class="flex items-center justify-end" :style="{ color: statusColor }">
                <template v-if="eosl.eoslStatus">
                  <FlotoDot :bg="statusColor" class="mr-2" />
                  <span class="font-medium">{{ t(eosl.eoslStatus) }}</span>
                </template>
                <template v-else>
                  <span class="font-medium">{{ t('not_available') }}</span>
                </template>
              </div>
            </MCol>
          </MRow>

          <!-- DYNAMIC LIFECYCLE ROWS -->
          <MRow :gutter="16" class="justify-between">
            <template v-for="(item, index) in lifecycleRows" :key="index">
              <MCol :span="12">
                <p class="text-neutral">
                  {{ t(item.label) }}
                  <span v-if="item.suffix">{{ item.suffix }}</span>
                </p>
              </MCol>

              <MCol :span="12">
                <p class="text-neutral text-right">
                  {{ item.value ? datetime(item.value, null, false) : t('not_available') }}
                </p>
              </MCol>
            </template>
          </MRow>
        </MCard>
      </MCol>

      <!-- RIGHT CARD — SUPPORT REMAINING -->
      <MCol :span="12" class="flex">
        <MCard class="flex-1 h-full flex flex-col mb-0">
          <h4 class="font-semibold mb-3">
            {{ t('support_remaining') }}
          </h4>

          <!-- DYNAMIC SUPPORT REMAINING ROWS -->
          <MRow :gutter="16" class="justify-between">
            <template v-for="(item, index) in remainingSupportRows" :key="index">
              <MCol :span="12">
                <p class="text-neutral">{{ t(item.label) }}:</p>
              </MCol>
              <MCol :span="12">
                <p class="text-neutral text-right">
                  {{ formatSupportDuration(item.value) }}
                </p>
              </MCol>
            </template>
          </MRow>
        </MCard>
      </MCol>

      <!-- TIMELINE -->
      <MCol :span="24" class="mt-10">
        <MCard>
          <h4 class="font-semibold mb-2">
            {{ t('support_lifecycle_timeline') }}
          </h4>
          <p class="text-neutral mb-4">
            {{ t('support_lifecycle_timeline_help') }}
          </p>

          <SupportLifecycleTimeline
            :release-date="eosl.releaseDate"
            :end-of-active-support="eosl.endOfActiveSupportDate"
            :end-of-life="eosl.endOfLifeDate"
            :end-of-extended-support="eosl.endOfExtendedSupportDate"
            :long-term-support-date="eosl.longTermSupportDate"
            :lts-support="eosl.ltsSupport"
          />
        </MCard>
      </MCol>
    </MRow>
  </FlotoContentLoader>
</template>

<script setup>
import { computed } from 'vue'
import SupportLifecycleTimeline from './support-lifecycle-timeline.vue'
import datetime from '@/filters/datetime'
import duration from '@/filters/duration'
import { useI18n } from '@/composables/useI18n'

const props = defineProps({
  resource: { type: Object, required: true },
  eoslData: { type: Object, default: () => ({}) },
  loading: { type: Boolean, default: false },
})

const { t } = useI18n()

const eosl = computed(() => props.eoslData ?? {})

/* LIFECYCLE ROW DEFINITIONS (DYNAMIC) */
const lifecycleRows = computed(() => [
  { label: 'release_date', value: eosl.value.releaseDate },
  { label: 'end_of_active_support', value: eosl.value.endOfActiveSupportDate },
  { label: 'end_of_life', value: eosl.value.endOfLifeDate, suffix: '(EOL)' },
  {
    label: 'end_of_extended_support',
    value: eosl.value.endOfExtendedSupportDate,
  },
  {
    label: 'long_term_support',
    value: eosl.value.longTermSupportDate,
    suffix: '(LTS)',
  },
])

/* REMAINING SUPPORT ROWS */
const remainingSupportRows = computed(() => [
  { label: 'active_support', value: eosl.value.activeSupportDuration },
  { label: 'extended_support', value: eosl.value.extendedSupportDuration },
])

const statusColor = computed(() => {
  const status = (eosl.value.eoslStatus || '').toLowerCase()

  const map = {
    discontinued: 'var(--secondary-red)',
    end_of_life: 'var(--secondary-red)',
    end_of_extended_support: 'var(--secondary-orange)',
    end_of_active_support: 'var(--secondary-orange)',
    active: 'var(--secondary-green)',
  }

  for (const key in map) {
    if (status === key || status.includes(key)) {
      return map[key]
    }
  }

  return 'var(--neutral-regular)'
})

/* SUPPORT DURATION FORMATTER */
const formatSupportDuration = (value) => {
  if (!value) return t('not_available')
  const text = duration(Math.abs(value), null, false, true)
  return value < 0
    ? `${t('expired_value_ago', { value: text })}`
    : `${t('value_left', { value: text })}`
}
</script>

<style lang="less" scoped>
.@{ant-prefix}-card {
  background-color: var(--page-background-color) !important;
}
</style>
