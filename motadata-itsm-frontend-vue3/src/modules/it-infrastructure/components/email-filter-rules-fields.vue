<template>
  <div class="grid grid-cols-2 gap-x-3 items-start">
    <MCollapse v-for="column in columns" :key="column.key" class="collapse-menu">
      <MCollapsePanel :key="column.key" class="!mb-0">
        <template #header>
          <div>
            <div
              :id="`email-filter-${column.key}-header`"
              class="flex items-center gap-1.5 text-[13px] font-medium text-regular"
            >
              <MIcon :name="column.icon" class="text-neutral-light" />
              {{ column.text }}
            </div>
            <div v-if="column.description" class="mt-1 text-[11px] text-neutral-light">
              {{ column.description }}
            </div>
          </div>
        </template>
        <FlotoFormItem
          v-for="(field, fieldIndex) in column.fields"
          :id="field.id"
          :key="field.id"
          :label="__t(field.label)"
          :class="fieldIndex === column.fields.length - 1 ? '!mb-0 !pb-0' : '!mb-2'"
        >
          <FlotoTagsInput
            :model-value="modelValue[field.key]"
            :type="field.type"
            :title="field.type === 'keywords' ? tc('keyword') : undefined"
            :variant="field.type === 'email' ? undefined : 'neutral-lighter'"
            :excluded-values="field.pair ? modelValue[field.pair] : undefined"
            :excluded-message="duplicateMessage"
            compact
            @update:model-value="updateRule(field.key, $event)"
            @error="(msg) => (tagErrors[field.key] = msg)"
          />
          <!-- Sits on the hint row; pe-36 reserves the end-aligned "Press Enter to add" (flips in RTL) so a
               long message wraps beside it. ponytail: sized to the English hint, widen if a locale overflows. -->
          <div
            v-if="fieldError(field)"
            :id="`${field.id}-error`"
            class="-mt-3.5 ps-0.5 pe-36 text-xs text-secondary-red"
          >
            {{ fieldError(field) }}
          </div>
        </FlotoFormItem>
      </MCollapsePanel>
    </MCollapse>
  </div>
</template>

<script setup>
import { reactive, computed } from 'vue'
import { useI18n } from '@/composables/useI18n'
import { overlaps } from '../helpers/email-filter-rules'

defineOptions({ name: 'EmailFilterRulesFields' })

const props = defineProps({
  // The config's emailFilter object; may be missing on configs saved before filters existed.
  modelValue: { type: Object, default: () => ({}) },
  // Subject keywords are Ignore-only and Incoming-only (ignoreKeywords).
  showKeywords: { type: Boolean, default: false },
  allowDescription: { type: String, default: '' },
  ignoreDescription: { type: String, default: '' },
})

const emit = defineEmits(['update:modelValue'])

const { t, tc, __t } = useI18n()

// Surfaced from FlotoTagsInput's @error so the message renders below the box.
const tagErrors = reactive({})

const duplicateMessage = computed(() => __t('filter_duplicate_value_error'))

// A row is [allow, ignore] for one type; `pair` is the same type in the other box.
// Keywords have no Allow field.
const row = (name, type, label, allowKey, ignoreKey) => [
  allowKey && { id: `allow-${name}`, type, label, key: allowKey, pair: ignoreKey },
  { id: `ignore-${name}`, type, label, key: ignoreKey, pair: allowKey },
]

const rows = computed(() => [
  row('emails', 'email', 'email_addresses', 'allowEmails', 'ignoreEmails'),
  row('domains', 'domain', 'domains', 'allowDomains', 'ignoreDomains'),
  ...(props.showKeywords
    ? [row('keywords', 'keywords', 'subject_keywords', null, 'ignoreKeywords')]
    : []),
])

const columns = computed(() =>
  [
    { key: 'allow', text: t('allow'), icon: 'envelope', description: props.allowDescription },
    { key: 'ignore', text: t('ignore'), icon: 'ban', description: props.ignoreDescription },
  ].map((column, i) => ({ ...column, fields: rows.value.map((r) => r[i]).filter(Boolean) }))
)

// Entry is blocked via excluded-values, so an overlap here only comes from saved data; flag it on
// both cells of the row (the forms also block submit on it).
function fieldError(field) {
  if (tagErrors[field.key]) return tagErrors[field.key]
  const conflicts =
    field.pair && overlaps(props.modelValue[field.key], props.modelValue[field.pair])
  return conflicts ? duplicateMessage.value : ''
}

function updateRule(field, value) {
  emit('update:modelValue', { ...props.modelValue, [field]: value })
}
</script>
