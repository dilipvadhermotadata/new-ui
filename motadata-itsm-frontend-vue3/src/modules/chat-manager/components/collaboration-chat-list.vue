<template>
  <MRow class="h-full flex flex-1 flex-col min-h-0" :gutter="0">
    <MCol class="flex-1 flex">
      <FlotoCrudContainer ref="paginatedCrudRef" :fetch-fn="fetchFn" :columns="columns" as-table>
        <template v-slot:technician="{ item }">
          <td>
            <template v-if="user.id === item.user.id">
              <FlotoTechnicianPicker
                v-if="item.technicians.length > 1"
                :model-value="item.technicians"
                multiple
                as-tag
                disabled
              />
              <FlotoTechnicianPicker
                v-else-if="item.technicians.length === 1"
                :model-value="item.technicians[0]"
                disabled
              />
              <span v-else>---</span>
            </template>
            <FlotoTechnicianPicker v-else :model-value="item.user.id" disabled />
          </td>
        </template>
        <template v-slot:action="{ item }">
          <td>
            <MButton variant="transparent" class="small-icon-button" @click="activeRoom = item">
              <MIcon name="eye" />
            </MButton>
          </td>
        </template>
      </FlotoCrudContainer>
    </MCol>
    <ChatHistory
      v-if="activeRoom"
      :collaborator-id="
        user.id === activeRoom.user.id ? activeRoom.user.id : activeRoom.technicians[0]
      "
      :chat-technician-id="
        user.id === activeRoom.user.id ? activeRoom.user.id : activeRoom.technicians[0]
      "
      :room="{
        ...activeRoom,
        ...(user.id === activeRoom.user.id
          ? {
              user: technicianOptions.find((o) => o.id === activeRoom.technicians[0]),
            }
          : {}),
      }"
      @hide="activeRoom = null"
    />
  </MRow>
</template>

<script setup>
import { ref, computed } from 'vue'
import { useI18n } from '@/composables/useI18n'
import { useAuthComputed } from '@/state/auth'
import { useTechnicianComputed } from '@/state/technician/helpers'
import { getChatCollaborationsApi } from '@/components/chat/chat-api'
import ChatHistory from './chat-history.vue'

// AIDEV-NOTE: Migrated from Vue 2 - 2025-01-24
// Original: /vue2-code/src/modules/chat-manager/components/collaboration-chat-list.vue
// Changes: Converted to Composition API, using FlotoCrudContainer

defineOptions({
  name: 'CollaborationChatList',
})

const { t } = useI18n()
const { user } = useAuthComputed()
const { users: technicianOptionsRef } = useTechnicianComputed()

// State
const activeRoom = ref(null)

// Computed
const technicianOptions = computed(() => technicianOptionsRef.value || [])

// Columns definition
const columns = [
  { key: 'technician', name: t('technician') },
  { key: 'action', name: t('action'), width: '250px' },
]

// Methods
const fetchFn = (limit, offset) => {
  return getChatCollaborationsApi(limit, offset)
}
</script>
