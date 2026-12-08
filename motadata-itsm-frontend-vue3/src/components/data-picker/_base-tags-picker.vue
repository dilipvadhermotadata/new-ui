<template>
  <div class="tags-picker-list flex flex-wrap items-center">
    <template v-for="(tag, index) in visibleTags" :key="tag">
      <MTooltip>
        <template #trigger>
          <MTag
            :ref="`tagRef-${index}`"
            :variant="variant"
            class="flex items-center !mx-1"
            :aria-label="`${t('remove_tag', { tag: tag || tc('tag') })}`"
            :class="{
              '!mb-1': type === 'email',
              '!my-1': useYMargin,
              'removable-tag': !disabled && !(required && tags.length === 1),
            }"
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
      trigger="click"
      placement="bottomLeft"
      :overlay-style="{ width: '320px' }"
      overlay-class-name="tags-picker-overflow-overlay"
      @show="overflowSearch = ''"
    >
      <template #trigger>
        <MTag
          tabindex="0"
          role="button"
          :variant="variant"
          rounded
          :closable="false"
          class="flex items-center overflow-count-tag !mx-1 cursor-pointer"
          :class="{ '!mb-1': type === 'email', '!my-1': useYMargin }"
        >
          +{{ hiddenCount }}
        </MTag>
      </template>
      <MInput v-model="overflowSearch" size="small" auto-focus :placeholder="t('search')" />
      <FlotoScrollView class="max-h-[240px] mt-2">
        <div v-if="searchedTags.length" class="flex flex-wrap">
          <MTag
            v-for="tag in searchedTags"
            :key="tag"
            :variant="variant"
            rounded
            class="flex items-center !m-1"
            :closable="!disabled && !(required && tags.length === 1)"
            :aria-label="`${t('remove_tag', { tag: tag || tc('tag') })}`"
            @close="handleRemoveTag(tag)"
          >
            {{ tag }}
          </MTag>
        </div>
        <div v-else class="text-neutral-light p-2">{{ t('no_data') }}</div>
      </FlotoScrollView>
    </MPopover>

    <template v-if="disabled && tags.length === 0 && showEmpty"> --- </template>

    <!-- Add Form -->
    <FlotoForm
      v-if="isAddMode"
      :key="renderKeyWhenAlwaysTextMode"
      ref="form"
      :show-notification="false"
      layout="vertical"
      class="flex-grow flex !mb-2 items-center"
      @submit="handleAddTag"
    >
      <div class="option-text" style="max-width: 75%">
        <VField
          ref="tagTextField"
          slim
          :rules="validationRules"
          :name="title || tc(tagType)"
          mode="lazy"
          :model-value="tagValue"
          @update:model-value="(val) => (tagValue = val)"
          v-slot="{ errors = [], meta, handleBlur, validate }"
        >
          <MFormItem
            :key="renderCount"
            class="relative !mb-0"
            :class="errors && errors[0] ? '!pb-2' : 'pb-0'"
            :error="errors && errors[0]"
            :validate-status="meta?.validated ? (meta.valid ? 'success' : 'error') : undefined"
          >
            <FlotoRequesterEmail
              v-if="type === 'email'"
              v-model="tagValue"
              is-email
              :show-hint="false"
              auto-focus
              size="small"
              :advanced-searchable="false"
              v-bind="filteredAttrs"
              @pressEnter="handleEnter"
              @keydown.enter.prevent="handleEnter"
              @blur="() => onEmailBlur(handleBlur, validate)"
            />
            <MAutoComplete
              v-else
              :value="tagValue"
              :options="tagOptions.map((opt) => ({ value: opt, label: opt }))"
              :backfill="true"
              class="w-full tags-picker-autocomplete"
              size="small"
              :loading="loading"
              auto-focus
              :placeholder="placeholder || title || tc(tagType)"
              @pressEnter="handleEnter"
              @change="(val) => onAutocompleteChange(val, meta, validate)"
              @select="handleAutocompleteSelect"
              @search="handleAutocompleteSearch"
              @blur="() => onAutocompleteBlur(handleBlur, validate)"
            >
              <template #options>
                <MSelectOption
                  v-for="option in tagOptions"
                  :key="option.value"
                  :value="option.value"
                >
                  {{ option.label }}
                </MSelectOption>
              </template>
            </MAutoComplete>
          </MFormItem>
        </VField>
      </div>

      <template #submit>
        <div class="action-bar ml-2 flex items-center">
          <MButton
            v-show="(alwaysTextMode && tagValue) || !alwaysTextMode"
            type="submit"
            variant="transparent"
            class="small-icon-button"
          >
            <MIcon name="check" size="md" class="text-success" />
          </MButton>
          <MButton
            v-if="!alwaysTextMode"
            variant="transparent"
            class="small-icon-button"
            @click="isAddMode = false"
          >
            <MIcon name="times" size="md" class="text-error" />
          </MButton>
        </div>
      </template>
    </FlotoForm>

    <!-- Hidden Input for Focus -->
    <input v-if="focusEventBrodcast" class="absolute -z-10 w-0 h-0 p-0" @keyup="handleFocus" />

    <!-- Add Button — link variant ("+ Add tag") for the new detail sidebar,
         pill variant everywhere else. -->
    <span
      v-if="linkAddButton && !isAddMode && (!disabled || preview)"
      ref="addButtonRef"
      tabindex="0"
      role="button"
      class="add-tag-link inline-flex items-center gap-1 cursor-pointer"
      @click="handleAddTagMode"
      @keydown.stop="handleKeyDown"
    >
      <MIcon name="plus" size="sm" />
      {{ t('add_title', { title: title || tc(tagType, 1) }) }}
    </span>
    <MTag
      v-else-if="!isAddMode && (!disabled || preview)"
      ref="addButtonRef"
      :tabindex="isAtLimit ? -1 : 0"
      role="button"
      color="primary"
      :aria-disabled="isAtLimit"
      class="flex items-center add-tag-button !mx-1 p-1"
      :class="{
        '!mb-1': type === 'email',
        'cursor-not-allowed opacity-50': isAtLimit,
        'cursor-pointer': !isAtLimit,
      }"
      :closable="false"
      @click="handleAddTagMode"
      @keydown.stop="handleKeyDown"
    >
      <MTooltip :content="t('add')">
        <template #trigger>
          <MIcon name="plus" size="sm" class="!mx-1" />
        </template>
        {{
          isAtLimit
            ? t('max_limit_reached', { max: maxItems })
            : t('add_title', { title: title || tc(tagType, 1) })
        }}
      </MTooltip>
    </MTag>

    <!-- External Add Slot -->
    <slot v-if="!isAddMode && (!disabled || preview)" name="external-add-btn mx-1"></slot>
  </div>
