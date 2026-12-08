<template>
  <FlotoAnchorLink :aria-label="t('clear_details')" @click="triggerAction">
    <slot name="trigger">
      <MIcon name="eraser" class="text-primary mr-2" />
      <span class="ml-1 action-menu-text">
        {{ t('clear_details') }}
      </span>
    </slot>
    <FlotoConfirmModal
      :open="showModal"
      prevent-auto-close-on-confirm
      :processing="processing"
      @cancel="showModal = false"
      @confirm="handleConfirmAction"
    >
      <MRow>
        <MCol :span="24" class="!flex justify-center">
          <MCol :span="3" class="icon-container">
            <MIcon name="eraser" class="w-full text-primary" size="2x" />
          </MCol>
          <MCol :span="21" class="!flex !flex-col !justify-center !items-center">
            <div>
              <MCheckboxGroup v-model="selectedFields" name="title here">
                <MCheckbox
                  v-for="option in checkboxOptions"
                  :key="option.value"
                  :value="option.value"
                  class="mr-4"
                >
                  {{ option.text }}
                </MCheckbox>
              </MCheckboxGroup>
            </div>
          </MCol>
        </MCol>
      </MRow>
      <template #actions>
        <MButton
          id="yes-btn"
          :loading="processing"
          :disabled="!selectedFields.length"
          @click.stop="handleConfirmAction"
          >{{ t('clear') }}</MButton
        >
        <MButton
          v-if="!processing"
          id="no-btn"
          class="mx-1"
          variant="default"
          @click.stop="showModal = false"
        >
          {{ t('cancel') }}
        </MButton>
      </template>
    </FlotoConfirmModal>
  </FlotoAnchorLink>
</template>

<script setup>
import { ref, computed } from 'vue'
import { useI18n } from '@/composables/useI18n'

defineOptions({ name: 'ClearDetails' })

const props = defineProps({
  type: { type: String, required: true },
  bulkClearDetailsItems: { type: Function, default: undefined },
})

const emit = defineEmits(['trigger', 'done'])

const { t, tc, __t } = useI18n()

const showModal = ref(false)
const processing = ref(false)
const selectedFields = ref([])

const checkboxOptions = computed(() => [
  { text: __t('logon_name'), value: 'userLogOnName' },
  { text: tc('email'), value: 'email' },
])

function handleConfirmAction() {
  emit('done')
  if (props.bulkClearDetailsItems && selectedFields.value.length) {
    processing.value = true
    props
      .bulkClearDetailsItems(selectedFields.value)
      .then(() => {
        showModal.value = false
        selectedFields.value = []
      })
      .finally(() => {
        processing.value = false
        showModal.value = false
        selectedFields.value = []
      })
  } else {
    showModal.value = false
  }
}

function triggerAction() {
  emit('trigger')
  // show modal after dropdown is hidden
  setTimeout(() => {
    showModal.value = true
    selectedFields.value = []
  }, 400)
}
</script>
