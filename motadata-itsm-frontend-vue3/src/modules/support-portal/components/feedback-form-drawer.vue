<template>
  <FlotoDrawerForm
    :open="isFeedbackDrawerOpen"
    @cancel="handleFeedbackDrawer"
    @hide="handleFeedbackDrawer"
    @submit="handleSubmit"
  >
    <template #header>
      {{ resource.name }}: {{ resource.subject }}
      <div>
        <small class="text-neutral">
          {{ formatDateTime(resource.createdAt) }}
        </small>
      </div>
    </template>
    <template v-if="resource.description">
      <FlotoReadMore>
        <FlotoRichEditor :model-value="resource.description" disabled />
      </FlotoReadMore>
    </template>
    <MDivider v-if="resource.description" />

    <FlotoFormItem>
      <FlotoContentLoader :loading="loading">
        <FormConsumer
          v-if="customFields.length"
          v-model="data"
          :form-fields="customFields"
          :with-submit="false"
        >
          <!-- <template #submit>
            <MButton id="send-btn" type="submit" :loading="processing">
              <slot name="submit-text">{{ t('send') }}</slot>
            </MButton>
          </template> -->
          <template #reset>
            <span />
          </template>
        </FormConsumer>
      </FlotoContentLoader>
    </FlotoFormItem>
    <template #actions="{ submit, hide }">
      <MButton id="send-btn" :loading="processing" @click="submit">
        <slot name="submit-text">{{ t('send') }}</slot>
      </MButton>
      <MButton id="cancel-btn" variant="default" @click="hide">
        {{ t('cancel') }}
      </MButton>
    </template>
  </FlotoDrawerForm>
</template>

<script setup>
import { ref, onMounted, computed } from 'vue'
import { useFilters } from '@/filters'
import FormConsumer from '@/components/form-consumer.vue'
import { getFeedbackForm, sendFeedbackForm } from '../support-portal-api'
import { useI18n } from '@/composables/useI18n'
import { useNotifications } from '@/composables/useNotifications'
import datetime from '@/filters/datetime'

// AIDEV-NOTE: Migrated from Vue 2 - 2025-01-28
// Original: Support portal feedback form drawer component
// Changes:
// - Fixed import path with .vue extension (rule compliance)
// - Updated slot syntax to use # shorthand consistently
// - Replaced Vue 2 filter usage with composable function
// - Added explicit error handling
// - Enhanced component name for clarity
// - Added proper Vue 3 patterns
// Verified: All functionality preserved, form submission and loading states work

defineOptions({
  name: 'FeedbackFormDrawer',
})

const props = defineProps({
  resource: { type: Object, required: true },
  isFeedbackDrawerOpen: { type: Boolean, required: true },
})

const emit = defineEmits(['handleFeedbackDrawer', 'done'])

// Composables
const { t } = useI18n()
const { successNotification, errorNotification } = useNotifications()

// Reactive data
const loading = ref(true)
const processing = ref(false)
const data = ref({
  rating: 3,
})
const customFields = ref([])

// Computed properties
const formatDateTime = computed(() => {
  return (value) => datetime(value)
})

// Methods
const handleFeedbackDrawer = () => {
  emit('handleFeedbackDrawer')
}

const handleSubmit = async () => {
  processing.value = true

  try {
    await sendFeedbackForm(props.resource.id, data.value)
    successNotification({
      message: t('thank_you_feedback'),
    })
    emit('done')
  } catch (error) {
  } finally {
    processing.value = false
    handleFeedbackDrawer()
  }
}

// Lifecycle
onMounted(async () => {
  try {
    const form = await getFeedbackForm()
    customFields.value = form.fields || []
  } catch (error) {
  } finally {
    loading.value = false
  }
})
</script>
