<template>
  <div
    class="att-chip group/att relative flex min-w-0 items-center gap-2 rounded-[4px] border px-2.5 py-1 transition-all"
    :class="
      highlighted
        ? 'att-chip--active border-[var(--primary)] bg-[var(--primary-faded-bg)] shadow-sm'
        : 'border-[var(--detail-border)] bg-[var(--neutral-lightest)] hover:border-[var(--neutral-light)] hover:bg-[var(--page-background-color)] hover:shadow-sm'
    "
  >
    <!-- NAMED group (`group/att`): a plain one matches any ancestor `group` too,
         and the conversation row this chip renders inside is one — so hovering
         anywhere in a message revealed the actions on every chip at once. Notes
         live inside
         the root element — a comment before it makes the component multi-root,
         which silently drops class/attr fallthrough from the parent.

         Type badge instead of a paperclip: the reference codes the file kind by
         colour, which a single repeated clip icon cannot do. The pair of colours
         is per-file, so it stays an inline style. -->
    <span
      class="att-chip__badge flex h-[22px] w-[30px] flex-shrink-0 items-center justify-center rounded-[2px] text-[9px] font-bold uppercase leading-none"
      :style="{ backgroundColor: palette.bg, color: palette.text }"
      aria-hidden="true"
      >{{ typeLabel }}</span
    >
    <div class="flex min-w-0 flex-1 flex-col">
      <span
        class="att-chip__name truncate text-[length:var(--text-sm)] font-medium leading-4 text-[var(--detail-text)]"
        :title="file.realName"
        >{{ file.realName }}</span
      >
      <!-- Size and uploader on one truncated line. Uploader is optional — a
           conversation attachment has none, and a lone bullet reads as a bug. -->
      <span
        v-if="sizeLabel || uploadedBy"
        class="att-chip__size flex items-center gap-1 truncate text-[length:var(--text-micro)] leading-[14px] text-[var(--detail-text-secondary)]"
      >
        <span v-if="sizeLabel">{{ sizeLabel }}</span>
        <span v-if="sizeLabel && uploadedBy" class="opacity-70">•</span>
        <span v-if="uploadedBy" class="truncate">{{
          t('uploaded_by_name', { name: uploadedBy })
        }}</span>
      </span>
    </div>

    <!-- Overlaid on the card's right edge rather than given a reserved gutter:
         the cards are a fixed-track grid now, so a permanent gutter would cost
         every card that width whether or not it is hovered. Inset by a pixel so
         the card's own border stays visible behind it, and faded in from
         transparent so the truncated filename never runs under the icons. -->
    <!-- The two opacity-100 utilities MUST carry `!`. @motadata/ui ships its own
         unlayered `.opacity-0 { opacity: 0 }` (ui/style/index.less), and
         unlayered CSS outranks anything in a cascade layer — so Tailwind's
         layered `group-hover:opacity-100` silently lost to it and the overlay
         stayed invisible forever. An important declaration flips that: for
         important rules the layer order inverts, putting unlayered last.
         pointer-events-none while hidden: an `opacity-0` overlay still swallows
         clicks, which would make the right ~90px of a resting card dead to the
         pointer. -->
    <div
      class="pointer-events-none absolute inset-y-px right-px flex items-center gap-0.5 rounded-r-[3px] pl-8 pr-1.5 opacity-0 transition-opacity duration-150 focus-within:pointer-events-auto focus-within:opacity-100! group-hover/att:pointer-events-auto group-hover/att:opacity-100!"
      :style="{
        background: `linear-gradient(to right, transparent 0%, ${
          highlighted ? 'var(--primary-faded-bg)' : 'var(--page-background-color)'
        } 42%)`,
      }"
    >
      <MTooltip v-if="previewable" placement="top">
        <template #trigger>
          <MButton
            variant="default"
            :shadow="false"
            class="att-chip__btn inline-flex! h-6! w-6! min-w-0! items-center justify-center rounded-[4px]! border-0! bg-transparent! p-0! text-[length:var(--text-body)]! text-[var(--detail-text-secondary)]! shadow-none! hover:bg-[var(--grid-header-hover-bg)]! hover:text-[var(--detail-text-secondary)]!"
            @click.stop="preview(file)"
          >
            <MIcon name="lucide-eye" />
          </MButton>
        </template>
        {{ t('preview') }}
      </MTooltip>

      <MTooltip placement="top">
        <template #trigger>
          <!-- Every utility carries `!`: `.ant-btn` and MButton's own variant
               rules set height / padding / font-size / background with
               !important of their own, and an important utility still outranks
               them — for important declarations the cascade inverts layer order,
               so Tailwind's `utilities` layer beats the unlayered .less bundle. -->
          <MButton
            variant="default"
            :shadow="false"
            class="att-chip__btn inline-flex! h-6! w-6! min-w-0! items-center justify-center rounded-[4px]! border-0! bg-transparent! p-0! text-[length:var(--text-body)]! text-[var(--detail-text-secondary)]! shadow-none! hover:bg-[var(--grid-header-hover-bg)]! hover:text-[var(--detail-text-secondary)]!"
            :disabled="isDownloading(file)"
            @click.stop="download(file)"
          >
            <MIcon
              :name="isDownloading(file) ? 'spinner' : 'download'"
              :spin="isDownloading(file)"
            />
          </MButton>
        </template>
        {{ t('download') }}
      </MTooltip>

      <!-- confirm-remove="false" for callers that run their own confirmation —
           FlotoAttachment opens a FlotoConfirmModal on `remove`, so the chip
           confirming too would ask twice for one deletion. -->
      <FlotoDeleteBtn
        v-if="deletable && confirmRemove"
        only-icon
        class="att-chip__btn att-chip__btn--danger inline-flex! h-6! w-6! min-w-0! items-center justify-center rounded-[4px]! border-0! bg-transparent! p-0! text-[length:var(--text-body)]! text-[var(--secondary-red)]! shadow-none! hover:bg-[var(--grid-header-hover-bg)]! hover:text-[var(--secondary-red)]!"
        :message="t('confirm_remove_item', { item: file.realName })"
        @confirm="emit('remove', file)"
      />
      <MTooltip v-else-if="deletable" placement="top">
        <template #trigger>
          <MButton
            variant="default"
            :shadow="false"
            :aria-label="t('delete')"
            class="att-chip__btn att-chip__btn--danger inline-flex! h-6! w-6! min-w-0! items-center justify-center rounded-[4px]! border-0! bg-transparent! p-0! text-[length:var(--text-body)]! text-[var(--secondary-red)]! shadow-none! hover:bg-[var(--grid-header-hover-bg)]! hover:text-[var(--secondary-red)]!"
            @click.stop="emit('remove', file)"
          >
            <!-- `trash-alt`, not `trash`: only the -alt variant is registered
                 (assets/icons/custom.js), so `trash` renders an empty button.
                 Same glyph FlotoDeleteBtn uses, so both branches look alike. -->
            <MIcon name="trash-alt" />
          </MButton>
        </template>
        {{ t('delete') }}
      </MTooltip>
    </div>
  </div>
