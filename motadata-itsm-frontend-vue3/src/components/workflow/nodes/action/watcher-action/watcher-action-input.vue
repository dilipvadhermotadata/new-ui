<template>
  <div class="flex flex-col">
    <FlotoFormItem
      id="technician-picker"
      :label="tc('technician', 2)"
      :rules="techniciansValidation"
      :vid="`${guid}-technicians`"
      :model-value="technicians"
    >
      <div class="flex flex-1">
        <SelectorCombo
          v-model="technicians"
          :value-origin-type="techniciansValueOriginType"
          :hidden-types="['expression']"
          class="w-full"
          @update:valueOriginType="setTechniciansValueOriginType"
        >
          <template v-slot:direct>
            <FlotoTechnicianPicker v-model="technicians" as-input multiple />
          </template>
          <template v-slot:reference>
            <ReferenceFieldSelector
              v-model="technicians"
              :placeholder="tc('select')"
              is-array
              skip-array-type-check
              value-type="long"
              input-type="technician"
              :drawer-title="tc('select_technician', 2)"
            />
          </template>
        </SelectorCombo>
      </div>
    </FlotoFormItem>
    <FlotoFormItem
      id="technician-group-picker"
      :label="t('technician_group')"
      :vid="`${guid}-technicianGroups`"
      :rules="technicianGroupsValidation"
      :model-value="technicianGroups"
    >
      <div class="flex flex-1">
        <SelectorCombo
          v-model="technicianGroups"
          :value-origin-type="technicianGroupsValueOriginType"
          :hidden-types="['expression']"
          class="w-full"
          @update:valueOriginType="setTechnicianGroupsValueOriginType"
        >
          <template v-slot:direct>
            <FlotoTechnicianGroupPicker
              v-model="technicianGroups"
              class="group-picker"
              as-input
              multiple
            />
          </template>
          <template v-slot:reference>
            <ReferenceFieldSelector
              v-model="technicianGroups"
              :placeholder="tc('select')"
              is-array
              skip-array-type-check
              value-type="long"
              input-type="technician_group"
              :drawer-title="t('select_technician_group')"
            />
          </template>
        </SelectorCombo>
      </div>
    </FlotoFormItem>
  </div>
</template>

<script setup>
import { computed, inject, onMounted } from 'vue'
import { useModelFields } from '../../../composables/useModelField'
import { useI18n } from '@/composables/useI18n'
import { generateId } from '@utils/id'
import ReferenceFieldSelector from '../../reference-field-selector.vue'
import SelectorCombo from '../../selector-combo.vue'
import { inferReferenceOrigin } from '../../../helpers/value-origin'

defineOptions({ name: 'WatcherActionInput' })

const canvasContext = inject('canvasContext')

// On-demand: load picker data needed by this form
onMounted(() => {
  if (canvasContext?.ensurePickerData) {
    canvasContext.ensurePickerData(['technician', 'technicianGroup'])
  }
})

const props = defineProps({
  modelValue: { type: Object, default: undefined },
  fieldActionTypeMap: {
    type: Object,
    default() {
      return {}
    },
  },
  fieldDetailsMap: {
    type: Object,
    default() {
      return {}
    },
  },
})

const emit = defineEmits(['update:modelValue'])

const { t, tc } = useI18n()

const guid = generateId()

const { technicians, technicianGroups } = useModelFields(props, emit, [
  'technicians',
  'technicianGroups',
])

const techniciansValueOriginType = computed(() => {
  const valueData = props.modelValue || {}
  return inferReferenceOrigin(valueData.technicians, valueData.techniciansValueOriginType)
})

function setTechniciansValueOriginType(type) {
  emit('update:modelValue', {
    ...(props.modelValue || {}),
    techniciansValueOriginType: type,
  })
}

const technicianGroupsValueOriginType = computed(() => {
  const valueData = props.modelValue || {}
  return inferReferenceOrigin(valueData.technicianGroups, valueData.technicianGroupsValueOriginType)
})

function setTechnicianGroupsValueOriginType(type) {
  emit('update:modelValue', {
    ...(props.modelValue || {}),
    technicianGroupsValueOriginType: type,
  })
}

const techniciansValidation = computed(() => {
  const rules = {}
  const valueData = props.modelValue || {}

  const hasGroupValues =
    valueData.technicianGroups &&
    (Array.isArray(valueData.technicianGroups)
      ? valueData.technicianGroups.length > 0
      : Boolean(valueData.technicianGroups))

  if (!hasGroupValues) {
    rules.required = true
  } else {
    rules.required = false
  }
  return rules
})

const technicianGroupsValidation = computed(() => {
  const rules = {}
  const valueData = props.modelValue || {}

  const hasTechnicianValues =
    valueData.technicians &&
    (Array.isArray(valueData.technicians)
      ? valueData.technicians.length > 0
      : Boolean(valueData.technicians))

  if (!hasTechnicianValues) {
    rules.required = true
  } else {
    rules.required = false
  }
  return rules
})
</script>
