<template>
  <div class="flex flex-col">
    <MRow>
      <MCol :size="12">
        <FlotoFormItem
          id="text-input"
          rules="required"
          class="w-full"
          :model-value="conversation.conversationDetails"
        >
          <FlotoRichEditor
            ref="editorRef"
            v-model="conversation.conversationDetails"
            auto-focus
            :rows="richBoxRows"
            :affix-toolbar="false"
            :toolbar="editorToolbar"
            :enable-mention="enableMention"
            :placeholder="tc('start_typing')"
            :max-height="350"
            class="flex-1 mb-1 conversation-action-add-box"
          >
            <template v-slot:attachments-list>
              <div
                :class="{
                  'border-top': conversation.conversationFileAttachments.length > 0,
                }"
                class="px-2 pb-2"
              >
                <FlotoAttachment v-model="conversation.conversationFileAttachments" only-list />
              </div>
            </template>
            <template v-slot:extra-actions>
              <InsertResponseTemplate
                v-if="allowTemplates"
                hide-suggested-response-template
                :resource="resource"
                @selected="handleInsertTemplate"
              />
              <InsertKnowledge
                v-if="allowKnowledges"
                hide-suggested-knowledge
                :resource="resource"
                @selected="handleInsertKnowledge"
              />
              <EditorButton :title="t('insert_attachment')">
                <FlotoAttachment
                  v-model="conversation.conversationFileAttachments"
                  :show-label="false"
                  :show-upload-list="false"
                  as-link
                />
              </EditorButton>
              <MCheckbox
                v-if="allowConsiderAsFirstResponse"
                id="consider-note-as-first-response-checkbox"
                :checked="conversation.conversationConsiderAsFirstResponse"
                class="mx-2"
                @update:model-value="
                  emit('change', { conversationConsiderAsFirstResponse: $event })
                "
                @change="emit('change', { conversationConsiderAsFirstResponse: $event })"
              >
                <span class="text-neutral-darker">{{ tc('consider_note_as_first_response') }}</span>
              </MCheckbox>
            </template>
          </FlotoRichEditor>
        </FlotoFormItem>
      </MCol>
    </MRow>
  </div>
</template>

<script setup>
import { useI18n } from '@/composables/useI18n'
import InsertKnowledge from '@components/conversation/insert-knowledge.vue'
import InsertResponseTemplate from '@components/conversation/insert-response-template.vue'
import { ref } from 'vue'

import EditorButton from '@components/editor/editor-button.vue'

defineOptions({ name: 'ConversationActionAddBox' })

const props = defineProps({
  resource: {
    type: Object,
    default() {
      return {}
    },
  },
  conversation: {
    type: Object,
    default() {
      return {}
    },
  },
  allowTemplates: { type: Boolean, default: false },
  allowKnowledges: { type: Boolean, default: false },
  richBoxRows: { type: Number, default: 5 },

  editorToolbar: { type: Boolean, default: true },

  enableMention: { type: Boolean, default: true },
  allowConsiderAsFirstResponse: { type: Boolean, default: false },
  action: {
    type: Object,
    required: true,
    default() {
      return {}
    },
  },
  crossModuleActionType: {
    type: Object,
    default() {
      return {}
    },
  },
})

const emit = defineEmits(['change'])

const { t, tc } = useI18n()

const editorRef = ref(null)

function handleInsertTemplate(template) {
  emit('change', {
    conversationDetails: template.content,
    conversationFileAttachments: template.fileAttachments || [],
  })
}

function insertKnowledgeContent(data) {
  editorRef.value.insertHTML(data)
}

function handleInsertKnowledge(kb, link) {
  if (link) {
    const url = window.location.href
    let domain = new URL(url)
    const linkHtml = `<a href="${domain.origin}/support-portal/knowledge/${kb.id}" target="_blank" >
              ${domain.origin}/support-portal/knowledge/${kb.id}
            </a><br />`
    insertKnowledgeContent(linkHtml)
  } else {
    insertKnowledgeContent(kb.content)
    emit('change', {
      conversationFileAttachments: kb.fileAttachments || [],
    })
  }
}
</script>

<style lang="less" src="./conversation-action-add-box.less"></style>