</template>

<script setup>
import { computed } from 'vue'
import { formatAttachmentSize } from '@/data/attachment'
import { useI18n } from '@/composables/useI18n'
import { useAttachmentActions } from './useAttachmentActions'
import { fileTypeLabel, fileTypePalette } from './file-type'

defineOptions({ name: 'AttachmentChip' })

const props = defineProps({
  file: { type: Object, required: true },
  deletable: { type: Boolean, default: false },
  highlighted: { type: Boolean, default: false },
  /** Form surfaces keep the eye link the old Ant upload list offered. */
  previewable: { type: Boolean, default: false },
  /** Uploader's display name, as the attachment payload sends it. */
  uploadedBy: { type: String, default: undefined },
  confirmRemove: { type: Boolean, default: true },
})

const emit = defineEmits(['remove'])

const { t } = useI18n()
const { download, isDownloading, previewUrlFor } = useAttachmentActions()

// New tab rather than an in-app modal, matching the file-list this replaces.
function preview(file) {
  const url = previewUrlFor(file)
  if (url) window.open(url, '_blank', 'noopener')
}

const sizeLabel = computed(() => formatAttachmentSize(props.file.size))
const typeLabel = computed(() => fileTypeLabel(props.file.realName))
const palette = computed(() => fileTypePalette(props.file.realName))
</script>
