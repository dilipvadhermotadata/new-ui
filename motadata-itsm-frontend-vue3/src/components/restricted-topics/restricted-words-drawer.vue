<template>
  <FlotoDrawer :open="open" width="45%" class="flex" @hide="handleCancel" @show="$emit('show')">
    <template #title>
      {{ t('restricted_words') }}
    </template>
    <template #trigger>
      <span />
    </template>

    <div class="flex flex-1 flex-col gap-4">
      <MRow class="items-center" :gutter="0">
        <MCol class="flex items-center gap-2 flex-1">
          <MInput v-model:value="search" :placeholder="t('search_restricted_words')" allow-clear>
            <template #prefix>
              <MIcon name="search" />
            </template>
          </MInput>
          <MButton
            type="primary"
            class="w-8 !flex items-center justify-center"
            :disabled="words.length >= 25"
            :title="words.length >= 25 ? 'Maximum 25 words allowed' : 'Add new word'"
            @click="addNewWord"
          >
            <MIcon name="plus" />
          </MButton>
        </MCol>
      </MRow>

      <!-- Words List -->
      <div class="flex-1 overflow-y-auto">
        <div
          v-if="filteredWords.length === 0"
          class="flex flex-col items-center justify-center text-center py-12"
        >
          <div class="mb-1 font-medium">
            {{ t('no_restricted_words') }}
          </div>
          <div class="text-secondary mb-3">
            {{ t('no_restricted_words_hint') }}
          </div>
          <MButton variant="default" @click="addNewWord" class="!flex items-center">
            <MIcon name="plus" class="mr-1" />
            <span>{{ t('add_word') }}</span>
          </MButton>
        </div>

        <div v-else class="space-y-2">
          <div v-for="(word, idx) in filteredWords" :key="idx" class="flex items-center gap-2">
            <div class="flex-1 flex flex-col gap-1">
              <MInput
                v-model:value="words[getActualIndex(word)]"
                :placeholder="t('enter_word')"
                :maxlength="50"
                class="w-full"
              />
            </div>
            <MButton
              variant="transparent"
              aria-label="Remove"
              @click="removeWord(word)"
              class="small-icon-button"
            >
              <MIcon name="trash-alt" size="md" class="text-secondary-red" />
            </MButton>
          </div>
        </div>
      </div>
    </div>

    <template #actions="{ hide }">
      <div class="flex items-center justify-end w-full">
        <MButton
          variant="default"
          class="mr-2"
          @click="
            () => {
              handleCancel()
              hide()
            }
          "
        >
          {{ t('cancel') }}
        </MButton>
        <MButton
          type="primary"
          @click="
            () => {
              handleSave()
              hide()
            }
          "
        >
          {{ t('save') }}
        </MButton>
      </div>
    </template>
  </FlotoDrawer>
</template>

<script setup>
import { useI18n } from '@/composables/useI18n'
import { ref, computed, watch, toRefs } from 'vue'

defineOptions({ name: 'RestrictedWordsDrawer' })

const props = defineProps({
  open: { type: Boolean, default: false },
  modelValue: {
    type: Array,
    default: () => [],
  },
})

const { t } = useI18n()

const emit = defineEmits(['update:open', 'update:modelValue', 'save', 'cancel', 'show'])

const { modelValue } = toRefs(props)
const search = ref('')
const words = ref(modelValue.value.slice())

watch(modelValue, (v) => {
  words.value = (v || []).slice()
})

const filteredWords = computed(() => {
  if (!search.value) return words.value
  const q = search.value.toLowerCase()
  return words.value.filter((w) =>
    String(w || '')
      .toLowerCase()
      .includes(q)
  )
})

function getActualIndex(word) {
  return words.value.indexOf(word)
}

function addNewWord() {
  if (words.value.length >= 25) {
    return
  }
  words.value.push('')
  // Clear search to show all words including the new one
  search.value = ''
}

function removeWord(word) {
  const index = words.value.indexOf(word)
  if (index >= 0) {
    words.value.splice(index, 1)
  }
}

function handleSave() {
  // Filter out empty strings and validate length
  const cleanedWords = words.value.filter((w) => {
    if (!w || !w.trim()) return false
    if (w.trim().length > 50) return false
    return true
  })

  if (cleanedWords.length === 0) {
    return
  }

  emit('update:modelValue', cleanedWords)
  emit('save', cleanedWords)
}

function handleCancel() {
  // Reset to original modelValue
  words.value = (props.modelValue || []).slice()
  search.value = ''
  emit('cancel')
  emit('update:open', false)
}
</script>
