<template>
  <div class="flex flex-col gap-4">
    <TransitionGroup name="placeholder">
      <div
        v-for="(trigger, idx) in triggers"
        :key="trigger.guid || idx"
        class="wf-trigger-group flex flex-col gap-1"
      >
        <div class="wf-item-head">
          <span class="wf-item-pill">{{ __t('trigger_number', { number: idx + 1 }) }}</span>
          <!-- A workflow needs at least one trigger, so the last remaining trigger has no
               delete affordance — this keeps the required attribute in play and prevents
               saving a triggerless workflow. -->
          <MTooltip v-if="triggers.length > 1" placement="bottomRight">
            <template v-slot:trigger>
              <MButton
                variant="transparent"
                class="wf-item-delete"
                :aria-label="t('remove')"
                @click="handleRemove(idx)"
              >
                <MIcon name="trash-alt" size="md" class="text-secondary-red" aria-hidden="true" />
              </MButton>
            </template>
            {{ t('remove') }}
          </MTooltip>
        </div>
        <TriggerInput
          :ref="(el) => setTriggerInputRef(idx, el)"
          v-bind="$attrs"
          :model-value="trigger"
          :trigger-options="filteredTriggerOptions"
          :asset-type-module-name="assetTypeModuleName"
          :module-name="moduleName"
          :available-asset-type="availableAssetType"
          :show-labels="idx === 0 || showLabels"
          @update:model-value="handleChange(idx, $event)"
          @remove="handleRemove(idx)"
        />
      </div>
    </TransitionGroup>
    <div class="flex flex-col gap-1">
      <div class="flex">
        <MButton
          id="wf-add-btn"
          variant="default"
          class="floto-btn mt-2 main-add-btn"
          @click="addNewTrigger"
        >
          <MIcon name="plus" size="sm" aria-hidden="true" /> {{ t('add_trigger') }}
        </MButton>
      </div>
      <p class="text-sm mt-1 leading-snug page-secondary-text-color">
        {{ __t('add_multiple_triggers_helper') }}
      </p>
    </div>
  </div>
</template>

<script setup>
import { ref, computed, nextTick } from 'vue'
import { useI18n } from '@/composables/useI18n'
import { generateId } from '@utils/id'
import TriggerInput from './trigger-input.vue'

defineOptions({ name: 'TriggerList' })

const { t, __t } = useI18n()

const props = defineProps({
  modelValue: { type: Array, required: true },
  triggerOptions: { type: Array, default: () => [] },
  assetTypeModuleName: { type: String, default: null },
  showLabels: { type: Boolean, default: false },
  moduleName: { type: String, default: null },
  availableAssetType: { type: String, default: null },
})

const emit = defineEmits(['update:modelValue', 'description-change'])

// Store refs to TriggerInput components
const triggerInputRefs = ref({})

function setTriggerInputRef(idx, el) {
  if (el) {
    triggerInputRefs.value[idx] = el
  } else {
    delete triggerInputRefs.value[idx]
  }
}

const triggers = computed({
  get() {
    return props.modelValue
  },
  set(val) {
    emit('update:modelValue', val)
  },
})

const filteredTriggerOptions = computed(() => {
  const selected = (triggers.value || []).map((tr) => tr.trigger)
  return (props.triggerOptions || []).map((option) => ({
    ...option,
    disabled: selected.indexOf(option.value) >= 0 && option.transitional === false,
  }))
})

function handleRemove(idx) {
  const arr = [...(triggers.value || [])]
  arr.splice(idx, 1)
  triggers.value = arr
  // Update combined description after removing trigger
  generateCombinedDescription()
}

function handleChange(idx, change) {
  const arr = [...(triggers.value || [])]
  // Extract description from the change
  const { description, ...triggerChange } = change
  arr[idx] = { ...arr[idx], ...triggerChange, description }
  triggers.value = arr
  // Generate combined description from all triggers
  generateCombinedDescription()
}

function generateCombinedDescription() {
  nextTick(() => {
    // Collect descriptions from all triggers
    const descriptions = []

    triggers.value.forEach((trigger, index) => {
      if (
        triggerInputRefs.value[index] &&
        triggerInputRefs.value[index].description &&
        triggerInputRefs.value[index].description.trim()
      ) {
        // Prefer component ref description (always up-to-date)
        descriptions.push(triggerInputRefs.value[index].description)
      } else if (trigger.description && trigger.description.trim()) {
        descriptions.push(trigger.description)
      }
    })

    if (descriptions.length > 0) {
      // Format with numbers and new lines: "1. Description\n2. Description"
      const combinedDescription = descriptions
        .map((desc, index) => `${index + 1}. ${desc}`)
        .join('\n')

      emit('description-change', combinedDescription)
    }
  })
}

function addNewTrigger() {
  triggers.value = [
    ...(triggers.value || []),
    {
      guid: generateId(),
      trigger: undefined,
      event: undefined,
      transitionFrom: undefined,
      transitionTo: undefined,
    },
  ]
}
</script>

<style lang="less" scoped>
// Per-target: the trigger group's delete (trash) is hidden by default and only
// revealed when the group is hovered/focused — keeps the card clean until the
// user reaches for it. Scoped to .wf-trigger-group so other drawers' always-on
// delete buttons stay unchanged. Opacity (not display) so layout never shifts.
.wf-trigger-group {
  :deep(.wf-item-delete) {
    opacity: 0;
    pointer-events: none;
    transition: opacity 0.15s ease;
  }

  &:hover :deep(.wf-item-delete),
  &:focus-within :deep(.wf-item-delete) {
    opacity: 1;
    pointer-events: auto;
  }
}
</style>
