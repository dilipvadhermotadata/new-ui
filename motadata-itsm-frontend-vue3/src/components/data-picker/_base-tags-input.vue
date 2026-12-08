<template>
  <div class="floto-tags-input" :class="{ 'floto-tags-input--compact': compact }">
    <div
      ref="controlRef"
      class="floto-tags-input__control"
      :class="{
        'floto-tags-input__control--disabled': disabled,
        'max-h-[200px] overflow-y-auto': maxVisible,
      }"
      @click="focusInput"
      @focusin="handleFocusIn"
      @focusout="handleFocusOut"
    >
      <!-- Tag List -->
      <template v-for="(tag, index) in displayedTags" :key="tag">
        <MTooltip>
          <template #trigger>
            <MTag
              :variant="variant"
              class="floto-tags-input__tag flex items-center"
              :aria-label="`${t('remove_tag', { tag: tag || tc('tag') })}`"
              :class="{ 'removable-tag': !disabled && !(required && tags.length === 1) }"
              :rounded="type === 'email' || type === 'sms' ? true : rounded"
              :closable="!disabled && !(required && tags.length === 1)"
              :confirmable="confirmBeforeRemove"
              :ok-text="okText"
              :tabindex="!disabled && !(required && tags.length === 1) ? 0 : -1"
              :cancel-text="cancelText"
              @keydown.enter.space.stop="handleTagRemove(index)"
              @close="handleRemoveTag(tag)"
            >
              <template #confirm-title>
                <p>
                  {{ t('confirm_remove_item', { item: title ? title : tc('tag') }) }}
                </p>
              </template>
              {{ tag.length > 20 ? `${tag.slice(0, 20)}...` : tag }}
            </MTag>
          </template>
          {{ tag }}
        </MTooltip>
      </template>

      <MPopover
        v-if="hiddenCount"
        v-model:open="overflowOpen"
        trigger="click"
        placement="topLeft"
        :overlay-style="{ width: '320px' }"
      >
        <template #trigger>
          <span class="tags-overflow-trigger">
            <MTag
              tabindex="0"
              role="button"
              :variant="variant"
              rounded
              :closable="false"
              class="flex items-center !m-0 cursor-pointer"
            >
              +{{ hiddenCount }}
            </MTag>
          </span>
        </template>
        <div
          class="flex items-center justify-between gap-2 -mx-3 -mt-1 px-3 pb-2 mb-3 border-b border-[color-mix(in_srgb,var(--page-text-color)_20%,transparent)]"
        >
          <span class="font-semibold !text-(--neutral-light)">
            {{
              overflowSearch.trim()
                ? `${searchedTags.length} ${t('of').toLowerCase()} ${tags.length}`
                : `${tags.length} ${tc(tagType, tags.length)}`
            }}
          </span>
          <button
            v-if="!disabled && !required && searchedTags.length"
            type="button"
            class="px-2 py-0.5 rounded-md text-sm text-(--secondary-red) hover:bg-(--secondary-red-hover) cursor-pointer"
            @click="handleRemoveSearched"
          >
            {{ overflowSearch.trim() ? `${t('remove')} ${searchedTags.length}` : t('remove_all') }}
          </button>
        </div>
        <MInput
          v-model="overflowSearch"
          class="!border-(--primary)"
          auto-focus
          :placeholder="disabled ? t('search') : t('search_or_add', { value: tc(tagType, 1) })"
          @pressEnter="handleOverflowAdd"
        >
          <template #prefix>
            <MIcon name="search" class="text-neutral-light" />
          </template>
        </MInput>
        <FlotoScrollView class="max-h-[240px] mt-2">
          <div
            v-for="tag in searchedTags"
            :key="tag"
            class="group flex items-center justify-between gap-2 px-2 py-1.5 rounded cursor-default !text-(--page-text-color) hover:bg-[color-mix(in_srgb,var(--page-text-color)_10%,transparent)]"
          >
            <span class="truncate">
              <span
                v-for="(part, i) in highlightParts(tag)"
                :key="i"
                :class="{ 'rounded-sm bg-(--secondary-yellow)/30': part.match }"
                >{{ part.text }}</span
              >
            </span>
            <MButton
              v-if="!disabled && !(required && tags.length === 1)"
              variant="transparent"
              :aria-label="t('remove_tag', { tag })"
              class="small-icon-button hover:!text-(--secondary-red) hover:!bg-(--secondary-red-hover) opacity-[0] group-hover:opacity-100 focus:opacity-100"
              @click="handleRemoveTag(tag)"
            >
              <MIcon name="times" size="sm" />
            </MButton>
          </div>
          <div v-if="!searchedTags.length" class="text-neutral-light p-2">{{ t('no_data') }}</div>
        </FlotoScrollView>
      </MPopover>

      <!-- Empty State -->
      <template v-if="disabled && tags.length === 0 && showEmpty"> --- </template>

      <!-- Add field. Same FlotoFormItem as the base uses; only the control inside and
           the surrounding UX differ (always visible, commits on Enter). No FlotoForm:
           there are no submit buttons, and it would render one. The form item is
           chrome-less — the outer container is the input, visually. -->
      <FlotoFormItem
        v-if="!disabled"
        :key="renderKeyWhenAlwaysTextMode"
        ref="tagTextField"
        v-model="tagValue"
        mode="lazy"
        :rules="validationRules"
        :validation-label="title || tc(tagType)"
        :label-col="{}"
        :wrapper-col="{}"
        class="floto-tags-input__field"
      >
        <!-- type="email" swaps in the requester picker, exactly as the base does —
               only the surrounding add UX differs, not which control each type gets. -->
        <FlotoRequesterEmail
          v-if="type === 'email'"
          v-model="tagValue"
          is-email
          class="w-full"
          :show-hint="false"
          size="small"
          :advanced-searchable="false"
          :get-popup-container="emailPopupContainer"
          :placeholder="computedPlaceholder"
          v-bind="filteredAttrs"
          @pressEnter="handleEnter"
          @keydown.enter.prevent="handleEnter"
          @keydown="handleBackspace"
          @blur="handleFieldBlur"
        />
        <MAutoComplete
          v-else
          v-model:value="tagValue"
          :options="tagOptions.map((opt) => ({ value: opt, label: opt }))"
          :backfill="true"
          :bordered="false"
          :allow-clear="false"
          class="w-full tags-picker-autocomplete"
          size="small"
          :loading="loading"
          :get-popup-container="getPopupContainer"
          :placeholder="computedPlaceholder"
          @pressEnter="handleEnter"
          @select="handleAutocompleteSelect"
          @search="handleAutocompleteSearch"
          @keydown.enter.prevent
          @keydown.capture="handleBackspace"
          @blur="handleFieldBlur"
        />
      </FlotoFormItem>
    </div>

    <div
      v-if="showHint && !disabled"
      class="floto-tags-input__message floto-tags-input__message--hint flex justify-end text-xs"
    >
      {{ computedHint }}
    </div>
  </div>
