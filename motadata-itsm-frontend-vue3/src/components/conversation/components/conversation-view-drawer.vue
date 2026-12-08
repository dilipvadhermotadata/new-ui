<template>
  <FlotoAnchorLink :aria-label="tc('view')" @click="triggerAction">
    <slot name="trigger">
      <MTooltip>
        <template v-slot:trigger>
          <MIcon name="lucide-eye" class="action-menu-icon" />
        </template>
        {{ tc('view') }}
      </MTooltip>
    </slot>
    <FlotoDrawer :open="showDrawer" @hide="hideDrawer">
      <template v-slot:title>
        <slot name="title">
          {{ tc('remarks') }}
        </slot>
      </template>
      <Conversation
        v-if="conversation"
        :id="conversation.id"
        :key="conversation.id"
        disabled
        :type="conversation.type"
        :can-edit="false"
        :can-delete="false"
        :is-private="conversation.isPrivate"
        :text="conversation.text"
        :created-at="conversation.createdAt"
        :attachments="conversation.fileAttachments"
        :owner="conversation.owner"
        :rating="conversation.rating"
        :field-value-details="conversation.fieldValueDetails"
        :subject="conversation.subject"
        :email-ids="conversation.emailIds"
        :cc-email-ids="conversation.ccEmailIds"
        use-private-indicator
        :inline-edit="false"
        :is-draft="conversation.conversationState === 'draft'"
      />
      <template v-slot:actions="{ hide }">
        <MButton variant="default" @click="hide">
          {{ t('done') }}
        </MButton>
      </template>
    </FlotoDrawer>
  </FlotoAnchorLink>
</template>
<script setup>
import { ref } from 'vue'
import Conversation from '../conversation.vue'
import { getConversationApi } from '../api'
import { useI18n } from '@/composables/useI18n'

const { t, tc } = useI18n()

const props = defineProps({
  conversationId: { type: Number, required: true },
})

const emit = defineEmits(['trigger'])

const showDrawer = ref(false)
const conversation = ref(null)

const triggerAction = () => {
  emit('trigger')
  // show modal after dropdown is hide
  getConversation()
  setTimeout(() => {
    showDrawer.value = true
  }, 400)
}

const hideDrawer = () => {
  showDrawer.value = false
}

const getConversation = () => {
  return getConversationApi(props.conversationId).then((data) => {
    conversation.value = data
  })
}
</script>
