<template>
  <FlotoDrawer
    :open="open"
    :scrolled-content="false"
    width="40%"
    @update:open="$emit('update:open', $event)"
  >
    <template #title>
      <div class="min-w-0">
        <div class="text-ellipsis">{{ t('ssl_audit_log') }}</div>
        <div class="text-xs text-neutral-light font-normal leading-tight mt-0.5">
          {{ t('all_certificate_activity') }}
        </div>
      </div>
    </template>

    <div class="flex flex-col h-full">
      <div class="flex flex-col flex-1 min-h-0">
        <FlotoCrudContainer
          :fetch-fn="fetchAuditItems"
          :as-table="false"
          show-no-data
          scrollable
          scroll-suppress-x
          :immediate="true"
        >
          <template #list-items="{ items }">
            <MRow :gutter="0">
              <MCol class="my-2">
                <MTimeline mode="left" class="!pl-2">
                  <MTimelineItem v-for="item in items" :key="item.id">
                    <template #dot>
                      <MIcon name="circle" class="text-neutral-light" />
                    </template>
                    <div class="flex flex-wrap items-center gap-1">
                      <FlotoUserDrawer
                        v-if="item.technicianId"
                        show-avatar
                        :user-id="item.technicianId"
                        :sync-data-with-trigger="false"
                      />
                      <span v-else class="font-semibold">{{ tc('system') }}</span>
                      <span class="!text-[var(--page-text-color)]">{{ item.text }}</span>
                      <FlotoDotSeparator class="ml-2" />
                      <span class="text-regular mx-1">
                        <small
                          >{{ formatDate(item.createdAt) }} ({{
                            formatTimeAgo(item.createdAt)
                          }})</small
                        >
                      </span>
                    </div>
                  </MTimelineItem>
                </MTimeline>
              </MCol>
            </MRow>
          </template>
        </FlotoCrudContainer>
      </div>
    </div>
  </FlotoDrawer>
</template>

<script setup>
import { useI18n } from '@/composables/useI18n'
import datetime from '@/filters/datetime'
import timeago from '@/filters/timeago'
import { getSslAuditApi } from '../../ssl-certificate-api'

defineOptions({ name: 'SslAuditLogDrawer' })

defineProps({
  open: { type: Boolean, default: false },
})

defineEmits(['update:open'])

const { t, tc } = useI18n()

function fetchAuditItems(limit, offset) {
  return getSslAuditApi(limit, offset)
}

function formatDate(value) {
  return datetime(value)
}

function formatTimeAgo(value) {
  return timeago(value)
}
</script>
