<template>
  <div ref="listRef" class="flex flex-col gap-1">
    <TransitionGroup name="placeholder">
      <div v-for="(q, index) in groups" :key="q.guid" :data-wf-item="q.guid" class="mb-2">
        <!-- Group label pill + duplicate / delete actions -->
        <div class="wf-item-head !mt-1">
          <span class="wf-item-pill !bg-(--dashboard-background)">{{
            __t('condition_group_number', { number: index + 1 })
          }}</span>
          <div v-if="!disabled" class="flex items-center gap-1">
            <MTooltip>
              <template v-slot:trigger>
                <MButton
                  variant="transparent"
                  class="!px-1 !py-0 !flex !items-center"
                  @click="handleDuplicateGroup(index)"
                >
                  <MIcon name="copy" class="page-secondary-text-color" size="md" />
                </MButton>
              </template>
              {{ t('duplicate') }}
            </MTooltip>
            <MTooltip>
              <template v-slot:trigger>
                <MButton
                  variant="transparent"
                  class="wf-item-delete"
                  :aria-label="t('remove')"
                  @click="handleRemoveGroup(index)"
                >
                  <MIcon name="trash-alt" size="md" class="text-secondary-red" aria-hidden="true" />
                </MButton>
              </template>
              {{ t('delete') }}
            </MTooltip>
          </div>
        </div>
        <div
          class="wf-condition-card flex flex-col p-2 rounded-lg relative"
          :class="{
            '!bg-(--page-background-color)': isBranch,
            '!bg-(--neutral-lightest-fade)': !isBranch,
          }"
        >
          <div v-for="(operand, operandIndex) in q.operands || []" :key="operand.guid">
            <!-- Collapsible condition row (when the group has 2+ conditions). -->
            <div
              class="flex items-center justify-between w-full mb-1 cursor-pointer group"
              @click="onCondHeaderClick($event, operand)"
            >
              <!-- The chevron is an icon, not a button, so the toggle carries its own
                   role/tabindex — otherwise a collapsed condition is unreachable by keyboard. -->
              <div
                class="flex items-center gap-1 py-1"
                role="button"
                tabindex="0"
                :aria-expanded="!condCollapsed(q, operand)"
                @keydown.enter.space.prevent="toggleOperand(operand)"
              >
                <MIcon
                  :name="condCollapsed(q, operand) ? 'chevron-right' : 'chevron-down'"
                  size="xs"
                  class="page-secondary-text-color"
                />
                <span class="text-sm font-medium wf-text-primary">
                  {{ __t('condition_number', { number: operandIndex + 1 }) }}
                </span>
                <!-- <span
                v-if="condCollapsed(q, operand) && operand.description"
                class="ml-1 text-(length:--wf-text-11) page-secondary-text-color truncate"
                style="max-width: 12rem"
              >
                {{ operand.description }}
              </span> -->
              </div>
              <MRow
                v-if="!disabled"
                :gutter="16"
                class="wf-cond-actions justify-end relative opacity-0 group-hover:!opacity-100 transition-all duration-200 ease-in"
              >
                <MCol class="flex-no-grow" auto-size>
                  <slot name="actions" />
                  <MTooltip placement="bottomRight">
                    <template v-slot:trigger>
                      <MButton
                        variant="transparent"
                        class="wf-item-delete ml-2"
                        :aria-label="t('remove')"
                        @click="handleRemoveQualification(index, operand.guid)"
                      >
                        <MIcon
                          name="trash-alt"
                          size="md"
                          class="text-secondary-red"
                          aria-hidden="true"
                        />
                      </MButton>
                    </template>
                    {{ t('remove_condition') }}
                  </MTooltip>
                </MCol>
              </MRow>
            </div>
            <ConditionInput
              v-if="condMounted(q, operand)"
              v-show="!condCollapsed(q, operand)"
              class="px-2 rounded"
              :disabled="disabled"
              :model-value="operand"
              :qualification-options="qualificationOptions"
              v-bind="$attrs"
              :use-description="useDescription"
              :show-labels="showLabels"
              :condition-size="conditionSize"
              :operator-size="operatorSize"
              :value-size="valueSize"
              @update:model-value="handleChange(index, operand.guid, $event)"
              @remove="handleRemoveQualification(index, operand.guid)"
            >
              <template v-for="(_, name) in $slots" :key="name" v-slot:[name]="slotData">
                <slot :name="name" v-bind="slotData" />
              </template>
            </ConditionInput>
            <!-- And/Or between two conditions (Figma): a short vertical line with the
                 And/Or toggle in the middle. Shown even when conditions are collapsed. -->
            <div
              v-if="operandIndex !== (q.operands || []).length - 1"
              class="flex flex-col items-start -mt-3"
            >
              <span class="wf-cond-line mt-2 block w-px h-[15px] ml-[22px] bg-(--neutral-light)" />
              <MButton
                :disabled="disabled || operandIndex !== 0"
                variant="transparent"
                class="wf-inline-operator"
                :class="{ '!bg-(--neutral-lightest) !pr-3': operandIndex !== 0 }"
                @click="
                  handleWithinGroupOperator(index, (q.operator || 'and') === 'or' ? 'and' : 'or')
                "
              >
                {{ (q.operator || 'and') === 'or' ? t('or') : t('and') }}
                <MIcon v-if="operandIndex === 0" name="refresh" size="md" aria-hidden="true" />
              </MButton>
              <span class="wf-cond-line mt-2 block w-px h-[15px] ml-[22px] bg-(--neutral-light)" />
            </div>
            <div
              v-if="!disabled && operandIndex === (q.operands || []).length - 1"
              class="flex items-center my-0"
            >
              <MTooltip placement="bottomRight">
                <template v-slot:trigger>
                  <MButton
                    id="wf-add-btn"
                    :disabled="disabled"
                    variant="default"
                    class="floto-btn"
                    @click="handleAddConditionToGroup(index)"
                  >
                    <MIcon name="plus" size="sm" aria-hidden="true" />
                    {{ t('add_condition') }}
                  </MButton>
                </template>
                {{ t('add_condition_to_group') }}
              </MTooltip>
            </div>
          </div>
        </div>

        <!-- And/Or between condition GROUPS — a single operator that applies to ALL
             groups (one toggle changes them all), mirroring the within-group And/Or
             and the pre-migration UI. Replaces the old "Match All/Any" banner. -->
        <div v-if="!disabled && index !== groups.length - 1" class="flex flex-col items-start mt-2">
          <span class="wf-cond-line mt-2 block w-px h-[15px] ml-[22px] bg-(--neutral-light)" />
          <MButton
            :disabled="index !== 0"
            variant="transparent"
            class="wf-inline-operator"
            :class="{ '!bg-(--neutral-lightest) !pr-3': index !== 0 }"
            @click="handleGroupOperatorChange((groupOperators[0] || 'and') === 'or' ? 'and' : 'or')"
          >
            {{ (groupOperators[0] || 'and') === 'or' ? t('or') : t('and') }}
            <MIcon v-if="index === 0" name="refresh" size="md" aria-hidden="true" />
          </MButton>
          <span class="wf-cond-line block w-px mt-2 h-[15px] ml-[22px] bg-(--neutral-light)" />
        </div>
      </div>
    </TransitionGroup>
    <div class="flex flex-wrap items-center">
      <template v-if="!maxAllowedGroups || groups.length < maxAllowedGroups">
        <MButton
          v-if="!disabled"
          id="wf-add-btn"
          variant="default"
          class="floto-btn"
          :class="[!isBranch ? 'main-add-btn' : '']"
          @click="handleAddConditionGroup"
        >
          <MIcon name="plus" size="sm" aria-hidden="true" />
          {{ t('add_condition_group') }}
        </MButton>
      </template>
      <MButton
        v-if="!disabled && groups.length"
        id="remove-all-condition-btn"
        variant="error"
        class="!flex items-center ml-auto !p-2"
        outline
        @click="removeAllGroup"
      >
        <MIcon class="mx-1" name="times-circle" />
        {{ t('remove_all_condition') }}
      </MButton>
    </div>
  </div>
