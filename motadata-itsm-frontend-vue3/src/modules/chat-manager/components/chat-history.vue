<template>
  <FlotoDrawer open @hide="$emit('hide')">
    <template #title>
      {{ tc('chat') }}
    </template>
    <div v-if="room.user" class="flex flex-col flex-1">
      <FlotoFixedView :gutter="0">
        <div class="h-100 flex flex-col">
          <div class="flex flex-col">
            <div class="flex items-center">
              <div>
                <FlotoUserAvatar :size="70" :avatar="room.user.avatar" />
              </div>
              <div class="ml-4">
                <h3 class="mb-0">
                  {{ room.user.name }}
                </h3>
                <small>
                  <a :href="`mailto:${room.user.email}`">
                    {{ room.user.email }}
                  </a>
                </small>
              </div>
            </div>
            <MDivider />
            <div class="flex flex-col">
              <h6 class="m-0 text-neutral-light">
                {{ tc('technician', room.technicians.length) }}
              </h6>
              <div class="flex items-center flex-wrap">
                <FlotoTechnicianPicker
                  v-if="technicianPickerProps"
                  v-bind="technicianPickerProps"
                  disabled
                />
              </div>
            </div>
          </div>
          <MDivider class="mb-2" />
          <div class="h-100 mb-4 rounded overflow-hidden flex flex-col">
            <div class="my-4 chat-area flex flex-col min-h-0">
              <AIBotChatMessages
                v-if="aiBot"
                show-no-data
                :owner="chatOwner"
                :room="room"
                :requester="room.user"
              />
              <ChatMessages
                v-else
                show-no-data
                :owner="chatOwner"
                :room="room"
                :requester="room.user"
              />
            </div>
          </div>
        </div>
      </FlotoFixedView>
    </div>
  </FlotoDrawer>
</template>

<script setup>
import { ref, computed, onMounted } from 'vue'
import { useI18n } from '@/composables/useI18n'
import { useAuthComputed } from '@/state/auth/helpers'
import { useTechnicianComputed } from '@/state/technician/helpers'
import { getUserApi } from '@/modules/users/users-api'
import ChatMessages from '@/components/chat/chat-box/chat-messages.vue'
import AIBotChatMessages from '@/components/chat/ai-bot/ai-bot-chat-messages.vue'

defineOptions({
  name: 'ChatHistory',
})

const props = defineProps({
  room: {
    type: Object,
    required: true,
  },
  collaboratorId: {
    type: Number,
    default: null,
  },
  chatTechnicianId: {
    type: Number,
    default: null,
  },
  aiBot: {
    type: Boolean,
    default: false,
  },
  myChatHistory: {
    type: Boolean,
    default: false,
  },
})

const emit = defineEmits(['hide'])

const { tc } = useI18n()
const { user } = useAuthComputed()
const { technician } = useTechnicianComputed()

// State
const chatTechnician = ref({})

const chatOwner = computed(() => {
  if (props.myChatHistory) {
    return user.value
  }
  return chatTechnician.value
})

const technicianPickerProps = computed(() => {
  if (props.collaboratorId) {
    return { modelValue: props.collaboratorId }
  }
  const techs = props.room?.technicians || []
  if (techs.length > 1) {
    return { modelValue: techs, multiple: true, asTag: true }
  }
  if (techs.length === 1) {
    return { modelValue: techs[0] }
  }
  return null
})

// Methods
const loadChatTechnician = async () => {
  const technicianId = props.chatTechnicianId || props.room.technicians[0]

  if (props.aiBot) {
    chatTechnician.value = props.room.user
    return
  }

  if (technicianId) {
    const technicianData = technician.value(technicianId)
    if (!technicianData?.id) {
      try {
        const userData = await getUserApi('technician', technicianId, {
          params: {
            archived: true,
          },
        })
        chatTechnician.value = userData
      } catch (error) {
        console.error('Failed to fetch technician:', error)
      }
    } else {
      chatTechnician.value = technicianData
    }
  }
}

// Lifecycle
onMounted(() => {
  loadChatTechnician()
})
</script>

<style scoped>
.chat-area {
  flex: 1;
  min-height: 0;
}
</style>
