<template>
  <MPopover
    ref="popoverRef"
    placement="bottomRight"
    destroy-tooltip-on-hide
    :overlay-style="overlayStyle"
    :overlay-class-name="`form-overlay ${OVERLAY_CLASS}`"
    :trigger="'click'"
    @hide="handleHide"
  >
    <template #trigger>
      <slot name="trigger">
        <div id="action-menu-child" :aria-label="t('add_tag')">
          <MIcon name="tags" class="action-menu-icon" />
          <span class="ml-1 action-menu-text">{{ t('add_tag') }}</span>
        </div>
      </slot>
    </template>

    <template #content="{ hide }">
      <div class="flex flex-col" @vue:mounted="handleContentShown">
        <div class="mb-3 pb-2 border-b border-solid border-neutral-lighter">
          <h6 class="flex items-center m-0 font-semibold">{{ t('add_tag') }}</h6>
          <!-- <div class="mt-1 text-neutral-dark text-xs">
            {{ selectedItemIds.length }} {{ tc('endpoint', selectedItemIds.length) }}
            {{ t('selected') }}
          </div> -->
        </div>

        <div class="add-tags-field flex flex-col">
          <span class="add-tags-field__label">
            {{ tc('tag', 2) }} <span class="text-error">*</span>
          </span>
          <FlotoTagsInput
            ref="tagsInputRef"
            v-model="tags"
            variant="neutral-lighter"
            :title="tc('tag')"
            :rules="{ required: true }"
            :get-popup-container="getTagDropdownContainer"
            @error="onTagError"
          />
          <div v-if="tagError" class="add-tags-field__error">{{ tagError }}</div>
          <p v-else class="add-tags-field__hint">{{ t('press_enter_or_return_to_add') }}</p>
        </div>

        <div class="flex justify-end mt-3">
          <MButton :loading="processing" @click="() => handleApply(hide)">
            {{ t('apply') }}
          </MButton>
          <MButton variant="default" class="mx-1" @click="() => handleCancel(hide)">
            {{ t('cancel') }}
          </MButton>
        </div>
      </div>
    </template>
  </MPopover>
</template>

<script setup>
import { ref, computed, watch } from 'vue'
import { useI18n } from '@/composables/useI18n'

defineOptions({ name: 'BulkAddTags' })

const props = defineProps({
  selectedItemIds: { type: Array, required: true },
  bulkAddTags: { type: Function, default: undefined },
})

const emit = defineEmits(['done', 'trigger'])

const { t, tc } = useI18n()

// The overlay's class, its z-index, and the dropdown-container lookup below must agree:
// the tag-suggestion dropdown is teleported INTO this overlay so it shares the z-index
// (otherwise it teleports to <body> and renders behind the popover). Keep all three tied
// to these constants so a rename can't silently regress that.
const OVERLAY_CLASS = 'bulk-add-tags-overlay'
const OVERLAY_Z_INDEX = 9990

const popoverRef = ref(null)
const tagsInputRef = ref(null)
const isOpen = ref(false)
const processing = ref(false)
const tags = ref([])
// Required / duplicate / too-long validation surfaced from FlotoTagsInput so it renders
// BELOW the box — same as the workflow action value; the picker's inner explain is hidden.
const tagError = ref('')

// Widen the popover as chips accumulate so they lay out in a row instead of stacking
// into a tall wrap. Estimates each chip's footprint (truncated label + chrome) plus the
// always-visible add field, clamped so the box never gets uselessly narrow or too wide.
const overlayStyle = computed(() => {
  const MIN = 300
  const MAX = 520
  const chipsWidth = tags.value.reduce(
    (sum, tag) => sum + Math.min((tag || '').length, 20) * 7 + 34,
    0
  )
  const width = Math.min(MAX, Math.max(MIN, chipsWidth + 140))
  return { width: `${width}px`, zIndex: OVERLAY_Z_INDEX }
})

function onTagError(message) {
  tagError.value = message || ''
}