</template>

<script setup>
import { ref, reactive, watch, inject } from 'vue'
import FindIndex from 'lodash/findIndex'
import CloneDeep from 'lodash/cloneDeep'
import { generateId } from '@utils/id'
import { useI18n } from '@/composables/useI18n'
import { convertValueForDescription } from '@utils/value'
import { isMissingCustomField } from '@utils/archived-selection'
import { betweenOperators, unaryOperators } from '@data/operator'
import {
  formatReferenceForDescription as formatRefHelper,
  convertExpressionToDisplay as convExprHelper,
} from '../helpers/description-format'
import { clampWorkflowScroll, scrollToWorkflowItem } from '../helpers/scroll-to-item'
import ConditionInput from './condition-input.vue'

defineOptions({ name: 'IfElseList', inheritAttrs: false })

const { t, tc, __t } = useI18n()
const canvasContext = inject('canvasContext')

const props = defineProps({
  modelValue: { type: [Array, Object], required: true },
  operators: {
    type: Array,
    default: () => [],
  },
  qualificationOptions: { type: Array, required: true },
  useDescription: { type: Boolean, default: false },
  showLabels: { type: Boolean, default: false },
  conditionSize: { type: Number, default: 3 },
  operatorSize: { type: Number, default: 3 },
  valueSize: { type: Number, default: 6 },
  disabled: { type: Boolean, default: false },
  maxAllowedGroups: { type: Number, default: 0 },
  // When true, don't auto-seed an empty condition with a default group. Used by
  // get-record/get-records, where the record filter is optional and must start
  // empty; if/else, branch, wait-until, etc. still seed one ready-to-fill group.
  noDefaultGroup: { type: Boolean, default: false },
  isBranch: { type: Boolean, default: false },
})

