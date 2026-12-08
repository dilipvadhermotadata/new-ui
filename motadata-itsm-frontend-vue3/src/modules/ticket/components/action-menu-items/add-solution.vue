<template>
  <FlotoDrawerForm
    :open="showForm"
    width="60%"
    @submit="handleSolutionUpdate"
    @cancel="showForm = false"
  >
    <template #header>
      {{ t('add_solution') }}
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
            v-if="moduleName !== constants.PROBLEM"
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
  <FlotoConfirmModal
    :open="showConfirmModal"
    no-icon-shadow
    @hide="showConfirmModal = false"
    @confirm="handleFormSubmit(getResolveStatusId)"
    @cancel="handleCancelBulkUpdateStatus"
  >
    <template #icon>
      <MIcon name="check" class="w-full text-secondary-green" size="3x" />
    </template>
    <template #message>
      {{ t('ask_resolve_item', { item: t(moduleName) }) }}
    </template>
  </FlotoConfirmModal>
</template>

<script setup>
import { computed, ref } from 'vue'
import { useI18n } from '@/composables/useI18n'
import { useStatusComputed } from '@/state/status/helpers'
import { usePreferenceComputed } from '@/state/preference/helpers'
import constants from '@/constants'
import {
  bulkUpdateRequestSolutionApi,
  bulkUpdateProblemSolutionApi,
  bulkUpdateApi,
} from '../../ticket-api'
import InsertResponseTemplate from '@/components/conversation/insert-response-template.vue'
import InsertKnowledge from '@/components/conversation/insert-knowledge.vue'
import { useNotifications } from '@/composables/useNotifications'

defineOptions({
  name: 'AddSolution',
})

// Props
const props = defineProps({
  selectedIds: { type: Array, required: true },
  moduleName: { type: String, required: true },
})

// Emits
const emit = defineEmits(['trigger', 'done', 'bulk-update-error'])

// Stores
const status = useStatusComputed()
const { myAllowedModules } = usePreferenceComputed()

// Composables
const { t } = useI18n()
const { errorNotification } = useNotifications()

// Data
const renderCount = ref(1)
const showForm = ref(false)
const processing = ref(false)
const conversationType = ref({})
const text = ref('')
const attachments = ref([])
const showConfirmModal = ref(false)
const fileList = ref([])

// Template refs
const editorRef = ref(null)
const insertResponseTemplateDrawer = ref(null)
const insertKnowledgeDrawer = ref(null)

// Computed
const getResolveStatusId = computed(() => {
  if (
    [constants.REQUEST, constants.PROBLEM].indexOf(props.moduleName) >= 0 &&
    status[`${props.moduleName}FindStatus`]
  ) {
    return status[`${props.moduleName}FindStatus`].value('resolved').id
  }
  return undefined
})

// Methods
// The drawer stays mounted between bulk edits, so each open must start clean
// or the previous solution text and attachments get resubmitted.
const openForm = () => {
  text.value = ''
  attachments.value = []
  fileList.value = []
  renderCount.value += 1
  processing.value = false
  showConfirmModal.value = false
  showForm.value = true
}

const triggerAction = () => {
  emit('trigger')
  setTimeout(openForm, 400)
}

const handleFormSubmit = (resolveStatusId) => {
  if (resolveStatusId) {
    processing.value = true
    bulkUpdateApi(props.moduleName, props.selectedIds, {
      statusId: resolveStatusId,
    })
      .then((response) => {
        emit('bulk-update-error', response.failed || [])
        showConfirmModal.value = false
        showForm.value = false
        emit('done')
      })
      .catch(() => {
        processing.value = false
      })
  } else {
    showConfirmModal.value = false
    showForm.value = false
    emit('done')
  }
}

const handleInsertTemplate = (template) => {
  text.value = template.content
  attachments.value = template.fileAttachments
  renderCount.value = renderCount.value + 1
  if (insertResponseTemplateDrawer.value) {
    insertResponseTemplateDrawer.value.hideDrawer()
  }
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

const handleCancelBulkUpdateStatus = () => {
  showConfirmModal.value = false
  handleFormSubmit()
}

const handleSolutionUpdate = () => {
  if (text.value && myAllowedModules.value.indexOf('request.request_can_manage_solution') >= 0) {
    const data = {
      solution: text.value,
      solutionFileAttachments: attachments.value,
    }
    const apiFn =
      props.moduleName === constants.REQUEST
        ? bulkUpdateRequestSolutionApi
        : bulkUpdateProblemSolutionApi

    apiFn(props.selectedIds, data)
      .then((response) => {
        emit('bulk-update-error', response.failed || [])
      })
      .then(() => (showConfirmModal.value = true))
  } else {
    if (myAllowedModules.value.indexOf('request.request_can_manage_solution') === -1) {
      errorNotification(t('do_not_have_manage_solution_permission'))
    }
  }
}
defineExpose({ open: openForm })
</script>