// Render the tag-suggestion dropdown inside this popover's overlay so it shares the
// overlay's z-index — otherwise it teleports to <body> at ant's default z-index and the
// suggestions render behind the popover. Falls back to <body> before mount.
function getTagDropdownContainer(triggerNode) {
  return triggerNode?.closest?.(`.${OVERLAY_CLASS}`) || document.body
}

watch(tags, (value) => {
  // The picker drops its `required` rule once a chip exists, but a message already on
  // screen from the empty state has to go with it.
  if (value && value.length) {
    tagError.value = ''
  }
})

// Reset every time the popover CONTENT mounts. `destroy-tooltip-on-hide` recreates the
// content on each open, so this fires once per open and guarantees a clean form —
// regardless of how the previous close happened. We can't rely on the Cancel/Apply click
// or a `hide` event: this popover lives inside the "Take Action" MDropdown, whose overlay
// keeps BulkAddTags mounted (so `tags` persists), and the two nested teleported overlays
// make outside-click vs button-click closes fire inconsistently.
function handleContentShown() {
  isOpen.value = true
  resetState()
}

// Opened programmatically by the parent when it drives the trigger itself.
function open() {
  isOpen.value = true
  popoverRef.value?.show?.()
}

function resetState() {
  tags.value = []
  processing.value = false
  tagError.value = ''
}

// `hide` is MPopover's own close fn from the #content slot; undefined only in unit tests,
// where we fall back to flipping the mirror directly.
function closePopover(hide) {
  if (hide) hide()
  else isOpen.value = false
}

function handleCancel(hide) {
  resetState()
  closePopover(hide)
}

function handleHide() {
  isOpen.value = false
  resetState()
}

async function handleApply(hide) {
  // Additive action needs at least one tag. The message comes from the picker's own
  // `required` rule (surfaced via @error) so validation lives in one place.
  if (!tags.value.length) {
    // Promise.resolve so a picker that never mounted (no ref) or a rejecting validate()
    // both land on the fallback below instead of throwing.
    const result = await Promise.resolve(tagsInputRef.value?.validate?.()).catch(() => undefined)
    // The picker always fails a `required` on an empty collection, so this only fires if it
    // couldn't run at all — Apply must never sit there looking dead with nothing said.
    if (!result || result.valid)
      onTagError(t('veevalidaion_messages.required', { field: tc('tag') }))
    return undefined
  }

  emit('done')
  if (!props.bulkAddTags) {
    resetState()
    closePopover(hide)
    emit('trigger')
    return undefined
  }
  processing.value = true
  return props
    .bulkAddTags(tags.value)
    .then(() => {
      resetState()
      closePopover(hide)
      emit('trigger')
    })
    .catch(() => {
      // Per-endpoint failures are surfaced by the parent via the returned
      // failed[] / bulk-action-error; keep the popover open on hard rejects.
    })
    .finally(() => {
      processing.value = false
    })
}

defineExpose({
  isOpen,
  processing,
  tags,
  tagsInputRef,
  tagError,
  onTagError,
  open,
  handleContentShown,
  handleCancel,
  handleHide,
  handleApply,
})
</script>

<style lang="less" scoped>
.add-tags-field {
  &__label {
    margin-bottom: 0.25rem;
    color: var(--secondary-color, var(--neutral-regular));
    font-size: 0.85rem;
  }

  &__error {
    margin-top: 4px;
    padding: 0 2px;
    color: var(--secondary-red);
    font-size: 12px;
    line-height: 1.4;
  }

  &__hint {
    margin-top: 4px;
    margin-bottom: 0;
    padding: 0 2px;
    text-align: right;
    color: var(--secondary-color, var(--neutral-regular));
    font-size: 12px;
    line-height: 1.4;
  }

  // The picker's own explain/hint render inside the box; this popover shows both below it.
  :deep(.floto-tags-input .@{ant-prefix}-form-item-explain),
  :deep(.floto-tags-input__message--hint) {
    display: none !important;
  }
}
</style>