</template>

<script setup>
import { ref, computed, watch, nextTick, useAttrs } from 'vue'
import Throttle from 'lodash/throttle'
import api from '@/api'
import { portalPublicOrAdminPrefix } from '@utils/portal-path'
import { keyEvents } from '@utils/keyevents'
import { useI18n } from '@/composables/useI18n'
import { Field as VField } from 'vee-validate'
defineOptions({
  name: 'FlotoTagsPicker',
})

const tagTextField = ref(null)
const addButtonRef = ref(null)

const props = defineProps({
  preview: { type: Boolean, default: false },
  disabled: { type: Boolean, default: false },
  showEmpty: { type: Boolean, default: false },
  modelValue: { type: Array, default: () => [] },
  rounded: { type: Boolean, default: false },
  confirmBeforeRemove: { type: Boolean, default: false },
  type: { type: String, default: 'tag' },
  title: { type: String, default: undefined },
  placeholder: { type: String, default: undefined },
  alwaysTextMode: { type: Boolean, default: false },
  useYMargin: { type: Boolean, default: false },
  variant: { type: String, default: 'neutral-lighter' },
  autoCompleteSearch: { type: Boolean, default: true },
  okText: { type: String, default: '' },
  cancelText: { type: String, default: '' },
  rules: { type: Object, default: undefined },
  required: { type: Boolean, default: false },
  focusEventBrodcast: { type: Boolean, default: false },
  linkAddButton: { type: Boolean, default: false },
  // Opt-in chip collapsing. Undefined keeps every existing consumer rendering the full list.
  maxVisible: { type: Number, default: undefined },
  // Opt-in ceiling. Blocks adding past it; removal stays available so the limit isn't a trap.
  maxItems: { type: Number, default: undefined },
})

const attrs = useAttrs()

const filteredAttrs = computed(() => {
  const { class: _, ...rest } = attrs
  return rest
})

const emit = defineEmits(['update:modelValue', 'change', 'blur'])

const { t, tc } = useI18n()

const isAddMode = ref(!!props.alwaysTextMode)
const tagValue = ref()
const tagOptions = ref([])
const renderKeyWhenAlwaysTextMode = ref(1)
const loading = ref(false)
const renderCount = ref(1)

const validationRules = computed(() => {
  let rules = { required: !props.alwaysTextMode }
  if (props.type === 'email') rules.email = true
  if (props.type === 'sms') rules.numeric = true
  if (props.type === 'domain') rules.domain = true
  if (props.type === 'tag') rules.max = 50
  if (props.type === 'contact_number') rules.contact_number = true
  if (props.rules) rules = { ...rules, ...props.rules }
  return rules
})

const tagType = computed(() => {
  if (props.type === 'email') return 'email_plural'
  if (props.type === 'sms' || props.type === 'contact_number') return 'contact_no'
  return props.type
})