</template>

<script setup>
import { ref, computed, watch, nextTick, useAttrs } from 'vue'
import Throttle from 'lodash/throttle'
import api from '@/api'
import { portalPublicOrAdminPrefix } from '@utils/portal-path'
import { useI18n } from '@/composables/useI18n'

defineOptions({ name: 'FlotoTagsInput' })

const props = defineProps({
  modelValue: { type: Array, default: () => [] },
  disabled: { type: Boolean, default: false },
  showEmpty: { type: Boolean, default: false },
  type: { type: String, default: 'tag' },
  title: { type: String, default: undefined },
  placeholder: { type: String, default: undefined },
  // 30px single-line box, no focus ring, internal error text hidden — the consumer
  // renders the message itself via @error
  compact: { type: Boolean, default: false },
  hint: { type: String, default: undefined },
  showHint: { type: Boolean, default: true },
  variant: { type: String, default: 'neutral-lighter' },
  rounded: { type: Boolean, default: false },
  required: { type: Boolean, default: false },
  confirmBeforeRemove: { type: Boolean, default: false },
  autoCompleteSearch: { type: Boolean, default: true },
  rules: { type: Object, default: undefined },
  okText: { type: String, default: '' },
  cancelText: { type: String, default: '' },
  // Container for the suggestion dropdown. A consumer inside a high z-index overlay (e.g. a
  // popover) passes a fn returning that overlay so the dropdown shares its stacking context
  // instead of teleporting to <body>, where it renders behind the overlay. Default undefined
  // keeps ant's <body> teleport for every other usage.
  getPopupContainer: { type: Function, default: undefined },
  // Opt-in: while unfocused, show only the first N chips plus a "+N" popover holding the rest.
  maxVisible: { type: Number, default: undefined },
  maxItems: { type: Number, default: undefined },
  // Values that may not be added (compared case-insensitively), e.g. ones already held by a
  // sibling list. Rejected like a duplicate: the text stays in the field with excludedMessage.
  excludedValues: { type: Array, default: undefined },
  excludedMessage: { type: String, default: undefined },
})

