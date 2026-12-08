<template>
  <MRow>
    <MCol :size="12">
      <h6 class="mb-1 text-sm font-semibold text-regular">
        {{ hasT('visibility_and_sharing') ? t('visibility_and_sharing') : t('visibility') }}
      </h6>
    </MCol>
    <MCol :size="12">
      <WidgetAccessLevel
        :value="value"
        :reset-form="resetForm"
        :disabled="disabled"
        :cxo-users="cxoUsers"
      />
    </MCol>
    <MCol :size="12">
      <h6 class="mt-4 mb-2 text-sm font-semibold text-regular">{{ t('text_layout') }}</h6>
      <div class="flex gap-2">
        <button
          v-for="v in variants"
          :key="v.key"
          type="button"
          :disabled="disabled"
          class="flex flex-col items-center gap-1.5 w-21 p-2 rounded-md border text-xs cursor-pointer"
          :class="
            value.variant === v.key
              ? 'border-[var(--primary)] bg-[var(--nav-hover-bg)] font-semibold'
              : 'border-[var(--border-color)] bg-transparent text-muted'
          "
          @click="value.variant = v.key"
        >
          <span
            class="flex flex-col gap-1 w-full p-1.5 rounded bg-white border border-[var(--border-color)]"
          >
            <template v-if="v.key === 'header'">
              <span class="h-1 mx-3 rounded-full bg-[var(--neutral-light)]" />
            </template>
            <template v-else>
              <span v-for="n in 3" :key="n" class="h-0.5 rounded-full bg-[var(--neutral-light)]" />
            </template>
          </span>
          {{ v.label }}
        </button>
      </div>
    </MCol>
    <MCol :size="12">
      <h6 class="mt-4 mb-2 text-sm font-semibold text-regular field-lable-required">
        {{ t('text_to_display') }}
      </h6>
      <div
        class="rounded-md border border-[var(--border-color)] overflow-hidden [&_.editor-container]:border-0! [&_.editor-container]:p-0! [&_.aie-container]:border-0! [&_.ant-form-item]:m-0! [&_.ant-form-item]:p-0!"
      >
        <!-- the heading above is the label; validation-label keeps it in the error message -->
        <FlotoFormItem
          id="content-input"
          v-model="value.content"
          :validation-label="t('text_to_display')"
          rules="required"
        >
          <FlotoRichEditor
            v-model="value.content"
            :disabled="disabled"
            :placeholder="t('free_text_placeholder')"
            :disallowed-extensions="disallowedExtensions"
            formats-open
          />
        </FlotoFormItem>
      </div>
      <div
        class="mt-1 text-right text-xs"
        :class="textLength > MAX_LENGTH ? 'text-[var(--secondary-red)]' : 'text-muted'"
      >
        {{ textLength }} / {{ MAX_LENGTH }}
      </div>
    </MCol>
  </MRow>
</template>

<script setup>
import { ref, computed, onMounted } from 'vue'
import { useI18n } from '@/composables/useI18n'
import WidgetAccessLevel from './widget-access-level.vue'
import { getUsersApi } from '@/modules/users/users-api'
import { transformTechnicianPickerOptions } from '@/data/user'

defineOptions({ name: 'FreeTextForm' })

const props = defineProps({
  value: { type: Object, required: true },
  resetForm: { type: Function, default: () => {} },
  disabled: { type: Boolean, default: false },
})

const { t, te } = useI18n()

const hasT = (key) => typeof te === 'function' && te(key)

const cxoUsers = ref([])

const MAX_LENGTH = 600
const variants = [
  { key: 'default', label: t('default') },
  { key: 'header', label: t('header') },
]
const textLength = computed(
  () =>
    new DOMParser().parseFromString(props.value.content || '', 'text/html').body.textContent.length
)

// Toolbar keep-list: font family/size, B/I/U, align, lists, highlight, colour, image, link.
const disallowedExtensions = [
  'paragraph',
  'horizontal-rule',
  'table',
  'table-background',
  'video',
  'import-html',
  'full-screen',
  'ai',
  'undo',
  'redo',
]

onMounted(() => {
  getUsersApi('technician', { onlyCxoUser: true }, {}, undefined, undefined).then((data) => {
    cxoUsers.value = (data.items || []).map(transformTechnicianPickerOptions)
  })
})
</script>
