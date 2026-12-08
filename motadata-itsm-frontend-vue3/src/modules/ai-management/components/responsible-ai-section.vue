<template>
  <!-- Guardrails note -->
  <MRow :gutter="0" class="mb-4">
    <MCol :size="12">
      <FlotoFormItem
        id="guardrails-note-input"
        v-model="formData.guardrailsInstruction"
        type="textarea"
        rules="max:1000"
        :rows="3"
        :placeholder="t('guardrails_placeholder')"
        :disabled="guardrailsDisabled"
      >
        <template #label>
          <div class="flex items-center gap-1">
            <span>{{ t('guardrails') }}</span>
            <MTooltip>
              <template #trigger>
                <MIcon name="info-circle" class="text-primary" />
              </template>
              {{ t('guardrails_help') }}
            </MTooltip>
          </div>
        </template>
      </FlotoFormItem>
    </MCol>
  </MRow>

  <!-- PII detection -->
  <MRow :gutter="0" class="mb-4">
    <MCol :size="12">
      <MCard class="pii-card">
        <div class="flex items-center justify-between">
          <div>
            <div class="font-medium">
              {{ t('enable_pii_detection') }}
            </div>
            <div class="opacity-70">
              {{ t('enable_pii_detection_hint') }}
            </div>
          </div>
          <MSwitch
            :checked="formData.piiConfig?.enabled"
            class="ml-auto"
            :disabled="disabled"
            @update:checked="(val) => updatePiiConfigEnabled(val)"
          />
        </div>
      </MCard>
    </MCol>
  </MRow>

  <!-- PII Detection Section (shown when enabled) -->
  <MRow v-if="formData.piiConfig?.enabled" :gutter="0" class="mb-4">
    <MCol :size="12">
      <MCard class="manage-pii-card">
        <div class="flex flex-col items-center text-center">
          <div class="font-medium mb-2">
            {{ t('pii_detection') }}
          </div>
          <div v-if="!formData.piiConfig.entities?.length" class="text-secondary mb-3">
            {{ t('no_pii_patterns_yet') }}
          </div>
          <div v-else class="mb-3 w-full">
            <p>
              {{ formData.piiConfig.entities.length }}
              {{ t('pii_patterns_added') }}
            </p>
          </div>
          <MButton
            v-if="!disabled || formData.piiConfig.entities.length > 0"
            variant="default"
            @click="piiDrawerOpen = true"
            class="!flex items-center justify-center"
          >
            <MIcon name="plus" size="md" />
            {{ formData.piiConfig.entities.length > 0 ? t('manage_pii') : t('add_pii') }}
          </MButton>
        </div>
      </MCard>
    </MCol>
  </MRow>

  <AddPiiDrawer
    v-model:open="piiDrawerOpen"
    :modelValue="formData.piiConfig?.entities || []"
    :disabled="disabled"
    @update:modelValue="(val) => updatePiiConfigEntities(val)"
    @save="onPiiSave"
  />
</template>

<script setup>
import { ref, computed, onMounted } from 'vue'
import { useI18n } from '@/composables/useI18n'
import AddPiiDrawer from '@/components/restricted-topics/add-pii-drawer.vue'
import constants from '@/constants'
import { getPiiSupportedDataApi } from '../ai-management-api'

const props = defineProps({
  modelValue: {
    type: Object,
    default: () => ({}),
  },
  disabled: {
    type: Boolean,
    default: false,
  },
  oobMode: {
    type: Boolean,
    default: false,
  },
})

const emit = defineEmits(['update:modelValue'])

const { t } = useI18n()

// Guardrails is disabled in oobMode or when disabled prop is true
const guardrailsDisabled = computed(() => props.disabled || props.oobMode)

const formData = computed({
  get: () => props.modelValue,
  set: (value) => emit('update:modelValue', value),
})

const topicsDrawerOpen = ref(false)
const wordsDrawerOpen = ref(false)
const piiDrawerOpen = ref(false)

const wordsForDrawer = computed({
  get: () => {
    const words = formData.value.restrictedWords || []
    // If words are already objects, return as is
    if (words.length > 0 && typeof words[0] === 'object' && words[0].word !== undefined) {
      return words
    }
    // Transform strings to objects
    return words.map((word, idx) => ({
      id: `word-${idx}`,
      word: typeof word === 'string' ? word : word.word || '',
      dateAdded: typeof word === 'object' ? word.dateAdded : Date.now(),
      addedBy: typeof word === 'object' ? word.addedBy : { name: 'System' },
    }))
  },
  set: (value) => {
    // Keep the drawer format in formData
    formData.value.restrictedWords = value
  },
})

// Display words (extract text for display)
const displayWords = computed(() => {
  return formData.value.restrictedWords || []
})

function getWordText(word) {
  if (typeof word === 'string') {
    return word
  }
  return word.word || ''
}

function removeWord(idx) {
  const list = (formData.value.restrictedWords || []).slice()
  list.splice(idx, 1)
  formData.value.restrictedWords = list
}

function onTopicsSave(list) {
  formData.value.restrictedTopics = list.slice()
}

function onWordsSave(list) {
  formData.value.restrictedWords = list.slice()
}

function getPiiPatternText(pattern) {
  if (typeof pattern === 'string') {
    return pattern
  }
  return pattern.name || pattern.pattern || pattern.identifier || ''
}

function removePiiPattern(idx) {
  if (!formData.value.piiConfig) {
    formData.value.piiConfig = { enabled: false, entities: [] }
    return
  }
  if (!Array.isArray(formData.value.piiConfig.entities)) {
    formData.value.piiConfig.entities = []
    return
  }
  const list = formData.value.piiConfig.entities.slice()
  list.splice(idx, 1)
  formData.value.piiConfig.entities = list
}

function onPiiSave(list) {
  if (!formData.value.piiConfig) {
    formData.value.piiConfig = { enabled: true, entities: [] }
  }
  formData.value.piiConfig.entities = list.slice()
}

function updatePiiConfigEnabled(val) {
  if (!formData.value.piiConfig) {
    formData.value.piiConfig = { enabled: false, entities: [] }
  }
  formData.value.piiConfig.enabled = val
}

function updatePiiConfigEntities(val) {
  if (!formData.value.piiConfig) {
    formData.value.piiConfig = { enabled: false, entities: [] }
  }
  formData.value.piiConfig.entities = val
}
</script>