const emit = defineEmits(['update:modelValue', 'change', 'blur', 'error'])

const attrs = useAttrs()

// Forwarded to the email picker, as in the base. `class` is dropped so wrapper
// styling can't leak onto the inner control and re-draw a border inside the box.
const filteredAttrs = computed(() => {
  const { class: _, ...rest } = attrs
  return rest
})

const { t, tc } = useI18n()

const controlRef = ref(null)
const tagTextField = ref(null)
const tagValue = ref()
const tagOptions = ref([])
const loading = ref(false)
// MAutoComplete's inner input is uncontrolled, so remount the form to clear the
// typed text after a tag commits — the base does the same after an always-text-mode add.
const renderKeyWhenAlwaysTextMode = ref(1)

const tags = computed(() => props.modelValue || [])

const isFocused = ref(false)
const overflowOpen = ref(false)
const overflowSearch = ref('')

const displayedTags = computed(() =>
  props.maxVisible && !isFocused.value ? tags.value.slice(0, props.maxVisible) : tags.value
)
const hiddenCount = computed(() => tags.value.length - displayedTags.value.length)

const searchedTags = computed(() => {
  const term = overflowSearch.value.trim().toLowerCase()
  return term ? tags.value.filter((tag) => String(tag).toLowerCase().includes(term)) : tags.value
})

// Splits a tag around the first case-insensitive match of the search term for highlighting.
const highlightParts = (tag) => {
  const text = String(tag)
  const term = overflowSearch.value.trim()
  const at = term ? text.toLowerCase().indexOf(term.toLowerCase()) : -1
  if (at < 0) return [{ text, match: false }]
  return [
    { text: text.slice(0, at), match: false },
    { text: text.slice(at, at + term.length), match: true },
    { text: text.slice(at + term.length), match: false },
  ].filter((part) => part.text)
}

// The picker anchors suggestions to its parent by default, which gets clipped by this box's
// scroll cap or a consumer's overflow:hidden (workflow pills); teleport like the tag autocomplete.
const emailPopupContainer = (node) => props.getPopupContainer?.(node) || document.body

const isAtLimit = computed(
  () => props.maxItems !== undefined && tags.value.length >= props.maxItems
)

watch(overflowOpen, (open) => {
  if (!open) overflowSearch.value = ''
})

// Focusing the "+N" trigger must not expand the box, or the popover loses its anchor.
const handleFocusIn = (e) => {
  if (!e.target?.closest?.('.tags-overflow-trigger')) isFocused.value = true
}

const handleFocusOut = (e) => {
  if (!controlRef.value?.contains(e.relatedTarget)) isFocused.value = false
}

const validationRules = computed(() => {
  // Base gates its own `required` on `!alwaysTextMode`; this field is permanently visible,
  // i.e. always text mode, so it is never added here. The rest matches the base rule-for-rule.
  let rules = {}
  if (props.type === 'email') rules.email = true
  if (props.type === 'sms') rules.numeric = true
  if (props.type === 'domain') rules.domain = true
  if (props.type === 'tag') rules.max = 50
  if (props.type === 'contact_number') rules.contact_number = true
  if (props.rules) rules = { ...rules, ...props.rules }
  // A consumer-passed `required` means "at least one tag", not "the add field holds text" —
  // once a chip exists the field is legitimately empty, so drop it.
  if (rules.required && tags.value.length) delete rules.required
  return rules
})

const tagType = computed(() => {
  if (props.type === 'email') return 'email_plural'
  if (props.type === 'sms' || props.type === 'contact_number') return 'contact_no'
  return props.type
})