const emit = defineEmits(['update:modelValue', 'description-change'])

function makeDefaultGroup() {
  return { guid: generateId(), operands: [{ guid: generateId() }], operator: 'and' }
}

function getInitialGroups() {
  const initial =
    CloneDeep(Array.isArray(props.modelValue) ? props.modelValue : props.modelValue.groups) || []
  // Start with ONE ready-to-fill condition box (Sr 15.2) so the user can pick a
  // condition immediately, instead of an empty state. Only seed when there are no
  // saved groups and the list is editable.
  if (!initial.length && !props.disabled && !props.noDefaultGroup) {
    return [makeDefaultGroup()]
  }
  // Saved groups/operands may lack guids; ensure every one has a stable guid so the
  // keyed TransitionGroup never collides on undefined keys (the source of the
  // insertBefore crash when editing conditions).
  return initial.map((g) => ({
    ...g,
    guid: g.guid || generateId(),
    operands: (g.operands || []).map((o) => ({ ...o, guid: o.guid || generateId() })),
  }))
}

function getInitialGroupOperators() {
  return (
    CloneDeep(Array.isArray(props.modelValue) ? props.operators : props.modelValue.operators) || []
  )
}

const groups = ref(getInitialGroups())
const groupOperators = ref(getInitialGroupOperators())
const listRef = ref(null)

// A condition is collapsed iff its guid is in here. `everOpened` keeps a body mounted once
// built (v-show, not v-if) so re-expanding doesn't re-pay the costly ConditionInput mount.
const collapsedOperands = reactive(new Set())
const everOpenedOperands = reactive(new Set())

const LARGE_GROUP_SIZE = 5

// Collapsing unmounts ConditionInput, which unregisters its `required` rules on
// qualification / operator / value — so an incomplete condition must stay open, or Save
// would accept it while it is hidden. Mirrors isComplete() in branch-list.vue.
// Unary operators (is_empty / is_not_empty) render no value field at all, so requiring a
// value for them would keep perfectly valid rows expanded — hence the same
// `unaryOperators` list ConditionInput uses to decide whether to show that field.
const hasValue = (v) =>
  Array.isArray(v) ? v.length > 0 : v !== undefined && v !== null && v !== ''

const operandComplete = (op) =>
  !!op?.qualification &&
  !!op?.operator &&
  (unaryOperators.indexOf(op.operator) >= 0 || hasValue(op.value))

// Seeded once, on the first render that actually has conditions — i.e. when the node opens.
// Never again, so adding or duplicating leaves every existing row as the user left it.
let seeded = false
function seedCollapsedOperands(list) {
  // Gate on the INCOMING prop, not on `list`: getInitialGroups() substitutes a one-condition
  // placeholder when nothing is saved yet, and treating that as real data would burn the
  // one-shot before the saved conditions arrive.
  const incoming = Array.isArray(props.modelValue) ? props.modelValue : props.modelValue?.groups
  if (seeded || !(incoming || []).length) return
  seeded = true
  list.forEach((g) => {
    if ((g.operands || []).length > LARGE_GROUP_SIZE)
      g.operands.slice(1).forEach((op) => {
        if (operandComplete(op)) collapsedOperands.add(op.guid)
      })
  })
}
seedCollapsedOperands(groups.value)

const condCollapsed = (q, operand) =>
  (q.operands || []).length >= 2 && collapsedOperands.has(operand.guid)

const condMounted = (q, operand) =>
  !condCollapsed(q, operand) || everOpenedOperands.has(operand.guid)

const isArchived = (operand) => isMissingCustomField(operand, props.qualificationOptions)

