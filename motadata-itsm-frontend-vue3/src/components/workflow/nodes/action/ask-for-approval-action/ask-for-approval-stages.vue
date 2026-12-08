<template>
  <!-- Stages stacked vertically (Figma): each stage is a "Stage N" pill with
       duplicate/delete actions, followed by its full-width form. "+ Add Stage"
       sits below all stages. -->
  <div ref="listRef" class="approval-stages flex flex-col">
    <!-- Multi-stage approvals must be NAMED (Vue 2 parity): the name feeds the payload's
         `subject` and is required — without it every multi-stage approval saved with an
         empty subject. Single-stage approvals stay unnamed, as before. -->
    <FlotoFormItem
      v-if="stages.length > 1"
      v-model="subject"
      class="mb-4"
      :label="t('name')"
      :placeholder="t('name')"
      rules="required|subject"
    />
    <div v-for="(stage, index) in stages" :key="stage.guid" :data-wf-item="stage.guid" class="mb-4">
      <div class="wf-item-head">
        <span class="wf-item-pill">{{ t('stage') }} {{ index + 1 }}</span>
        <div class="flex items-center gap-1">
          <MButton
            variant="transparent"
            class="!px-1 !py-0 !flex !items-center"
            :aria-label="t('collapse')"
            @click="toggleCollapse(stage.guid)"
          >
            <MIcon
              :name="isCollapsed(stage.guid) ? 'chevron-down' : 'chevron-up'"
              class="page-secondary-text-color"
              aria-hidden="true"
            />
          </MButton>
          <MTooltip>
            <template #trigger>
              <MButton
                variant="transparent"
                class="!px-1 !py-0 !flex !items-center"
                @click="handleDuplicateStage(index)"
              >
                <MIcon name="copy" class="page-secondary-text-color" size="md" />
              </MButton>
            </template>
            {{ t('duplicate') }}
          </MTooltip>
          <MTooltip v-if="stages.length > 1">
            <template #trigger>
              <MButton
                variant="transparent"
                class="wf-item-delete"
                :aria-label="t('remove')"
                @click="handleRemoveStage(index)"
              >
                <MIcon name="trash-alt" size="md" class="text-secondary-red" aria-hidden="true" />
              </MButton>
            </template>
            {{ t('delete') }}
          </MTooltip>
        </div>
      </div>

      <AskForApprovalStage
        v-show="!isCollapsed(stage.guid)"
        :model-value="stage"
        :stage-number="index + 1"
        :can-remove="false"
        :can-add="false"
        @update:model-value="updateStage(index, $event)"
      />
    </div>

    <div class="flex">
      <MButton
        v-if="canAddStage"
        id="wf-add-btn"
        variant="default"
        class="main-add-btn wf-add-btn"
        @click="handleAddStage"
      >
        <MIcon name="plus" size="sm" aria-hidden="true" /> {{ t('add_stage') }}
      </MButton>
    </div>
  </div>
</template>

<script setup>
import { computed, ref } from 'vue'
import CloneDeep from 'lodash/cloneDeep'
import { generateId } from '@utils/id'
import { useI18n } from '@/composables/useI18n'
import { clampWorkflowScroll, scrollToWorkflowItem } from '../../helpers/scroll-to-item'
import { getDefaultStage } from './ask-for-approval-action-node.vue'
import AskForApprovalStage from './ask-for-approval-stage.vue'

defineOptions({ name: 'AskForApprovalStages' })

const props = defineProps({
  modelValue: { type: Object, required: true },
})

const emit = defineEmits(['update:modelValue'])

const { t, tc } = useI18n()

const stages = computed(() => props.modelValue.stages || [])

// Approval name → payload `subject` (only rendered/required for multi-stage).
const subject = computed({
  get() {
    return props.modelValue.subject
  },
  set(value) {
    emit('update:modelValue', { ...props.modelValue, subject: value })
  },
})

const canAddStage = computed(() => stages.value.length < 10)

// Per-stage collapse state (keyed by stage guid) so each stage can be expanded/
// collapsed independently via its header chevron.
const collapsed = ref({})
const listRef = ref(null)
function toggleCollapse(guid) {
  collapsed.value = { ...collapsed.value, [guid]: !collapsed.value[guid] }
}
function isCollapsed(guid) {
  return !!collapsed.value[guid]
}

function updateStage(index, value) {
  const newStages = [...stages.value]
  newStages[index] = value
  emit('update:modelValue', { ...props.modelValue, stages: newStages })
}

function handleAddStage() {
  emit('update:modelValue', {
    ...props.modelValue,
    stages: [...stages.value, getDefaultStage()],
  })
}

function handleRemoveStage(index) {
  const newStages = [...stages.value]
  newStages.splice(index, 1)
  emit('update:modelValue', { ...props.modelValue, stages: newStages })
  clampWorkflowScroll(listRef.value)
}

function handleDuplicateStage(index) {
  const source = stages.value[index]
  const cloned = { ...CloneDeep(source), guid: generateId() }
  const newStages = [...stages.value.slice(0, index + 1), cloned, ...stages.value.slice(index + 1)]
  emit('update:modelValue', { ...props.modelValue, stages: newStages })
  scrollToWorkflowItem(listRef.value, cloned.guid)
}
</script>