const okText = computed(() => props.okText || tc('yes'))
const cancelText = computed(() => props.cancelText || tc('cancel'))
const computedHint = computed(() =>
  isAtLimit.value
    ? t('max_limit_reached', { max: props.maxItems })
    : props.hint || t('press_enter_or_return_to_add')
)

// "Add tag..." — an always-visible field needs an add affordance, unlike the base
// whose field only appears after the "+" click. Deliberately not the base's
// `title` fallback: consumers pass title="Value", which reads as a bare form input.
const computedPlaceholder = computed(
  () =>
    // Only prompt on an EMPTY field — once there are tags the placeholder ("Value" /
    // "Add tag…") would sit awkwardly after the chips, reading like a stray value.
    props.placeholder || `${t('add_value', { value: tc(tagType.value, 1) })}...`
)

const isDuplicate = (tag) => tags.value.includes(tag)

const isExcluded = (tag) => {
  const normalized = String(tag).toLowerCase()
  return (props.excludedValues || []).some((v) => String(v).trim().toLowerCase() === normalized)
}

const focusInput = (e) => {
  // Clicking "+N" opens its popover; focusing the input would expand the box under it.
  if (props.disabled || e?.target?.closest?.('.tags-overflow-trigger')) return
  nextTick(() => {
    const el = controlRef.value?.querySelector?.('input')
    if (el && typeof el.focus === 'function') el.focus({ preventScroll: true })
  })
}

// Runs the add field's own rules and, on failure, surfaces the message so a consumer can
// render it OUTSIDE the box — in the workflow pill the inner explain is trapped under the
// value's clipped (overflow:hidden) border. Never emits on success: that would wipe a
// duplicate message while the offending text is still sitting in the field.
const validateField = async () => {
  if (!tagTextField.value) return { valid: true, message: '' }
  const result = await tagTextField.value.validate()
  const message = result?.errors?.[0] || result?.errorFields?.[0]?.errors?.[0] || ''
  if (!result?.valid) emit('error', message)
  return { valid: Boolean(result?.valid), message }
}

// A consumer-passed `required` gates the COLLECTION, so only this can judge it: the field's
// own rule is satisfied by any text sitting in the box, and text that was never committed
// with Enter is not a tag yet. Reports through the same two channels as a rule failure, so
// the box turns red and the consumer still gets a message even if the field never mounted.
const validateCollection = async () => {
  if (props.rules?.required && !tags.value.length) {
    const message = t('veevalidaion_messages.required', {
      field: props.title || tc(tagType.value),
    })
    tagTextField.value?.addError(message)
    emit('error', message)
    return { valid: false, message }
  }
  return validateField()
}

// One Enter can reach handleEnter more than once (the email picker receives both the
// pressEnter and keydown listeners). Without this, the second call races the re-render and
// intermittently rejects the tag it just added as "same value exists".
let isAdding = false

const handleAddTag = async (options) => {
  if (isAdding) return false
  isAdding = true
  try {
    return await addTag(options)
  } finally {
    isAdding = false
  }
}

const addTag = async ({ refocus = true } = {}) => {
  const value = typeof tagValue.value === 'string' ? tagValue.value.trim() : tagValue.value
  if (!value || isAtLimit.value) return false

  // Validate before adding. Field rules only — the collection gate would reject the very
  // first tag, since the collection is still empty at this point.
  const { valid } = await validateField()
  if (!valid) return false

  if (isDuplicate(value)) {
    const msg = t('same_value_exists', { field: props.title || tc(tagType.value) })
    if (tagTextField.value) tagTextField.value.addError(msg)
    emit('error', msg)
    return false
  }
  if (isExcluded(value)) {
    if (tagTextField.value) tagTextField.value.addError(props.excludedMessage)
    emit('error', props.excludedMessage)
    return
  }
  emit('error', '')
  const updatedValue = [...tags.value, value]
  emit('update:modelValue', updatedValue)
  emit('change', updatedValue)
  emit('blur')
  nextTick(() => {
    tagValue.value = undefined
    tagOptions.value = []
    renderKeyWhenAlwaysTextMode.value++
    // The remount destroys the focused input; restore it so the user can keep typing.
    if (refocus) focusInput()
  })
  return true
}

