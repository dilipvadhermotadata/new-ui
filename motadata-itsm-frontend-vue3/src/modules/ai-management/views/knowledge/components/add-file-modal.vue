<template>
  <MModal
    v-model:visible="visible"
    :width="720"
    centered
    closable
    overlayClassName="upload-modal collapse-modal"
  >
    <!-- Title -->
    <template #title>
      <div>
        <h5 class="mb-0 font-medium">{{ t('add_files') }}</h5>
        <p class="text-muted font-light text-sm">
          {{ t('share_your_files_for_immediate_analysis') }}
        </p>
      </div>
    </template>

    <!-- Body -->
    <FlotoForm class="upload-body">
      <!-- Drop zone -->
      <p>{{ t('select_documents_to_add') }}</p>
      <div
        class="drop-zone flex flex-col items-center justify-center border-2 border-dashed border-neutral-light bg-neutral-lightest-fade px-4 py-10 rounded mb-2"
      >
        <div class="drop-content flex flex-col items-center justify-center gap-2">
          <div
            class="file-icon bg-secondary-red/10 p-2 rounded flex items-center justify-center w-10 h-10"
          >
            <MIcon name="conversation-note" size="xl" class="text-secondary-red" />
          </div>
          <p class="mb-1">
            <strong>{{ t('drop_your_files_here') }}</strong>
            {{ t('or_click_to_browse') }}
          </p>
          <p class="text-sm text-muted">
            {{ t('upload_up_to_n_documents_at_once', { n: 5 }) }}
          </p>

          <FlotoAttachment
            v-model="files"
            :multiple="true"
            :max-files="5"
            :allowed-extensions="['pdf', 'txt', 'docx']"
            :button-text="t('browse_files')"
            centered
          />

          <p class="text-xs text-muted mt-2">
            {{ t('accepted_formats') }}
          </p>
        </div>
      </div>

      <!-- Chunk Config Accordion -->
      <ChunkConfigAccordion
        v-model:maxChunkLength="maxChunkLength"
        v-model:chunkOverlap="chunkOverlap"
      />
      <template #submit>
        <span></span>
      </template>
    </FlotoForm>

    <!-- Footer -->
    <template #footer="{ cancel }">
      <MButton variant="default" @click="cancel"> {{ t('cancel') }} </MButton>
      <MButton :disabled="files.length === 0" :loading="addingFiles" @click="addFiles">
        {{ t('add_files') }}
      </MButton>
    </template>
  </MModal>
</template>

<script setup>
import { useI18n } from '@/composables/useI18n'
import { ref, computed, watch } from 'vue'
import { bulkCreateAiKnowledgeSourceApi } from '@/modules/ai-management/ai-management-api'
import ChunkConfigAccordion from './ChunkConfigAccordion.vue'

const props = defineProps({
  collectionId: {
    type: [Number, String],
    default: null,
  },
  visible: {
    type: Boolean,
    default: false,
  },
})

const visible = computed({
  get: () => props.visible,
  set: (val) => emit('update:visible', val),
})
const files = ref([])

const { t } = useI18n()
const emit = defineEmits(['add', 'refresh', 'update:visible'])

const delimiter = ref('\\n\\n')
const maxChunkLength = ref(1028)
const chunkOverlap = ref(128)

const addingFiles = ref(false)

watch(visible, (newValue) => {
  if (!newValue) {
    files.value = []
    maxChunkLength.value = 1028
    chunkOverlap.value = 128
  }
})

const addFiles = async () => {
  if (files.value.length === 0) return

  const flotoAttachment = files.value.map((file) => ({
    refFileName: file.refFileName,
    realName: file.realName || file.name,
  }))

  const payload = {
    aiKnowledgeSetId: parseInt(props.collectionId, 10),
    aiKnowledgeSource: 'floto_file',
    flotoAttachment,
    chunkConfig: {
      method: 'MarkdownChunker',
      size: maxChunkLength.value,
      overlap: chunkOverlap.value,
    },
  }

  addingFiles.value = true
  try {
    await bulkCreateAiKnowledgeSourceApi(payload)
    emit('refresh', 'floto_file')
    emit('add', files.value)

    // Reset and close
    files.value = []
    visible.value = false
  } catch (error) {
    console.error('Failed to add files:', error)
  } finally {
    addingFiles.value = false
  }
}

// expose control if needed
defineExpose({
  open: () => (visible.value = true),
  close: () => (visible.value = false),
})
</script>