// An archived row is expanded for good: it must show its save-blocking error, and picking a
// replacement must not re-collapse (and unmount) it while operator and value are still empty.
watch(
  () => groups.value.flatMap((g) => (g.operands || []).filter(isArchived).map((o) => o.guid)),
  (guids) => guids.forEach((guid) => collapsedOperands.delete(guid)),
  { immediate: true }
)

function toggleOperand(operand) {
  if (isArchived(operand)) return
  if (collapsedOperands.delete(operand.guid)) everOpenedOperands.add(operand.guid)
  else collapsedOperands.add(operand.guid)
}

// The whole condition row toggles; clicks aimed at its own action buttons are left alone.
function onCondHeaderClick(event, operand) {
  if (event.target.closest('.wf-cond-actions')) return
  toggleOperand(operand)
}

watch(
  () => props.modelValue,
  () => {
    groups.value =
      CloneDeep(Array.isArray(props.modelValue) ? props.modelValue : props.modelValue.groups) || []
    groupOperators.value =
      CloneDeep(Array.isArray(props.modelValue) ? props.operators : props.modelValue.operators) ||
      []
    seedCollapsedOperands(groups.value)
  }
)

watch(
  () => props.operators,
  () => {
    groups.value =
      CloneDeep(Array.isArray(props.modelValue) ? props.modelValue : props.modelValue.groups) || []
    groupOperators.value =
      CloneDeep(Array.isArray(props.modelValue) ? props.operators : props.modelValue.operators) ||
      []
    seedCollapsedOperands(groups.value)
  }
)

watch(
  groups,
  () => {
    emitDescriptionChange()
  },
  { deep: true }
)

function collectQualifications() {
  return {
    groups: groups.value,
    operators: groupOperators.value,
    qualType: 'batchQual',
  }
}

function handleGroupOperatorChange(value) {
  groupOperators.value = groupOperators.value.map(() => value)
  emit('update:modelValue', collectQualifications())
}

// Within-group AND/OR (the "Match all / any" header) for one group's conditions.
function handleWithinGroupOperator(index, value) {
  groups.value = groups.value.map((g, i) => (i === index ? { ...g, operator: value } : g))
  emit('update:modelValue', collectQualifications())
}

function handleRemoveQualification(groupIndex, guid) {
  const updatedGroup = {
    ...groups.value[groupIndex],
    operands: groups.value[groupIndex].operands.filter((o) => o.guid !== guid),
  }
  if (updatedGroup.operands.length) {
    groups.value = [
      ...groups.value.slice(0, groupIndex),
      updatedGroup,
      ...groups.value.slice(groupIndex + 1),
    ]
  } else {
    groups.value = [...groups.value.slice(0, groupIndex), ...groups.value.slice(groupIndex + 1)]

    const currentOperator = groupOperators.value.length > 0 ? groupOperators.value[0] : 'and'
    groupOperators.value = Array(Math.max(0, groups.value.length - 1)).fill(currentOperator)
  }
  emit('update:modelValue', collectQualifications())
  clampWorkflowScroll(listRef.value)
}

function handleAddConditionToGroup(groupIndex) {
  groups.value = [
    ...groups.value.slice(0, groupIndex),
    {
      ...groups.value[groupIndex],
      operands: [...groups.value[groupIndex].operands, { guid: generateId() }],
      operator: (groups.value[groupIndex] || {}).operator || 'and',
    },
    ...groups.value.slice(groupIndex + 1),
  ]

  emit('update:modelValue', collectQualifications())
}

function handleChange(groupIndex, guid, change) {
  if (!change) {
    return
  }
  const currentUpdatedGroup = groups.value[groupIndex]
  const updatingIndex = FindIndex(currentUpdatedGroup.operands, { guid })
  const updatedGroup = {
    ...currentUpdatedGroup,
    operands: [
      ...currentUpdatedGroup.operands.slice(0, updatingIndex),
      // Keep the operand's stable guid — the emitted change may drop it, which would
      // make the keyed list collide (undefined key) and crash on the next edit.
      { ...change, guid },
      ...currentUpdatedGroup.operands.slice(updatingIndex + 1),
    ],
  }
  groups.value = [
    ...groups.value.slice(0, groupIndex),
    updatedGroup,
    ...groups.value.slice(groupIndex + 1),
  ]
  emit('update:modelValue', collectQualifications())
}