// Search text that matches nothing is treated as a new tag, run through the field's own rules.
const handleOverflowAdd = async () => {
  const term = overflowSearch.value.trim()
  if (props.disabled || !term || isDuplicate(term)) return
  tagValue.value = term
  await nextTick()
  if (await handleAddTag({ refocus: false })) overflowSearch.value = ''
}

// Removes what the search currently matches — everything when there is no search.
const handleRemoveSearched = () => {
  const removed = new Set(searchedTags.value)
  const updatedValue = tags.value.filter((tag) => !removed.has(tag))
  overflowSearch.value = ''
  if (updatedValue.length <= (props.maxVisible || 0)) overflowOpen.value = false
  emit('update:modelValue', updatedValue)
  emit('change', updatedValue)
  emit('blur')
}

const handleRemoveTag = (tag) => {
  nextTick(() => {
    const updatedValue = tags.value.filter((t) => t !== tag)
    emit('update:modelValue', updatedValue)
    emit('change', updatedValue)
    emit('blur')
  })
}

const handleTagRemove = (index) => {
  const tagToRemove = tags.value[index]
  if (tagToRemove) {
    handleRemoveTag(tagToRemove)
  }
}

const handleAutocompleteSelect = (value) => {
  tagValue.value = value
  nextTick(() => {
    handleAddTag()
  })
}

const handleAutocompleteSearch = Throttle((value) => {
  if (['tag'].includes(props.type) && props.autoCompleteSearch) {
    loading.value = true
    api
      .get(`${portalPublicOrAdminPrefix(true)}/searchTags?tag=${encodeURIComponent(value)}`)
      .then((data) => {
        // Ensure we're creating a new array reference to trigger reactivity
        tagOptions.value = Array.isArray(data) ? [...data] : []
      })
      .finally(() => (loading.value = false))
  }
}, 650)

const handleEnter = (e) => {
  e?.stopPropagation?.()
  // For the autocomplete, arrow-key navigation backfills the highlighted option into the
  // input's DOM value but does NOT emit @change, so `tagValue` stays at the typed text.
  // Read the live input value so Enter adds the highlighted option, not the stale value.
  if (props.type !== 'email') {
    const domValue = e?.target?.value
    if (typeof domValue === 'string' && domValue.length > 0 && domValue !== tagValue.value) {
      tagValue.value = domValue
    }
  }
  nextTick(() => handleAddTag())
}

// Add-input only: the base has no equivalent (its field lives behind the "+" toggle).
const handleBackspace = (e) => {
  if (e?.key !== 'Backspace' && e?.key !== 'Delete' && e?.keyCode !== 8 && e?.keyCode !== 46) return

  // Read the live DOM value — tagValue can lag behind fast keypresses.
  // If e.target.value is undefined (e.g. wrapper div), fallback to tagValue.value.
  let val = e?.target?.value
  if (val === undefined) {
    val = tagValue.value
  }

  const empty = !val
  if (empty && tags.value.length) {
    handleRemoveTag(tags.value[tags.value.length - 1])
  }
}

// Base validates on blur but does not emit `blur` from the field — `blur` is emitted
// only after an add/remove. Keep that contract for consumers using v-on="listeners".
// Validates inwardly only; the outward message waits for Enter. Clicking an email suggestion
// blurs with the half-typed text still in the field, which would surface a false "invalid email".
const handleFieldBlur = () => tagTextField.value?.validate()

// Clear a surfaced error as soon as the user edits the field again (they're fixing it).
watch(tagValue, () => emit('error', ''))

defineExpose({
  // Consumers that gate a submit on the collection (e.g. bulk "Add tags" needs at least one
  // tag) call this to enforce a `required` they passed in, so the wording and the error state
  // stay owned by this component. Resolves { valid, message } — never rejects.
  validate: validateCollection,
  focus: focusInput,
})
</script>

