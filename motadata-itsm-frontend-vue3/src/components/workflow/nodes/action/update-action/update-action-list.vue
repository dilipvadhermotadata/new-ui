<template>
  <div class="flex flex-col actions-list">
    <TransitionGroup v-if="formData.length > 0" name="placeholder" class="action-list-container">
      <template v-for="(action, index) in formData" :key="action.guid ?? index">
        <div class="flex flex-col justify-center action-item">
          <div class="flex items-center justify-between mb-2">
            <span>{{ __t('attribute_number', { number: index + 1 }) }}</span>
            <MTooltip placement="bottomRight">
              <template v-slot:trigger>
                <MButton
                  :id="`remove-action-btn-${action.guid}`"
                  variant="transparent"
                  :class="['wf-item-delete', { invisible: isMandatory(action) }]"
                  :aria-label="t('remove')"
                  @click="handleRemoveAction(action.guid)"
                >
                  <MIcon name="trash-alt" size="md" class="text-secondary-red" aria-hidden="true" />
                </MButton>
              </template>
              {{ t('remove_field') }}
            </MTooltip>
          </div>
          <UpdateActionInput
            class="flex-1 min-w-0"
            v-bind="$attrs"
            :model-value="action"
            :action-options="availableActionOptions"
            :show-labels="showLabels"
            :use-description="useDescription"
            :action-size="actionSize"
            :value-size="valueSize"
            :module-name="moduleName"
            :use-cc-email="useCcEmail"
            :use-email-content="useEmailContent"
            :use-sms-content="useSmsContent"
            @update:model-value="handleChange(action.guid, $event)"
          />
          <!-- <MTooltip v-if="!isMandatory(action)" placement="bottomRight">
            <template v-slot:trigger>
              <MButton
                id="remove-action-btn"
                variant="transparent"
                class="wf-item-delete shrink-0"
                :aria-label="t('remove')"
                @click="handleRemoveAction(action.guid)"
              >
                <MIcon name="trash-alt" size="md" class="text-secondary-red" aria-hidden="true" />
              </MButton>
            </template>
            {{ t('remove_field') }}
          </MTooltip> -->
        </div>
      </template>
    </TransitionGroup>
    <div class="flex">
      <MButton
        v-if="maxAllowedAction ? formData.length < maxAllowedAction : true"
        id="wf-add-btn"
        variant="default"
        class="floto-btn main-add-btn -mb-1"
        @click="addNewAction"
      >
        <MIcon name="plus" size="sm" aria-hidden="true" /> {{ t('add_field') }}
      </MButton>
    </div>
  </div>
</template>

<script setup>
/**
 * Vue 3 equivalent of Vue 2's model: { event: 'change' } pattern.
 * Uses defineModel() for automatic bidirectional v-model support,
 * with a local formData ref for internal mutations (matching Vue 2's data() pattern).
 */
import { ref, computed, watch, inject } from 'vue'
import { useI18n } from '@/composables/useI18n'
import { generateId } from '@utils/id'
import FindIndex from 'lodash/findIndex'
import UpdateActionInput from './update-action-input.vue'
import constants from '@/constants'

defineOptions({ name: 'UpdateActionList' })

const props = defineProps({
  moduleName: { type: String, default: undefined },
  actionOptions: { type: Array, required: true },
  useDescription: { type: Boolean, default: true },
  showLabels: { type: Boolean, default: false },
  actionSize: { type: Number, default: 4 },
  valueSize: { type: Number, default: 4 },
  useEmailContent: { type: Boolean, default: true },
  useSmsContent: { type: Boolean, default: true },
  maxAllowedAction: { type: Number, default: undefined },
  useCcEmail: { type: Boolean, default: false },
})

// defineModel replaces Vue 2's model: { event: 'change' }
// It creates a writable ref that auto-syncs with parent's v-model
const model = defineModel({ type: Array, required: true })

const canvasContext = inject('canvasContext')

const emit = defineEmits(['description-change'])
const node = computed(() => canvasContext?.selectedNode)

const { t, __t } = useI18n()

// Local formData mirrors Vue 2's data() { formData: this.value || [] }
const formData = ref(model.value || [])

// Vue 2: computed availableActionOptions using this.value (the prop)
const availableActionOptions = computed(() => {
  return (props.actionOptions || []).map((option) => {
    const isSelected = (model.value || []).some((v) => v.action === option.value)
    return {
      ...option,
      disabled: option.disabled || isSelected,
    }
  })
})

const isUpdateNode = computed(() => {
  return ['update_incident', 'update_entry', 'update_service_request'].includes(
    node?.value?.attributes?.nodeActionPropKey
  )
})

// Sync parent → local (Vue 2: watch value)
watch(
  model,
  (newVal) => {
    formData.value = newVal || []
  },
  { immediate: true }
)