function handleAddConditionGroup() {
  groups.value = [
    ...groups.value,
    {
      guid: generateId(),
      operands: [{ guid: generateId() }],
      operator: 'and',
    },
  ]

  const currentOperator =
    groupOperators.value && groupOperators.value.length > 0 ? groupOperators.value[0] : 'and'

  groupOperators.value = Array(groups.value.length - 1).fill(currentOperator)

  emit('update:modelValue', collectQualifications())
}

function handleRemoveGroup(groupIndex) {
  groups.value = [...groups.value.slice(0, groupIndex), ...groups.value.slice(groupIndex + 1)]
  const currentOperator = groupOperators.value.length > 0 ? groupOperators.value[0] : 'and'
  groupOperators.value = Array(Math.max(0, groups.value.length - 1)).fill(currentOperator)
  emit('update:modelValue', collectQualifications())
  clampWorkflowScroll(listRef.value)
}

function handleDuplicateGroup(groupIndex) {
  const source = groups.value[groupIndex]
  const cloned = {
    ...CloneDeep(source),
    guid: generateId(),
    operands: (source.operands || []).map((o) => ({ ...CloneDeep(o), guid: generateId() })),
  }
  groups.value = [
    ...groups.value.slice(0, groupIndex + 1),
    cloned,
    ...groups.value.slice(groupIndex + 1),
  ]
  const currentOperator = groupOperators.value.length > 0 ? groupOperators.value[0] : 'and'
  groupOperators.value = Array(Math.max(0, groups.value.length - 1)).fill(currentOperator)
  emit('update:modelValue', collectQualifications())
  scrollToWorkflowItem(listRef.value, cloned.guid)
}

function removeAllGroup() {
  groupOperators.value = []
  groups.value = []
  emit('update:modelValue', collectQualifications())
  clampWorkflowScroll(listRef.value)
}

function emitDescriptionChange() {
  if (props.useDescription) {
    const groupDescriptions = []

    groups.value.forEach((group) => {
      const operandDescriptions = group.operands
        .map((operand) => {
          if (operand.description && operand.description.trim().length) {
            return operand.description
          }
          try {
            const qual =
              (props.qualificationOptions || []).find((q) => q.value === operand.qualification) ||
              {}
            const label = qual.label || operand.leftOperandLabel || operand.label || ''
            const opKey = operand.operator || ''
            const opText = opKey ? t(opKey) : ''
            if (!label || !opText) return ''

            const iType = qual.inputType || operand.inputType

            const formatRef = (ref) => {
              try {
                const allNodes = canvasContext?.allNodes || []
                return formatRefHelper(ref, {
                  allNodes,
                  label: tc('reference'),
                })
              } catch (e) {
                return tc('reference')
              }
            }
            const formatExpr = (exprObj) => {
              const expr = exprObj?.expression || ''
              if (!expr) return tc('expression')
              const allNodes = canvasContext?.allNodes || []
              const display = convExprHelper(expr, { allNodes })
              return `Expression (${display})`
            }

            const formatVal = (val) => {
              if (val && typeof val === 'object' && val.expression) return formatExpr(val)
              if (typeof val === 'string' && val.includes('$.')) return formatRef(val)
              return convertValueForDescription(iType, val)
            }

            if (betweenOperators.indexOf(opKey) >= 0) {
              const left = formatVal(operand.value)
              const right = formatVal(operand.toValue)
              return `${label} ${opText} ${left || ''} ${right ? '-' : ''} ${right || ''}`
            }
            if (unaryOperators.indexOf(opKey) >= 0) {
              return `${label} ${opText}`
            }
            const val = formatVal(operand.value)
            return `${label} ${opText} ${val || ''}`
          } catch (e) {
            return ''
          }
        })
        .filter(Boolean)

      if (operandDescriptions.length > 0) {
        const groupOperator = group.operator || 'and'
        const groupDescription = operandDescriptions.join(` ${t(groupOperator)} `)
        groupDescriptions.push(groupDescription)
      }
    })

    let finalDescription = ''
    if (groupDescriptions.length === 1) {
      finalDescription = groupDescriptions[0]
    } else if (groupDescriptions.length > 1) {
      const betweenGroupOperator = (groupOperators.value[0] || 'and').toUpperCase()
      finalDescription = groupDescriptions
        .map((desc, index) => `${index + 1}. ${desc}`)
        .join(`\n${betweenGroupOperator}\n`)
    }

    emit('description-change', finalDescription)
  }
}

// Expose for parent refs
defineExpose({ collectQualifications, emitDescriptionChange })
</script>

<style lang="less" scoped src="./if-else-list.less"></style>
