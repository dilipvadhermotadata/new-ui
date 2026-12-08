<template>
  <MComment>
    <template v-slot:content>
      <div class="bordered rounded overflow-hidden -ml-3">
        <MRow class="justify-between">
          <MCol>
            <span class="flex items-center p-3">
              <FlotoUserAvatar size="small" icon="lucide-user" :user-id="notification.owner" />
              <span class="ml-2">{{ ownerUser?.name }}</span>
            </span>
          </MCol>
          <MCol
            auto-size
            class="p-3 mx-2 !flex-none"
            :class="{ '!mr-auto': isRtl, '!ml-auto': !isRtl }"
          >
            <div class="text-light">
              <small>
                {{ datetime(notification.createdAt) }} ({{ timeago(notification.createdAt) }})
              </small>
            </div>
          </MCol>
        </MRow>
        <MDivider class="mt-0 mb-1" />
        <MRow class="p-3 notification">
          <MCol :size="12" class="mb-2">
            <small class="font-500">{{ notification.subject }}</small>
          </MCol>
          <MCol v-if="notification.emails.length" :size="4">
            <div class="text-light">
              <small>
                {{ tc('email_plural', 2) }}
              </small>
            </div>
            <div class="flex flex-wrap" style="row-gap: 4px">
              <MTag
                v-for="email in notification.emails"
                :key="email"
                :closable="false"
                class="cursor-default"
                variant="neutral-lighter"
              >
                {{ email }}
              </MTag>
            </div>
          </MCol>
          <MCol v-if="notification.technicianGroups.length" :size="4">
            <div class="text-light">
              <small>
                {{ t('technician_group') }}
              </small>
            </div>
            <div class="div flex flex-wrap" style="row-gap: 4px">
              <template v-for="technician in notification.technicianGroups">
                <MTag
                  v-if="requiredGroups[technician]"
                  :key="technician"
                  :closable="false"
                  class="cursor-default"
                  variant="neutral-lighter"
                >
                  {{ requiredGroups[technician].name }}
                </MTag>
              </template>
            </div>
          </MCol>
          <MCol v-if="notification.requesterGroups.length" :size="4">
            <div class="text-light">
              <small>
                {{ t('requester_group') }}
              </small>
            </div>
            <div class="flex flex-wrap" style="row-gap: 4px">
              <template v-for="requester in notification.requesterGroups">
                <MTag
                  v-if="requiredGroups[requester]"
                  :key="requester"
                  :closable="false"
                  class="cursor-default"
                  variant="neutral-lighter"
                >
                  {{ requiredGroups[requester].name }}
                </MTag>
              </template>
            </div>
          </MCol>
        </MRow>
        <MRow class="pt-0 p-3">
          <MCol>
            <div class="text-light">
              <small>
                {{ t('content') }}
              </small>
            </div>
            <div class="-mx-3">
              <FlotoReadMore :height="8 * 20">
                <FlotoRichEditor :model-value="notification.content" :disabled="true" />
              </FlotoReadMore>
            </div>
          </MCol>
        </MRow>
        <MRow :gutter="0">
          <MCol :size="12">
            <div v-if="notification.attachments.length > 0" class="pt-1 p-3 border-top">
              <FlotoAttachment :model-value="notification.attachments" disabled />
            </div>
          </MCol>
        </MRow>
      </div>
    </template>
  </MComment>
</template>

<script setup>
import { computed, ref, onMounted } from 'vue'
import { useUserGroupStore } from '@/state/user-group'
import { useI18n } from '@/composables/useI18n'
import { useTechnicianComputed, useTechnicianMethods, useTechnicianStore } from '@/state/technician'
import datetime from '@/filters/datetime'
import timeago from '@/filters/timeago'

// Define props
const props = defineProps({
  notification: { type: Object, required: true },
})

const userGroupStore = useUserGroupStore()
const { getRequesterGroupById, getTechnicianGroupById } = userGroupStore
const { tc, t } = useI18n()
const { technician } = useTechnicianComputed()
const { fetchTechnicians } = useTechnicianMethods()

// Initialize technician store if needed
onMounted(async () => {
  fetchTechnicians()
  // Ensure requester/technician groups are loaded so group names render
  await userGroupStore.init()
})

// Compute ownerUser
const ownerUser = computed(() => {
  return technician.value(props.notification.owner) || {}
})

// Compute requiredGroups reactively so it updates after store init
const requiredGroups = computed(() => {
  const map = {}
  const techGroups = props.notification?.technicianGroups || []
  const reqGroups = props.notification?.requesterGroups || []
  techGroups.forEach((groupId) => {
    const group = getTechnicianGroupById(groupId)
    if (group) map[groupId] = group
  })
  reqGroups.forEach((groupId) => {
    const group = getRequesterGroupById(groupId)
    if (group) map[groupId] = group
  })
  return map
})
</script>
