<template>
  <div>
    <FlotoFormItem
      :label="__t('merge_type')"
      rules="required"
      :vid="`${guid}-merge-type`"
      :model-value="mergeType"
    >
      <FlotoDropdownPicker
        v-model="mergeType"
        as-input
        searchable
        :placeholder="t('select_merge_type')"
        :options="mergeTypeOptions"
      >
        <template #menu-item="{ item, selectItem }">
          <!-- Hover the option to see the same rich info card the node picker shows
               (name + description + how-to-use + output), all from the locale. -->
          <MPopover
            trigger="hover"
            placement="left"
            overlay-class-name="wf-info-overlay"
            :get-popup-container="bodyContainer"
          >
            <template #trigger>
              <span class="mx-1 block flex-1 text-ellipsis" @click.stop="selectItem(item)">
                {{ item.label || item.name }}
              </span>
            </template>
            <template #content>
              <WfNodeInfoPopover
                :title="item.name || item.label"
                :description="item.description"
                :how-to-use="item.howToUse"
                :output="item.output"
                tail="none"
              />
            </template>
          </MPopover>
        </template>
      </FlotoDropdownPicker>
    </FlotoFormItem>
    <FlotoFormItem
      v-if="mergeType === 'WAIT_FOR_ANY'"
      :label="__t('select_branches_to_merge')"
      :vid="`${guid}-selected-branch`"
      :model-value="selectedBranchDisplay"
    >
      <FlotoDropdownPicker
        v-model="selectedBranchDisplay"
        as-input
        multiple
        :placeholder="t('select_branch')"
        :options="incomingBranchOptions"
      />
    </FlotoFormItem>
    <FlotoFormItem :label="__t('max_wait_based_on')" :model-value="maxWaitBasedOn">
      <FlotoDropdownPicker
        v-model="maxWaitBasedOn"
        as-input
        class="w-full"
        :options="executeOnOptions"
        :placeholder="tc('select')"
      />
    </FlotoFormItem>
    <FlotoFormItem
      v-if="maxWaitBasedOn === 'business_hours'"
      :label="__t('business_hours')"
      :model-value="businessHours"
    >
      <SelectorCombo
        v-model="businessHours"
        :hidden-types="['expression']"
        :value-origin-type="businessHourValueOriginType"
        class="w-full"
        @update:value-origin-type="businessHourValueOriginType = $event"
      >
        <template v-slot:reference>
          <ReferenceFieldSelector
            v-model="businessHours"
            :placeholder="tc('select')"
            :input-type="'reference'"
            :drawer-title="t('select_attribute')"
          />
        </template>
        <template v-slot:direct>
          <div class="grow">
            <FlotoBusinessHourPicker v-model="businessHours" />
          </div>
        </template>
      </SelectorCombo>
    </FlotoFormItem>
    <FlotoFormItem
      id="value-input"
      :rules="durationValueOriginType === 'direct' ? 'required|min_value:1' : ''"
      :label="__t('max_wait_duration')"
      :model-value="maxWaitTime"
    >
      <SelectorCombo
        v-model="maxWaitTime"
        :value-origin-type="durationValueOriginType"
        class="w-full"
        @update:value-origin-type="durationValueOriginType = $event"
      >
        <template v-slot:direct>
          <div class="grow">
            <FlotoEstimatedTimePicker
              v-model="maxWaitTime"
              :time-unit="durationUnit"
              as-input
              :allowed-units="['hours', 'days', 'minutes']"
              @update:time-unit="durationUnit = $event"
            />
          </div>
        </template>
        <template v-slot:reference>
          <ReferenceFieldSelector
            v-model="maxWaitTime"
            :placeholder="tc('select')"
            :input-type="'reference'"
            :drawer-title="t('select_attribute')"
          />
        </template>
        <template v-slot:expression>
          <ExpressionBuilder v-model="maxWaitTime" :placeholder="tc('value')" />
        </template>
      </SelectorCombo>
    </FlotoFormItem>
  </div>
</template>

<script setup>
import { computed, watch, inject, defineAsyncComponent } from 'vue'
import { useModelFields } from '../../composables/useModelField'
import { generateId } from '@utils/id'
import { useI18n } from '@/composables/useI18n'
import ReferenceFieldSelector from '../reference-field-selector.vue'
import SelectorCombo from '../selector-combo.vue'
import WfNodeInfoPopover from '../../new-ui/WfNodeInfoPopover.vue'

