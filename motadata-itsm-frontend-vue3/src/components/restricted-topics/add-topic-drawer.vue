<template>
  <FlotoDrawerForm :open="open" width="40%" @cancel="handleCancel" @submit="handleSubmit">
    <template #header>
      {{ isEditMode ? t('edit_topic') : t('add_topic') }}
    </template>

    <FlotoScrollView class="flex-1">
      <div class="px-4 py-4">
        <FlotoFormItem
          v-model="formData.name"
          :label="t('topic_name')"
          :validation-label="t('topic_name')"
          rules="required|max:100"
          :placeholder="t('enter_topic_name')"
        />

        <FlotoFormItem
          v-model="formData.description"
          :label="t('definition')"
          :validation-label="t('definition')"
          rules="required|max:255"
          type="textarea"
          :rows="3"
          :placeholder="t('enter_definition')"
        />

        <FlotoFormItem
          v-model="formData.examplePhrases"
          :label="tc('sample_phrases', 2)"
          :validation-label="tc('sample_phrases', 2)"
          rules="required|array_min_length:1|array_max_length:3"
        >
          <div class="flex flex-col gap-2">
            <!-- Phrases List -->
            <div v-if="formData.examplePhrases.length > 0" class="space-y-2">
              <div
                v-for="(phrase, idx) in formData.examplePhrases"
                :key="idx"
                class="flex items-start gap-2"
              >
                <FlotoFormItem
                  :vid="`phrase_${idx}`"
                  v-model="formData.examplePhrases[idx]"
                  :placeholder="t('enter_phrase')"
                  :validation-label="tc('sample_phrases', 1)"
                  rules="required|max:255"
                  class="flex-1 mb-0"
                />
                <MButton
                  variant="transparent"
                  aria-label="Remove phrase"
                  @click="removePhrase(idx)"
                  class="!p-1 mt-1"
                >
                  <MIcon name="trash-alt" size="md" class="text-secondary-red" />
                </MButton>
              </div>
            </div>

            <!-- Add Button -->
            <MButton
              variant="default"
              class="!flex items-center max-w-max mt-2"
              @click="addPhrase"
              :disabled="formData.examplePhrases.length >= 3"
            >
              <MIcon name="plus" />
              <span>{{ t('add_phrase') }}</span>
            </MButton>
          </div>
        </FlotoFormItem>
      </div>
    </FlotoScrollView>

    <template #actions="{ submit, hide, processing }">
      <div class="flex items-center justify-end w-full">
        <MButton id="cancel-btn" variant="default" @click="hide">
          {{ t('cancel') }}
        </MButton>
        <MButton id="add-btn" type="primary" :loading="processing" @click="submit">
          {{ isEditMode ? t('update') : t('add') }}
        </MButton>
      </div>
    </template>
  </FlotoDrawerForm>
</template>

<script setup>
import { useI18n } from '@/composables/useI18n'
import { useNotifications } from '@/composables/useNotifications'
import { ref, computed, watch } from 'vue'

defineOptions({ name: 'AddTopicDrawer' })

const props = defineProps({
  open: { type: Boolean, default: false },
  topic: {
    type: Object,
    default: null,
  },
})

const { t, tc } = useI18n()
const { errorNotification } = useNotifications()

const emit = defineEmits(['update:open', 'save', 'cancel'])

const formData = ref({
  name: '',
  description: '',
  examplePhrases: [],
})

const isEditMode = computed(() => !!props.topic)

watch(
  () => props.open,
  (newValue) => {
    if (newValue) {
      if (props.topic) {
        // Edit mode - populate form
        const examplePhrases = Array.isArray(props.topic.examplePhrases)
          ? props.topic.examplePhrases
          : []

        formData.value = {
          name: props.topic.name || '',
          description: props.topic.description || '',
          examplePhrases: examplePhrases.length > 0 ? [...examplePhrases] : [],
        }
      } else {
        // Add mode - reset form
        formData.value = {
          name: '',
          description: '',
          examplePhrases: [],
        }
      }
    }
  }
)

watch(
  () => props.open,
  (v) => emit('update:open', v)
)

function addPhrase() {
  formData.value.examplePhrases.push('')
}

function removePhrase(idx) {
  formData.value.examplePhrases.splice(idx, 1)
}

function handleSubmit() {
  // Extract valid phrases from formData.examplePhrases
  const validPhrases = formData.value.examplePhrases
    .map((phrase) => (phrase ? String(phrase).trim() : ''))
    .filter(Boolean)

  emit('save', {
    name: formData.value.name,
    description: formData.value.description,
    examplePhrases: validPhrases,
  })
  handleCancel()
}

function handleCancel() {
  emit('cancel')
  emit('update:open', false)
}
</script>

<style scoped>
.small-icon-button {
  padding: 4px 8px;
  min-width: auto;
}
</style>
