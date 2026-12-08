<template>
  <!-- `.ant-upload-list` is kept purely as a hook: panel-activity hides this
       list with `:deep(.ant-upload-list)` because it renders its own merged
       list. The Ant item markup underneath is gone — chips are AttachmentChip
       now, the same component the detail UI and conversation thread use. -->
  <div
    v-if="serverFiles.length || pendingFiles.length"
    class="ant-upload-list attachment-chip-grid mt-1.5"
  >
    <AttachmentChip
      v-for="file in serverFiles"
      :key="file.refFileName || file.realName"
      :file="file"
      previewable
      :deletable="!disabled"
      :confirm-remove="false"
      @remove="emit('remove', $event)"
    />

    <!-- In-flight uploads and `local` files (picked, never uploaded) have no
         refFileName, size or download API, so they cannot go through AttachmentChip.
         Same shell, spinner in place of the type badge, and the remove action
         always visible since there is nothing to hover-reveal alongside it. -->
    <div
      v-for="file in pendingFiles"
      :key="file.name"
      class="att-chip flex min-w-0 items-center gap-2 rounded-[4px] border border-[var(--detail-border)] bg-[var(--neutral-lightest)] px-2.5 py-1"
    >
      <span
        class="flex h-[22px] w-[30px] flex-shrink-0 items-center justify-center rounded-[2px]"
        :style="uploadingBadgeStyle(file)"
        aria-hidden="true"
      >
        <MIcon v-if="file.local" name="paperclip" size="xs" />
        <MIcon v-else-if="!file.error" name="spinner" spin size="xs" />
        <MIcon v-else name="exclamation-circle" size="xs" />
      </span>
      <div class="flex min-w-0 flex-1 flex-col">
        <span
          class="att-chip__name truncate text-[length:var(--text-sm)] font-medium leading-4"
          :class="file.error ? 'text-secondary-red' : 'text-[var(--detail-text)]'"
          :title="file.error ? file.errorMessage : file.name"
          >{{ file.name }}</span
        >
        <span
          v-if="!file.local"
          class="att-chip__size truncate text-[length:var(--text-micro)] leading-[14px]"
          :class="file.error ? 'text-secondary-red' : 'text-[var(--detail-text-secondary)]'"
          >{{ file.error ? file.errorMessage : 'Uploading…' }}</span
        >
      </div>
      <MTooltip placement="top">
        <template #trigger>
          <MButton
            variant="default"
            :shadow="false"
            :aria-label="t('delete')"
            class="att-chip__btn att-chip__btn--danger inline-flex! h-6! w-6! min-w-0! flex-shrink-0 items-center justify-center rounded-[4px]! border-0! bg-transparent! p-0! text-[length:var(--text-body)]! text-[var(--secondary-red)]! shadow-none! hover:bg-[var(--grid-header-hover-bg)]! hover:text-[var(--secondary-red)]!"
            @click.stop="file.local ? emit('remove', file.source) : emit('remove-uploading', file)"
          >
            <MIcon name="times" />
          </MButton>
        </template>
        {{ t('delete') }}
      </MTooltip>
    </div>
  </div>
</template>

<script setup>
import { computed } from 'vue'
import { useI18n } from '@/composables/useI18n'
import AttachmentChip from '@/components/attachments/attachment-chip.vue'
import { fileTypePalette } from '@/components/attachments/file-type'

defineOptions({
  name: 'FileList',
})

// Props
const props = defineProps({
  fileList: {
    type: Array,
    default() {
      return []
    },
  },
  uploadingFileList: {
    type: Array,
    default() {
      return []
    },
  },
  disabled: { type: Boolean, default: false },
  // Files picked but never uploaded: there is nothing on the server to preview or download
  local: { type: Boolean, default: false },
})

// Emits
const emit = defineEmits(['remove', 'remove-uploading'])

// Composables
const { t } = useI18n()

const serverFiles = computed(() => (props.local ? [] : props.fileList))
const pendingFiles = computed(() => [
  ...(props.local
    ? props.fileList.map((file) => ({ name: file.realName, local: true, source: file }))
    : []),
  ...props.uploadingFileList,
])

// Methods
// Keeps the badge slot the same size and colour family it will have once the
// upload lands, so the chip does not visibly recolour on completion.
const uploadingBadgeStyle = (file) => {
  if (file.error)
    return { backgroundColor: 'var(--primary-faded-bg)', color: 'var(--secondary-red)' }
  const palette = fileTypePalette(file.name)
  return { backgroundColor: palette.bg, color: palette.text }
}
</script>
