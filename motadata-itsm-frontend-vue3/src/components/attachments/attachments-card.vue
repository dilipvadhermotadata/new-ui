<template>
  <!-- One Attachments card for every rail: the shared DetailCard, one AttachmentChip
       per file in a single column, and the "+" picker as the card's header extra. -->
  <DetailCard
    collapsible
    :divided="false"
    class="sidebar-card"
    icon="lucide-paperclip"
    :title="tc('attachment', 2)"
    :count="attachments.length"
  >
    <!-- Ant shares one click handler across the header row, so the picker
         stops its own click or uploading would also toggle the card. -->
    <template v-if="!disabled" #header-extra>
      <span class="panel-att-add" @click.stop>
        <FlotoAttachment
          :model-value="attachments"
          :disabled="disabled || busy"
          :show-label="false"
          @update:model-value="handleUpload"
          @upload-start="uploadingCount++"
          @upload-done="uploadingCount--"
        >
          <MTooltip placement="top">
            <template #trigger>
              <MButton
                variant="default"
                shape="circle"
                :shadow="false"
                class="!border-transparent !bg-[var(--primary)]"
                :aria-label="busy ? t('uploading_attachment') : t('add_attachment')"
                :disabled="busy"
              >
                <MIcon
                  :name="busy ? 'spinner' : 'lucide-plus'"
                  :spin="busy"
                  class="text-inverse"
                  size="md"
                />
              </MButton>
            </template>
            {{ busy ? t('uploading_attachment') : t('add_attachment') }}
          </MTooltip>
        </FlotoAttachment>
      </span>
    </template>

    <!-- The picker's own progress list is hidden below, so this row is the
         only sign the file is on its way until the record comes back. -->
    <div
      v-if="busy"
      class="panel-att-uploading mb-1.5 flex items-center gap-2 rounded-[4px] border border-dashed border-[var(--primary)] bg-[var(--primary-faded-bg)] px-2.5 py-2 text-[length:var(--text-sm)] text-[var(--primary)]"
      role="status"
    >
      <MIcon name="spinner" spin size="sm" />
      {{ t('uploading_attachment') }}
    </div>
    <div v-if="visibleFiles.length" class="flex flex-col gap-1.5">
      <AttachmentChip
        v-for="file in visibleFiles"
        :key="file.index"
        :file="file"
        previewable
        :uploaded-by="file.uploadedBy"
        :deletable="!disabled"
        @remove="removeFile"
      />
    </div>
    <DetailEmptyState
      v-else-if="!busy"
      size="small"
      icon="lucide-paperclip"
      :title="t('no_attachments_yet')"
      :subtitle="t('no_attachments_yet_subtitle')"
    />

    <MButton
      v-if="chips.length > PREVIEW_COUNT"
      variant="link"
      size="sm"
      class="sidebar-v2-show-toggle"
      @click="showAll = !showAll"
    >
      {{ showAll ? t('show_less') : t('show_all_count', { count: chips.length }) }}
    </MButton>
  </DetailCard>
</template>

<script setup>
import { computed, ref } from 'vue'
import { useI18n } from '@/composables/useI18n'
import DetailEmptyState from '@/components/detail-empty-state/detail-empty-state.vue'
import DetailCard from '@/components/detail-card/detail-card.vue'
import AttachmentChip from '@/components/attachments/attachment-chip.vue'
import { transformAttachment } from '@/data/attachment'

defineOptions({ name: 'AttachmentsCard' })

const props = defineProps({
  resource: { type: Object, required: true },
  disabled: { type: Boolean, default: false },
  // Receives { id, fileAttachments }; may return a promise to keep the busy row up while saving.
  updateApi: { type: Function, required: true },
})

const { t, tc } = useI18n()

// The reference shows the first few chips and folds the rest behind "Show all".
const PREVIEW_COUNT = 4

const showAll = ref(false)

// Raw records, as the form field stores them: these are what get written back.
const attachments = computed(() => props.resource.fileAttachments || [])

// `index` identifies the record: names repeat and refFileName can be absent.
const chips = computed(() =>
  attachments.value.map((file, index) => ({ ...transformAttachment(file), index }))
)

const visibleFiles = computed(() =>
  showAll.value ? chips.value : chips.value.slice(0, PREVIEW_COUNT)
)

// The upload request (upload-start → upload-done) and the save that follows
// (updateApi) both leave the card looking unchanged, so the row covers both.
const uploadingCount = ref(0)
const saving = ref(false)
const busy = computed(() => uploadingCount.value > 0 || saving.value)

function handleChange(fileAttachments) {
  return props.updateApi({ id: props.resource.id, fileAttachments })
}

async function handleUpload(fileAttachments) {
  saving.value = true
  try {
    await handleChange(fileAttachments)
  } catch {
    // The API layer has already raised the error notification.
  } finally {
    saving.value = false
  }
}

function removeFile(file) {
  handleChange(attachments.value.filter((_, index) => index !== file.index))
}
</script>

<style scoped>
/* Only the trigger renders in the header; the picker's own file list would
   duplicate the chips below. */
.panel-att-add :deep(.attachment-chip-grid),
.panel-att-add :deep(.ant-upload-list) {
  display: none;
}
</style>
