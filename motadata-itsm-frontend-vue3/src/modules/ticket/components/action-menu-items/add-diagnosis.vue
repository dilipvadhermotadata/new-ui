<template>
  <FlotoDrawerForm
    :open="showForm"
    width="60%"
    @submit="handleDiagnosisUpdate"
    @cancel="showForm = false"
  >
    <template #header>
      {{ t('add_value', { value: t('diagnosis') }) }}
    </template>
    <MRow :gutter="0">
      <MCol>
        <div class="flex">
          <FlotoFormItem
            v-model="text"
            id="text-input"
            rules="required"
            class="w-full"
            :validation-label="t('text')"
          >
            <FlotoRichEditor
              :key="renderCount"
              ref="editorRef"
              v-model="text"
              auto-focus
              :name="t('text')"
              :rows="8"
              :affix-toolbar="false"
              :placeholder="t('start_typing')"
              :max-height="500"
              class="flex-1 mb-1"
            />
          </FlotoFormItem>
        </div>
        <MCol class="mb-3 px-2">
          <FlotoAttachment v-model="attachments" only-list />
        </MCol>
        <MCol class="mb-3 px-2 flex">
          <FlotoAttachment
            v-model="attachments"
            :show-upload-list="false"
            @file-list-updated="fileList = $event"
          />
          <InsertResponseTemplate
            ref="insertResponseTemplateDrawer"
            :resource="{}"
            :allow-suggested-response-template="false"
            @selected="handleInsertTemplate"
          >
            <template #trigger="{ showDrawer }">
              <MTooltip>
                <template #trigger>
                  <MButton
                    variant="neutral-light"
                    class="mx-1"
                    :shadow="false"
                    shape="circle"
                    @click="showDrawer"
                  >
                    <MIcon name="window-restore" />
                  </MButton>
                </template>
                {{ t('insert_from_template') }}
              </MTooltip>
            </template>
          </InsertResponseTemplate>
          <InsertKnowledge
            ref="insertKnowledgeDrawer"
            :resource="{}"
            :hide-suggested-knowledge="true"
            @selected="handleInsertKnowledge"
          >
            <template #trigger="{ showDrawer }">
              <MTooltip>
                <template #trigger>
                  <MButton
                    variant="neutral-light"
                    class="mx-1"
                    :shadow="false"
                    shape="circle"
                    @click="showDrawer"
                  >
                    <MIcon name="lightbulb-on" />
                  </MButton>
                </template>
                {{ t('insert_knowledge') }}
              </MTooltip>
            </template>
          </InsertKnowledge>
        </MCol>
      </MCol>
    </MRow>
    <template #actions="{ submit, hide }">
      <MButton id="update-btn" :loading="processing" @click="submit">
        {{ t('update') }}
      </MButton>
      <MButton id="cancel-btn" variant="default" @click="hide">
        {{ t('cancel') }}
      </MButton>
    </template>
  </FlotoDrawerForm>
</template>

<script setup>
import { ref } from 'vue'
import { useI18n } from '@/composables/useI18n'
import { bulkUpdateDiagnosisApi } from '../../ticket-api'
import InsertResponseTemplate from '@/components/conversation/insert-response-template.vue'
import InsertKnowledge from '@/components/conversation/insert-knowledge.vue'

defineOptions({
  name: 'AddDiagnosis',
})

// Props
const props = defineProps({
  selectedIds: { type: Array, required: true },
  moduleName: { type: String, required: true },
})

// Emits
const emit = defineEmits(['trigger', 'done', 'bulk-update-error'])

// Composables
const { t } = useI18n()

// Data
const renderCount = ref(1)
const showForm = ref(false)
const processing = ref(false)
const text = ref('')
const attachments = ref([])
const fileList = ref([])

// Template refs
const editorRef = ref(null)
const insertResponseTemplateDrawer = ref(null)
const insertKnowledgeDrawer = ref(null)

// Methods
// The drawer stays mounted between bulk edits, so each open must start clean
// or the previous diagnosis text and attachments get resubmitted.
const openForm = () => {
  text.value = ''
  attachments.value = []
  fileList.value = []
  renderCount.value += 1
  processing.value = false
  showForm.value = true
}

const triggerAction = () => {
  emit('trigger')
  setTimeout(openForm, 400)
}

const handleInsertTemplate = (template) => {
  text.value = template.content
  attachments.value = template.fileAttachments
  renderCount.value = renderCount.value + 1
  insertResponseTemplateDrawer.value?.hideDrawer?.()
}

const insertKnowledgeContent = (data) => {
  if (editorRef.value) {
    editorRef.value.addContentAtCurrentPosition?.(data)
    editorRef.value.focus?.()
  }
  if (insertKnowledgeDrawer.value) {
    insertKnowledgeDrawer.value.hideDrawer()
  }
}

const handleInsertKnowledge = (kb, link) => {
  if (link) {
    const url = window.location.href
    let domain = new URL(url)
    const linkHtml = `<a href="${domain.origin}/support-portal/knowledge/${kb.id}" target="_blank" >
                  ${domain.origin}/support-portal/knowledge/${kb.id}
                </a><br />`
    insertKnowledgeContent(linkHtml)
  } else {
    insertKnowledgeContent(kb.content)
    attachments.value = kb.fileAttachments || []
  }
  renderCount.value = renderCount.value + 1
}

const handleDiagnosisUpdate = () => {
  if (!text.value) {
    return
  }
  processing.value = true
  const data = {
    diagnosis: text.value,
    diagnosisFileAttachments: attachments.value,
  }
  bulkUpdateDiagnosisApi(props.moduleName, props.selectedIds, data)
    .then((response) => {
      emit('bulk-update-error', response.failed || [])
      showForm.value = false
      emit('done')
    })
    .finally(() => {
      processing.value = false
    })
}

defineExpose({
  open: openForm,
  triggerAction,
})
</script>
