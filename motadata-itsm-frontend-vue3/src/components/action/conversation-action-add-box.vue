<template>
  <div class="flex flex-col">
    <MRow v-if="action.crossModuleAction">
      <MCol>
        <FlotoFormItem
          id="copy_from_parent"
          class="switch-form-item"
          :label="tc('copy_from_module', { module: crossModuleActionType.text })"
        >
          <MSwitch
            :checked="localConversation.conversationCopyFromParent"
            class="mr-2"
            size="small"
            @change="localConversation.conversationCopyFromParent = $event"
          />
        </FlotoFormItem>
      </MCol>
    </MRow>
    <MRow v-if="!localConversation.conversationCopyFromParent">
      <MCol :size="12">
        <FlotoFormItem
          id="text-input"
          :model-value="localConversation.conversationDetails"
          rules="required"
          class="w-full"
          :label="t('content')"
        >
          <FlotoRichEditor
            :key="renderCount"
            ref="editorRef"
            v-model="localConversation.conversationDetails"
            auto-focus
            :name="t('content')"
            :rows="richBoxRows"
            :affix-toolbar="false"
            :toolbar="editorToolbar"
            :enable-mention="enableMention"
            :placeholder="tc('start_typing')"
            :min-rows="computedEditorMinRows"
            :max-height="computedEditorMaxHeight"
            class="flex-1 mb-1"
          />
        </FlotoFormItem>
      </MCol>
      <MCol :size="12" class="mb-3 px-2 flex">
        <FlotoFormItem id="attachment-input" class="w-full" :validation-label="t('attachment')">
          <FlotoAttachment
            :key="renderCount"
            v-model="localConversation.conversationFileAttachments"
            class="mx-2"
            as-link
          />
        </FlotoFormItem>
      </MCol>
      <MCol :size="12" class="mb-3 px-2 flex flex-wrap">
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
        <MCheckbox
          v-if="allowConsiderAsFirstResponse"
          id="consider-note-as-first-response-checkbox"
          v-model:checked="localConversation.conversationConsiderAsFirstResponse"
          class="mx-2"
        >
          <span class="text-neutral">{{ tc('consider_note_as_first_response') }}</span>
        </MCheckbox>
      </MCol>
    </MRow>
  </div>
</template>
<script setup>
import InsertKnowledge from '@/components/conversation/insert-knowledge.vue'
import InsertResponseTemplate from '@/components/conversation/insert-response-template.vue'
import { useI18n } from '@/composables/useI18n'
import { computed, onBeforeUnmount, onMounted, reactive, ref } from 'vue'

defineOptions({ name: 'ConversationActionAddBox' })

const { t, tc } = useI18n()

const props = defineProps({
  resource: {
    type: Object,
    default: () => ({}),
  },
  conversation: {
    type: Object,
    default: () => ({}),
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
    default: () => ({}),
  },
  crossModuleActionType: {
    type: Object,
    default: () => ({}),
  },
})

const emit = defineEmits(['change'])

const localConversation = reactive({ ...props.conversation })

const renderCount = ref(1)
const editorRef = ref(null)
const viewportWidth = ref(typeof window !== 'undefined' ? window.innerWidth : 1360)
const viewportHeight = ref(typeof window !== 'undefined' ? window.innerHeight : 768)

const computedEditorMaxHeight = computed(() => {
  const minW = 1360
  const maxW = 1900
  const minH = 60
  const maxH = 350
  const w = viewportWidth.value || maxW
  let h
  if (w <= minW) h = minH
  else if (w >= maxW) h = maxH
  else {
    const t = (w - minW) / (maxW - minW)
    h = Math.round(minH + t * (maxH - minH))
  }
  const vhCap = Math.floor((viewportHeight.value || 600) * 0.45)
  return Math.min(h, vhCap)
})

const computedEditorMinRows = computed(() => {
  const lineHeight = 22
  const rows = Math.floor(computedEditorMaxHeight.value / lineHeight)
  return Math.max(4, rows)
})

let handleResize

onMounted(() => {
  handleResize = () => {
    viewportWidth.value = window.innerWidth || viewportWidth.value
    viewportHeight.value = window.innerHeight || viewportHeight.value
  }
  window.addEventListener('resize', handleResize, { passive: true })
})

onBeforeUnmount(() => {
  if (handleResize) {
    window.removeEventListener('resize', handleResize)
  }
})

function handleInsertTemplate(template) {
  emit('change', {
    conversationDetails: template.content,
    conversationFileAttachments: template.fileAttachments || [],
  })
  renderCount.value = renderCount.value + 1
}

function insertKnowledgeContent(data) {
  editorRef.value?.insertHTML(data)
}

function handleInsertKnowledge(kb, link) {
  if (link) {
    const url = window.location.href
    const domain = new URL(url)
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
  renderCount.value = renderCount.value + 1
}
</script>
