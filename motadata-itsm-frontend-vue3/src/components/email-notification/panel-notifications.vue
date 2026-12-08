<template>
  <FlotoScrollView class="panel-notifications h-full" suppress-x>
    <EmailNotificationContainer
      ref="containerRef"
      :resource="resource"
      :resource-id="resourceId"
      :module-name="moduleName"
      :disabled="disabled"
      :watcher="watcher"
      :sticky-search="false"
      skeleton="card-list"
    >
      <!-- The container's own built-in add-controls row is suppressed here
           (empty override) — the send-email trigger instead lives in the
           shared panel header (sidebar-v2/index.vue), sharing one row with
           the panel title, reached via the `openCompose` exposed below. -->
      <template #add-controls />
      <template #empty-state="{ openCompose }">
        <!-- The two lifecycle hooks below are what tell the panel header its
             "+" should stand down: this slot renders exactly when the list is
             empty, and the #item one below exactly when it is not — including
             after a compose, which the container satisfies by appending to the
             list rather than re-fetching. -->
        <DetailEmptyState
          icon="lucide-mail"
          :title="t('no_notifications_yet')"
          :subtitle="t('no_notifications_yet_subtitle')"
          @vue:mounted="isEmpty = true"
        >
          <template v-if="!disabled" #actions>
            <MButton variant="outline" @click="openCompose()">
              <MIcon name="lucide-mail" size="sm" />
              {{ t('send_email') }}
            </MButton>
          </template>
        </DetailEmptyState>
      </template>

      <template #item="{ item }">
        <NotificationItem :notification="item" @vue:mounted="isEmpty = false" />
      </template>
    </EmailNotificationContainer>
  </FlotoScrollView>
</template>

<script setup>
import { ref } from 'vue'
import { useI18n } from '@/composables/useI18n'
import EmailNotificationContainer from '@/components/email-notification/email-notification-container.vue'
import DetailEmptyState from '@/components/detail-empty-state/detail-empty-state.vue'
import NotificationItem from './notification-item.vue'

defineOptions({
  name: 'PanelNotifications',
})

defineProps({
  resource: { type: Object, required: true },
  resourceId: { type: Number, required: true },
  moduleName: { type: String, required: true },
  disabled: { type: Boolean, default: false },
  /** Defaults for a new email (recipients, body) — modules that used to pre-fill
   *  the Notifications tab pass the same object here. */
  watcher: { type: Object, default: () => ({}) },
})

const { t } = useI18n()

const containerRef = ref(null)

// Starts true so the header's "+" stays down through the first fetch — the empty
// state carries its own "Send Email", and showing both is two controls for one action.
const isEmpty = ref(true)

defineExpose({
  isEmpty,
  openCompose: () => containerRef.value?.openCompose?.(),
})
</script>

<style scoped>
/* PerfectScrollbar's own element carries no height (nothing styles `.ps`), so
   every `h-full` below it in the crud container resolved against `auto` and the
   panel's height stopped here. Without it the empty state below cannot fill,
   and the list cannot scroll against a bounded box either. */
/* Items carry only a top margin, so the tail of the list needs the panel's own
   bottom inset from here. */
.panel-notifications :deep(.ps-container) {
  height: 100%;
  padding-bottom: var(--sv2-panel-gap);
}
</style>