const ExpressionBuilder = defineAsyncComponent(
  () => import('../expression-builder/expressionBuilder.vue')
)

defineOptions({ name: 'MergeInput' })

const { t, tc, __t } = useI18n()

const canvasContext = inject('canvasContext')
const workflowContext = inject('workflowContext')

const props = defineProps({
  modelValue: {
    type: Object,
    default: () => ({}),
  },
})

const emit = defineEmits(['update:modelValue'])

const guid = generateId()

const node = computed(() => canvasContext?.selectedNode)

const executeOnOptions = computed(() => [
  { label: __t('calendar_hours'), value: 'calendar_hours' },
  { label: __t('business_hours'), value: 'business_hours' },
])

// Popup container for the hover info card, so it portals to <body> and isn't clipped
// by the dropdown menu overlay (mirrors the node picker).
const bodyContainer = () => document.body

const mergeTypeOptions = computed(() => [
  {
    value: 'WAIT_FOR_ALL',
    label: __t('wait_for_all'),
    name: __t('wait_for_all'),
    description: __t('wait_for_all_description'),
    howToUse: __t('wait_for_all_how_to_use'),
    output: __t('wait_for_all_output'),
  },
  {
    value: 'WAIT_FOR_ANY',
    label: __t('wait_for_any'),
    name: __t('wait_for_any'),
    description: __t('wait_for_any_description'),
    howToUse: __t('wait_for_any_how_to_use'),
    output: __t('wait_for_any_output'),
  },
])

const incomingBranchOptions = computed(() => {
  const nodeId = node.value?.id
  const allConnection = canvasContext?.getAllConnections?.()
  const connections = (allConnection || []).filter((c) => c.to === nodeId)
  return connections.map((conn) => {
    const nodes = canvasContext?.getAllNodes?.()
    const sourceNode = (nodes || []).find((n) => n.id === conn.from)
    return {
      value: conn.from,
      label: sourceNode?.title || sourceNode?.id || conn.from,
    }
  })
})

const maxWaitTime = computed({
  get() {
    return (props.modelValue || {}).maxWaitTime || 0
  },
  set(maxWaitTime) {
    emit('update:modelValue', { ...(props.modelValue || {}), maxWaitTime })
  },
})

const { durationValueOriginType, businessHourValueOriginType, maxWaitBasedOn, mergeType } =
  useModelFields(props, emit, [
    ['durationValueOriginType', { fallback: 'direct' }],
    ['businessHourValueOriginType', { fallback: 'direct' }],
    ['maxWaitBasedOn', { fallback: 'calendar_hours' }],
    ['mergeType', { fallback: '' }],
  ])

const durationUnit = computed({
  get() {
    return (props.modelValue || {}).maxWaitTimeUnit || 'hours'
  },
  set(maxWaitTimeUnit) {
    emit('update:modelValue', { ...(props.modelValue || {}), maxWaitTimeUnit })
  },
})

const businessHours = computed({
  get() {
    return (props.modelValue || {}).businessHours || null
  },
  set(businessHours) {
    emit('update:modelValue', { ...(props.modelValue || {}), businessHours })
  },
})

const selectedBranch = computed({
  get() {
    const val = (props.modelValue || {}).selectedBranch
    if (Array.isArray(val)) return val
    if (val) return [val]
    return []
  },
  set(selectedBranch) {
    emit('update:modelValue', { ...(props.modelValue || {}), selectedBranch })
  },
})

const selectedBranchDisplay = computed({
  get() {
    if (mergeType.value === 'WAIT_FOR_ALL') {
      return incomingBranchOptions.value.map((opt) => opt.value)
    }
    const val = (props.modelValue || {}).selectedBranch
    if (Array.isArray(val)) return val
    if (val) return [val]
    return []
  },
  set(selectedBranch) {
    if (mergeType.value !== 'WAIT_FOR_ALL') {
      emit('update:modelValue', { ...(props.modelValue || {}), selectedBranch })
    }
  },
})

watch(
  mergeType,
  (newVal) => {
    if (newVal === 'WAIT_FOR_ALL') {
      const allIncomingNodes = incomingBranchOptions.value.map((opt) => opt.value)
      emit('update:modelValue', {
        ...(props.modelValue || {}),
        mergeType: newVal,
        selectedBranch: allIncomingNodes,
      })
    }
  },
  { immediate: true }
)
</script>