const tags = computed(() => props.modelValue || [])

// First N in insertion order, so chips read in the sequence they were added.
const visibleTags = computed(() =>
  props.maxVisible ? tags.value.slice(0, props.maxVisible) : tags.value
)

const hiddenCount = computed(() => tags.value.length - visibleTags.value.length)

const isAtLimit = computed(
  () => props.maxItems !== undefined && tags.value.length >= props.maxItems
)

const overflowSearch = ref('')

const searchedTags = computed(() => {
  const term = overflowSearch.value.trim().toLowerCase()
  return term ? tags.value.filter((tag) => String(tag).toLowerCase().includes(term)) : tags.value
})

const okText = computed(() => props.okText || tc('yes'))
const cancelText = computed(() => props.cancelText || tc('cancel'))

watch(isAddMode, (newValue) => {
  if (!newValue) tagValue.value = undefined
})

const handleAddTagMode = () => {
  if (props.disabled || isAtLimit.value) return
  isAddMode.value = true
  nextTick(() => {
    const root = (tagTextField.value && tagTextField.value.$el) || undefined
    const focusTarget =
      root?.querySelector?.('input, textarea') ||
      document.querySelector('.requester-picker-selector input, .ant-select input')
    if (focusTarget && typeof focusTarget.focus === 'function') {
      focusTarget.focus({ preventScroll: true })
    }
  })
}

const handleKeyDown = (e) => {
  if (e.key === keyEvents.SPACE) {
    e.preventDefault()
    handleAddTagMode()
  }
}

const handleFocus = (e) => {
  if (e.key === keyEvents.ENTER) isAddMode.value = true
}

const isDuplicate = (tag) => tags.value.includes(tag)

const handleAddTag = async () => {
  // alwaysTextMode keeps the field visible, so Enter can reach here without the add button.
  if (!tagValue.value || isAtLimit.value) return

  // Validate before adding
  if (tagTextField.value) {
    const { valid } = await tagTextField.value.validate()
    if (!valid) return
  }

  if (isDuplicate(tagValue.value)) {
    if (tagTextField.value) {
      tagTextField.value.setErrors([
        t('same_value_exists', {
          field:
            props.title || props.type === 'tag' ? tc(props.title || 'tag') : tc('email_plural'),
        }),
      ])
    }
    return
  }
  const updatedValue = [...tags.value, tagValue.value]
  emit('update:modelValue', updatedValue)
  emit('change', updatedValue)
  emit('blur')
  if (props.alwaysTextMode) {
    nextTick(() => {
      tagValue.value = undefined
      renderKeyWhenAlwaysTextMode.value++
    })
  } else {
    isAddMode.value = false
  }
}

const handleRemoveTag = (tag) => {
  nextTick(() => {
    const updatedValue = tags.value.filter((t) => t !== tag)
    emit('update:modelValue', updatedValue)
    emit('change', updatedValue)
    emit('blur')
  })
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
  // Enter never reaches the select's own option handling here, and the auto-highlighted option
  // isn't backfilled into the input — so read the highlight via aria-activedescendant.
  if (props.type !== 'email') {
    const input = e?.target
    const highlighted =
      input?.getAttribute?.('aria-expanded') === 'true' &&
      document.getElementById(input.getAttribute('aria-activedescendant'))?.textContent
    const value = highlighted || input?.value
    if (value) tagValue.value = value
  }
  nextTick(() => handleAddTag())
}

const handleTagRemove = (index) => {
  const tagToRemove = tags.value[index]
  if (tagToRemove) {
    handleRemoveTag(tagToRemove)
  }
}

// Extracted handlers to simplify inline template logic
const onEmailBlur = async (handleBlurFn, validateFn) => {
  if (typeof handleBlurFn === 'function') handleBlurFn()
  if (typeof validateFn === 'function') {
    await validateFn()
  }
}

const onAutocompleteChange = (val, meta, validateFn) => {
  tagValue.value = val
  if (meta && meta.validated && typeof validateFn === 'function') {
    validateFn()
  }
}

const onAutocompleteBlur = (handleBlurFn, validateFn) => {
  if (typeof handleBlurFn === 'function') handleBlurFn()
  if (typeof validateFn === 'function') validateFn()
}
</script>

<style lang="less" scoped>
.add-tag-button {
  padding: 5px 3px !important;
  // Pair with --primary-button-bg so the + icon stays legible when the brand color is light.
  color: var(--primary-button-text, var(--page-background-color)) !important;
  background-color: var(--primary-button-bg) !important;
  border: none;
}

.add-tag-link {
  font-size: var(--text-caption);
  color: var(--primary);
  padding: 4px 6px;
  border-radius: 4px;

  &:hover,
  &:focus-visible {
    background-color: var(--dropdown-hover-bg);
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
