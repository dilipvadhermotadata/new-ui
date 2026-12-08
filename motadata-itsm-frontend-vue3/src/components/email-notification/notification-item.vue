<template>
  <!-- Not SidebarCard/DetailCard: the Subject summary stays visible while
       collapsed, which an Ant collapse can't do — its body exists only open. -->
  <ResourceRowCard
    no-border
    activatable
    chevron
    :hover-tint="false"
    class="mx-4 mt-2 mb-0!"
    :open="expanded"
    :title="ownerUser?.name"
    @activate="expanded = !expanded"
  >
    <template #leading>
      <FlotoUserAvatar :size="24" icon="lucide-user" :user-id="notification.owner" />
    </template>

    <template #trailing>{{ datetime(notification.createdAt) }}</template>

    <!-- Kept on the expanded card too: it is the card's identity in the list,
         not a stand-in for the Subject row below. -->
    <template #subtitle>{{ notification.subject || dash }}</template>

    <template #body>
      <FieldRow :label="t('to')" class="py-0! min-h-0!">
        <span class="detail-value">{{ notification.emails.join(', ') || dash }}</span>
      </FieldRow>
      <FieldRow :label="t('subject')" class="py-0! min-h-0!">
        <span class="detail-value">{{ notification.subject || dash }}</span>
      </FieldRow>
      <FieldRow :label="t('technician_group')" class="py-0! min-h-0!">
        <span class="detail-value">{{ technicianGroupNames || dash }}</span>
      </FieldRow>
      <FieldRow :label="t('requester_group')" class="py-0! min-h-0!">
        <span class="detail-value">{{ requesterGroupNames || dash }}</span>
      </FieldRow>

      <!-- .ni-block stays as a class: the AiEditor :deep() rules below hang off
           it. Its own geometry is utilities. -->
      <div class="ni-block mt-2 border-t border-[var(--detail-border)] pt-2">
        <div class="mb-0.5 text-[length:var(--text-caption)] text-[var(--detail-text-secondary)]">
          {{ t('content') }}
        </div>
        <FlotoReadMore :height="6 * 20">
          <FlotoRichEditor :model-value="notification.content" :disabled="true" />
        </FlotoReadMore>
      </div>

      <div
        v-if="notification.attachments.length > 0"
        class="ni-block mt-2 border-t border-[var(--detail-border)] pt-2"
      >
        <div class="mb-0.5 text-[length:var(--text-caption)] text-[var(--detail-text-secondary)]">
          {{ tc('attachment', 2) }}
        </div>
        <FlotoAttachment :model-value="notification.attachments" disabled />
      </div>
    </template>
  </ResourceRowCard>
</template>

<script setup>
import { ref, computed, onMounted } from 'vue'
import { useUserGroupStore } from '@/state/user-group'
import { useI18n } from '@/composables/useI18n'
import { useTechnicianComputed, useTechnicianMethods } from '@/state/technician'
import datetime from '@/filters/datetime'
import ResourceRowCard from '@/components/detail-card/resource-row-card.vue'
import FieldRow from '@/components/detail-field-row/field-row.vue'

defineOptions({
  name: 'NotificationItem',
})

const props = defineProps({
  notification: { type: Object, required: true },
})

const userGroupStore = useUserGroupStore()
const { getRequesterGroupById, getTechnicianGroupById } = userGroupStore
const { tc, t } = useI18n()
const { technician } = useTechnicianComputed()
const { fetchTechnicians } = useTechnicianMethods()

const dash = '—'

const expanded = ref(false)

onMounted(async () => {
  fetchTechnicians()
  await userGroupStore.init()
})

const ownerUser = computed(() => technician.value(props.notification.owner) || {})

const technicianGroupNames = computed(() =>
  (props.notification?.technicianGroups || [])
    .map((id) => getTechnicianGroupById(id))
    .filter(Boolean)
    .map((group) => group.name)
    .join(', ')
)

const requesterGroupNames = computed(() =>
  (props.notification?.requesterGroups || [])
    .map((id) => getRequesterGroupById(id))
    .filter(Boolean)
    .map((group) => group.name)
    .join(', ')
)
</script>

<style scoped>
/* AiEditor's own white box reads as a card inside the grey one. !important
   because its stylesheet is injected unlayered and outranks any layer. */
.ni-block :deep(.aie-container),
.ni-block :deep(.editor-container) {
  background: transparent !important;
  border: none !important;
}

/* 2px, not 0, vertically: AiEditor derives its inline height from the vertical
   padding, so zeroing it collapses the box and FlotoReadMore measures no overflow. */
.ni-block :deep(.aie-content),
.ni-block :deep(.editor-container.disabled) {
  padding: 2px 0 !important;
}

/* Read-only: the toolbar row renders empty and contributes only its own padding. */
.ni-block :deep(.main-action-container) {
  display: none;
}

/* Disabled FlotoAttachment renders no trigger, but its empty inline-block upload
   wrapper still generates a line box above the chips. */
.ni-block :deep(.ant-upload-wrapper) {
  display: none;
}
</style>