// Watch actionOptions for mandatory fields
watch(
  () => props.actionOptions,
  () => {
    appendMandatoryFields()
  },
  { immediate: true, deep: true }
)

// Update nodes never auto-seed mandatory fields (see appendMandatoryFields), so they'd open
// with an empty list. Seed ONE blank attribute row (once) so there's a field ready to fill —
// create nodes already get their default/mandatory field(s), so this is update-only. Guarded
// so removing all fields on an update node doesn't re-add the blank.
let defaultFieldSeeded = false
watch(
  isUpdateNode,
  (isUpdate) => {
    if (defaultFieldSeeded || !isUpdate) return
    if ((formData.value || []).length === 0) {
      formData.value = [{ guid: generateId() }]
      syncToParent()
    }
    defaultFieldSeeded = true
  },
  { immediate: true }
)

// Sync local formData → parent model (replaces the commented-out deep watcher
// which caused circular updates). Each mutation explicitly syncs to parent.
function syncToParent() {
  model.value = formData.value
  emitDescriptionChange()
}

function appendMandatoryFields() {
  if (!props.actionOptions || !props.actionOptions.length) return

  let changed = false
  const newFormData = [...formData.value]

  props.actionOptions.forEach((option) => {
    // A disabled option can't be picked, so seeding it would add a row nobody can set.
    if (option.mandatory && !option.disabled && !isUpdateNode.value) {
      const exists = newFormData.some((item) => item.action === option.value)

      if (!exists) {
        // Seed mandatory fields with the SAME payload a manual attribute selection
        // produces (mirrors update-action-input.vue's handleActionChange). The option
        // carries all the metadata, so build it here — reliable, no mount-timing race.

        const seed = {
          guid: generateId(),
          action: option.value,
          isClearValue: false,
          valueOriginType: 'direct',
          isCustomField: option.isCustomField,
          actionType: option.type,
          valueType: option.valueType,
          setFieldActionType: ((option.fieldActionTypeOptions || [])[0] || {}).key,
          appendCcEmailSet: false,
          // undefined, NOT '' — a manual pick clears to undefined (clearValue) and each
          // input then initializes its own shape. '' sent a scalar for array-valued
          // fields (tags/emails/multi-select) until the user touched the field.
          value: undefined,
        }
        if (option.inputType === 'notifyBeforeHours' || option.inputType === 'estimatedTime') {
          seed.value = { value: 0, timeUnit: 'hours' }
        } else if (option.inputType === 'boolean') {
          seed.value = false
        }
        newFormData.push(seed)
        changed = true
      }
    }
  })

  if (changed) {
    formData.value = newFormData
    syncToParent()
  }
}

// Mandatory attributes can't be removed — but only on create nodes. Update nodes
// never auto-seed mandatory fields (see appendMandatoryFields), so nothing should
// be locked there; every selected field stays removable.
function isMandatory(action) {
  if (isUpdateNode.value) return false
  const option = (props.actionOptions || []).find((o) => o.value === action.action)
  return !!option?.mandatory && !option.disabled
}

function handleRemoveAction(guid) {
  formData.value = formData.value.filter((t) => t.guid !== guid)
  syncToParent()
}

function handleChange(guid, change) {
  const index = FindIndex(formData.value, { guid })
  if (index !== -1) {
    formData.value = [
      ...formData.value.slice(0, index),
      { ...formData.value[index], ...change },
      ...formData.value.slice(index + 1),
    ]
    syncToParent()
  }
}

function addNewAction() {
  formData.value = [...formData.value, { guid: generateId() }]
  syncToParent()
}

function emitDescriptionChange() {
  const descriptions = formData.value.map((action) => action.description).filter(Boolean)

  emit('description-change', descriptions)
}
</script>

<style lang="less" scoped>
// Delete stays hidden until the attribute group is hovered/focused (Figma), and
// opacity (not display) keeps the header row height stable.
.action-item {
  .wf-item-delete {
    opacity: 0;
    pointer-events: none;
    transition: opacity 0.15s ease;
  }

  &:hover .wf-item-delete,
  &:focus-within .wf-item-delete {
    opacity: 1;
    pointer-events: auto;
  }
}

// Compact per-attribute index pill — replaces the old "Attribute N" header line so
// each attribute takes less vertical space. Small rounded badge sitting inline at
// the left of the field card.
.wf-attr-index {
  flex-shrink: 0;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 1.25rem;
  height: 1.25rem;
  font-size: var(--wf-text-10);
  font-weight: 500;
  color: var(--neutral-regular);
  background: var(--neutral-lightest);
  border: 1px solid var(--border-color);
  border-radius: 6px;
}
</style>
