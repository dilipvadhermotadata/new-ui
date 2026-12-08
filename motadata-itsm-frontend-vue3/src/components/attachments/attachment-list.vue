<template>
  <div v-if="files.length" class="att-list">
    <!-- Header only past a handful of files, as the reference does: on one or
         two cards the count and total restate what is already on screen. -->
    <div
      v-if="showHeader"
      class="att-list__header mb-1.5 flex flex-wrap items-center gap-x-2 gap-y-1"
    >
      <MIcon
        name="lucide-paperclip"
        size="xs"
        class="flex-shrink-0 text-[var(--detail-text-secondary)]"
      />
      <span class="text-[length:var(--text-sm)] font-semibold text-[var(--detail-text)]">{{
        tc('attachment', 2)
      }}</span>
      <span
        class="att-list__count inline-flex h-[18px] min-w-[18px] items-center justify-center rounded-full bg-[var(--grid-header-hover-bg)] px-1 text-[length:var(--text-caption)] font-semibold text-[var(--detail-text-secondary)]"
        >{{ files.length }}</span
      >
      <span
        v-if="totalSizeLabel"
        class="att-list__total text-[length:var(--text-caption)] text-[var(--detail-text-secondary)]"
        >{{ totalSizeLabel }}</span
      >

      <!-- Hardcoded copy, like the rest of this page's new reference text:
           messages come from getLocaleDataApi, so a key the backend bundle does
           not carry yet renders as raw snake_case.
           `!` on the utilities that `.ant-btn` sets with !important of its own —
           for important declarations the cascade inverts layer order, so
           Tailwind's `utilities` layer beats the unlayered .less bundle. -->
      <MButton
        variant="default"
        size="sm"
        class="att-list__download-all ml-auto inline-flex! h-auto! items-center gap-1.5 rounded-[4px]! border! border-[var(--detail-border)]! bg-[var(--page-background-color)]! px-2! py-1! text-[length:var(--text-caption)]! font-medium! text-[var(--detail-text)]! shadow-none! hover:border-[var(--primary)]! hover:bg-[var(--primary-faded-bg)]! hover:text-[var(--primary)]!"
        :disabled="downloadingAll"
        @click="downloadAll"
      >
        <MIcon :name="downloadingAll ? 'spinner' : 'download'" :spin="downloadingAll" size="md" />
        {{ t('download_all') }}
      </MButton>
    </div>

    <!-- .attachment-chip-grid (design/upload.less) is the shared track
         definition every chip surface uses, so a chip is the same width here and
         in the conversation thread. -->
    <div class="att-list__grid attachment-chip-grid">
      <AttachmentChip
        v-for="file in files"
        :key="file.refFileName || file.realName"
        :file="file"
        :deletable="deletable"
        :highlighted="highlighted"
        @remove="emit('remove', $event)"
      />
    </div>
  </div>
</template>

<script setup>
import { computed, ref } from 'vue'
import { attachmentDownloadApi, formatAttachmentSize } from '@/data/attachment'
import { useI18n } from '@/composables/useI18n'
import { useNotifications } from '@/composables/useNotifications'
import AttachmentChip from './attachment-chip.vue'

defineOptions({ name: 'AttachmentList' })

const props = defineProps({
  files: { type: Array, default: () => [] },
  deletable: { type: Boolean, default: false },
  highlighted: { type: Boolean, default: false },
  /** Name of the archive "Download all" produces. */
  zipName: { type: String, default: 'attachments.zip' },
})

const emit = defineEmits(['remove'])

const { t, tc } = useI18n()
const { errorNotification } = useNotifications()

const showHeader = computed(() => props.files.length > 3)

const totalSizeLabel = computed(() =>
  formatAttachmentSize(props.files.reduce((sum, f) => sum + (Number(f.size) || 0), 0))
)

const downloadingAll = ref(false)

/** "report.pdf" taken → "report (2).pdf". Two attachments can share a name. */
function uniqueName(name, used) {
  if (!used.has(name)) return name
  const dot = name.lastIndexOf('.')
  const [stem, ext] = dot > 0 ? [name.slice(0, dot), name.slice(dot)] : [name, '']
  let n = 2
  while (used.has(`${stem} (${n})${ext}`)) n += 1
  return `${stem} (${n})${ext}`
}

/**
 * ONE archive, not one save per file. Calling `saveAs` in a loop only ever
 * delivered the first attachment: everything after the first await runs outside
 * the click's user-gesture window, and Chrome blocks the rest under its
 * automatic-multiple-downloads policy (silently, unless the user happens to
 * answer the permission bubble). A single zip is also one save dialog instead
 * of thirteen.
 *
 * Blobs are fetched one at a time on purpose — attachmentDownloadApi's own error
 * path handles a 429, and firing every request at once is exactly the burst that
 * earns one.
 */
async function downloadAll() {
  if (downloadingAll.value || !props.files.length) return
  downloadingAll.value = true
  try {
    const [zipModule, FS] = await Promise.all([import('jszip'), import('file-saver')])
    const JsZip = zipModule.default || zipModule
    const zip = new JsZip()
    const used = new Set()

    for (const file of props.files) {
      if (!file.downloadApi) continue
      // Resolves undefined when the request failed — that file is skipped rather
      // than failing the whole archive.
      const blob = await attachmentDownloadApi(file.downloadApi, file.realName, true)
      if (!blob) continue
      const name = uniqueName(file.realName || file.refFileName, used)
      used.add(name)
      zip.file(name, blob)
    }

    // Every fetch failed — saving an empty archive would read as success.
    if (!used.size) {
      errorNotification({ description: t('attachments_could_not_be_downloaded') })
      return
    }

    FS.saveAs(await zip.generateAsync({ type: 'blob' }), props.zipName)
  } finally {
    downloadingAll.value = false
  }
}
</script>