<style lang="less" scoped>
.floto-tags-input {
  width: 100%;

  &__control {
    display: flex;
    flex-wrap: wrap;
    align-items: flex-start;
    gap: 6px;
    padding: 5px 8px;
    border: 1px solid var(--neutral-lighter, #d9d9d9);
    border-radius: 4px;
    background-color: var(--page-background-color, #fff);
    cursor: text;
    transition:
      border-color 0.2s ease,
      box-shadow 0.2s ease;

    // The error state lives on the FlotoFormItem (as in the base), so mirror it onto
    // the container border rather than tracking a duplicate flag in script.
    &:has(.@{ant-prefix}-form-item-has-error) {
      border-color: var(--error, #f5222d);
    }

    &--disabled {
      cursor: not-allowed;
    }
  }

  // Everything below hangs off __control on purpose. FlotoFormItem's root is a
  // vee-validate Field, which renders a fragment — Vue cannot propagate the scoped
  // data-v id through it, so rules written against .floto-tags-input__field (or
  // :deep() descending from it) match NOTHING. __control is a plain div in this
  // template, so it always carries the scope id and :deep() from here always lands.
  &__control {
    :deep(.floto-tags-input__tag) {
      margin: 0 !important;
    }

    // The field must read as part of the container, never as an input inside an
    // input. Without this the ant form-item stays display:block/width:100% and drops
    // onto its own full-width row below the chips.
    :deep(.floto-tags-input__field) {
      flex: 1 1 120px;
      min-width: 120px;
      margin: 0 !important;
      padding: 0 !important;
    }

    :deep(.@{ant-prefix}-form-item) {
      margin-bottom: 0 !important;
    }

    :deep(.@{ant-prefix}-form-item-row),
    :deep(.@{ant-prefix}-form-item-control),
    :deep(.@{ant-prefix}-form-item-control-input) {
      min-height: 0 !important;
    }

    :deep(.@{ant-prefix}-form-item-control-input-content) {
      display: flex;
    }

    // Strip the chrome off whichever control renders inside (autocomplete for tags,
    // requester picker for emails) — the outer box is the only visible input.
    :deep(.@{ant-prefix}-select),
    :deep(.@{ant-prefix}-select-selector),
    :deep(.@{ant-prefix}-input),
    :deep(.@{ant-prefix}-input-affix-wrapper),
    :deep(.@{ant-prefix}-select-selection-search),
    :deep(.@{ant-prefix}-select-selection-search-input),
    :deep(.requester-picker-selector) {
      height: auto !important;
      min-height: 0 !important;
      padding: 0 0 0 2px !important;
      border: none !important;
      border-color: transparent !important;
      box-shadow: none !important;
      background: transparent !important;
    }

    :deep(.@{ant-prefix}-select-selection-search),
    :deep(.@{ant-prefix}-select-selection-search-input),
    :deep(.@{ant-prefix}-select-selection-placeholder) {
      height: 24px !important;
      line-height: 24px !important;
    }

    // Error text renders under the chips inside the box; the container border already
    // turns red via :has(), so keep the message from adding a second framed row.
    :deep(.@{ant-prefix}-form-item-explain) {
      position: absolute;
      top: 100%;
      left: 8px;
      min-height: 0 !important;
      margin-top: 4px;
      font-size: 0.8rem;
      z-index: 10;
    }

    :deep(.@{ant-prefix}-form-item-margin-offset) {
      display: none !important;
    }

    // Suppress the clear (×) icon that appears while typing — tags commit on Enter.
    :deep(.@{ant-prefix}-select-clear),
    :deep(.@{ant-prefix}-input-clear-icon),
    :deep(.@{ant-prefix}-input-suffix) {
      display: none !important;
    }
  }

  &__message {
    margin-top: 4px;
    margin-bottom: 4px;
    padding: 0 8px;
    font-size: 0.8rem;

    &--hint {
      color: var(--secondary-color, var(--neutral-regular));
    }
  }

  &--compact &__control {
    min-height: 30px;
    padding: 3px 8px;
    align-items: center;

    // The consumer shows the message below the box, so the border stays neutral.
    &:has(.@{ant-prefix}-form-item-has-error) {
      border-color: var(--neutral-lighter, #d9d9d9);
    }

    :deep(.@{ant-prefix}-form-item-explain) {
      display: none !important;
    }
  }

  // Honour the shared borderless-input class (sidebars), which only targets ant inputs.
  &.material-input-no-border &__control {
    border: none;
  }

  &--compact &__message {
    margin-top: 2px;
    margin-bottom: 0;
  }
}

.removable-tag:focus-visible {
  svg[data-icon='times'] {
    border-radius: 50%;
    outline: 1px solid var(--primary);
    outline-offset: 1px;
    fill: var(--primary);

    path {
      fill: var(--primary);
    }
  }
}
</style>
