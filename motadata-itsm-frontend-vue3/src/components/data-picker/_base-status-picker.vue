<template>
  <FlotoDropdownPicker
    v-bind="$attrs"
    :options="options"
    :searchable="searchable"
    :model-value="modelValue"
    :multiple="multiple"
    :mandatory="mandatory"
    @update:modelValue="handleUpdate"
  >
    <template v-for="(_, name) in $slots" :key="name" v-slot:[name]="slotProps">
      <slot :name="name" v-bind="slotProps" />
    </template>
  </FlotoDropdownPicker>
</template>

<script setup>
import { computed, watch, onMounted } from 'vue'
import isEqual from 'lodash/isEqual'
import { useStatusComputed, useStatusMethods } from '@/state/status/helpers'
import constants from '@/constants'

defineOptions({ name: 'FlotoStatusPicker' })

const props = defineProps({
  moduleName: { type: String, required: true },
  mandatory: { type: Boolean, default: false },
  excludedStatus: { type: Array, default: () => [] },
  allowedStatus: { type: Array, default: () => [] },
  stage: { type: String, default: undefined },
  onlyCustomStatusVisible: { type: Boolean, default: false },
  allowedAutomationStatuses: { type: Array, default: () => [] },
  searchable: { type: Boolean, default: true },
  multiple: { type: Boolean, default: false },
  modelValue: { type: [String, Number, Object], default: undefined },
})

const emit = defineEmits(['update:modelValue', 'set-default-value'])

const statusComputed = useStatusComputed()
const { fetch: fetchStatus } = useStatusMethods()

const transformedModuleName = computed(() => {
  return props.moduleName === constants?.SERVICE_CATALOG ? constants?.REQUEST : props.moduleName
})

const currentOptions = computed(() => {
  const statusGetter = statusComputed[`${transformedModuleName.value}Status`]
  if (!statusGetter || !statusGetter.value) return []

  let currentList = [...statusGetter.value]

  if (props.moduleName === constants?.TASK) {
    const taskAutomationStatuses = ['cancelled', 'not started']
    const difference = taskAutomationStatuses.filter(
      (x) => !props.allowedAutomationStatuses.includes(x)
    )
    currentList = currentList.map((s) => ({
      ...s,
      disabled:
        props.allowedAutomationStatuses && props.allowedAutomationStatuses.length
          ? difference.indexOf((s.systemName || '').toLowerCase()) >= 0
          : taskAutomationStatuses.indexOf((s.systemName || '').toLowerCase()) >= 0,
    }))
  }

  if (props.excludedStatus.length) {
    currentList = currentList.filter(
      (o) => props.excludedStatus.indexOf((o.systemName || '').toLowerCase()) === -1
    )
  }

  if (props.allowedStatus.length) {
    currentList = currentList.map((o) => {
      if (props.allowedStatus.indexOf((o.systemName || '').toLowerCase()) === -1) {
        return { ...o, disabled: true }
      }
      return o
    })
  }

  if (props.onlyCustomStatusVisible) {
    currentList = currentList.filter((o) => !o.systemName)
  }

  if (props.stage) {
    currentList = currentList
      .filter((o) => o.stage === props.stage)
      .map((s) => ({ ...s, text: s.name }))
  }

  return currentList
})

const options = computed(() => currentOptions.value)

const setDefaultValue = () => {
  if (!props.multiple && !props.modelValue && props.mandatory) {
    let def = options.value.find((v) => v.default)
    if (!def) {
      def = options.value[0]
    }
    if (def) {
      emit('update:modelValue', def.key)
      emit('set-default-value', def.key)
    }
  }
}

const handleUpdate = (val) => {
  emit('update:modelValue', val)
}

watch(
  () => options.value,
  (n, p) => {
    if (!isEqual(n, p)) setDefaultValue()
  },
  { deep: true }
)

watch(
  () => props.modelValue,
  (v) => {
    if ((v === undefined || v === null || v === '') && options.value.length) {
      setDefaultValue()
    }
  }
)

onMounted(() => {
  // Self-heal: statuses are warmed per-module by each page's init composable, so
  // a persisted status id displayed cross-module (e.g. a Change/Request status on
  // an Asset page, or a notification) renders "---" on a cold load. When we have a
  // value to resolve but this module's bucket is empty, fetch it on demand.
  // fetch() dedups and license-gates, so warmed/unlicensed pages incur no request.
  const mv = props.modelValue
  const hasValue = Array.isArray(mv) ? mv.length > 0 : mv !== undefined && mv !== null && mv !== ''
  if (hasValue && !options.value.length && transformedModuleName.value) {
    fetchStatus(transformedModuleName.value)
  }
  setDefaultValue()
})
</script>
