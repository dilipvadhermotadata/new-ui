<template>
  <div class="loop-execution-selector-group flex items-center overflow-hidden">
    <!-- Type Selector: same as the standard SelectorCombo — the FlotoDropdownPicker's
         built-in `as-input` trigger (label + chevron), NOT a custom MButton. This
         makes the "Attributes ⌄" chip render identically to the "Direct ⌄" chip. -->
    <FlotoDropdownPicker
      v-model="localType"
      :options="typeOptions"
      as-input
      :show-arrow="true"
      :allow-clear="false"
      :placement="'bottomLeft'"
      class="selector-combo-type shrink-0"
      input-classes="!max-w-28 !border-none"
      @update:model-value="onTypeChange"
    >
      <template v-slot:menu-item="{ item: item, selectItem }">
        <div class="dropdown-item flex items-center justify-between" @click.stop="selectItem(item)">
          <span class="text-ellipsis block">
            {{ item.label }}
          </span>
          <MIcon v-if="localType === item.value" name="check" class="text-primary" />
        </div>
      </template>
    </FlotoDropdownPicker>

    <!-- Value Input: Show different components based on selected type -->
    <div class="selector-combo-value flex flex-1 items-center">
      <template v-if="localType === 'nodeIdentifier'">
        <FlotoDropdownPicker
          v-model="localValue"
          :options="executionNodeIdentifierOptions"
          :placeholder="tc('select')"
          :searchable="true"
          as-input
          :clearable="true"
          :multiple="false"
          class="w-full"
          @update:model-value="onDirectValueChange"
        />
      </template>
      <template v-else-if="localType === 'attribute'">
        <ReferenceFieldSelector
          v-model="localValue"
          :placeholder="t('select_attribute')"
          :drawer-title="t('select_attribute')"
          :filter-collection-fields="true"
          :append-array-index="false"
          @update:model-value="onReferenceValueChange"
          @loop-metadata="onLoopMetadataChange"
        />
      </template>
    </div>
  </div>
</template>

<script setup>
import { ref, computed, watch, onMounted } from 'vue'
import { useI18n } from '@/composables/useI18n'
import ReferenceFieldSelector from './reference-field-selector.vue'

defineOptions({ name: 'LoopExecutionReferenceSelector' })

const { t, tc, __t } = useI18n()

const props = defineProps({
  modelValue: { type: [String, Number], default: '' },
  loopItemsReferenceType: { type: String, default: 'nodeIdentifier' },
  executionNodeIdentifierOptions: { type: Array, default: () => [] },
  loopAttributeReference: { type: Object, default: () => null },
})

const emit = defineEmits([
  'update:modelValue',
  'update:loopItemsReferenceType',
  'loop-reference-identifier-change',
  'loop-attribute-reference-change',
])

const localType = ref(
  props.loopItemsReferenceType === 'nodeIdentifier' ? 'nodeIdentifier' : 'attribute'
)
const localValue = ref(props.modelValue)
const loopMetadata = ref({
  model: null,
  valueType: null,
  originalField: null,
})

const typeOptions = computed(() => [
  ...(props.executionNodeIdentifierOptions.length > 0
    ? [
        {
          value: 'nodeIdentifier',
          // Noun label — this chip is the TYPE of the value beside it, not a prompt.
          // `reference_node` renders as the imperative "Select Source Node", which read
          // like an empty dropdown next to the already-selected value.
          label: __t('source_node'),
          icon: 'hashtag',
        },
      ]
    : []),
  {
    value: 'attribute',
    label: t('attributes'),
    icon: 'link',
  },
])

const currentTypeOption = computed(() => {
  return typeOptions.value.find((o) => o.value === localType.value) || typeOptions.value[0]
})

watch(
  () => props.modelValue,
  (val) => {
    localValue.value = val
  }
)

watch(
  () => props.loopItemsReferenceType,
  (val) => {
    localType.value = val === 'nodeIdentifier' ? 'nodeIdentifier' : 'attribute'
  }
)

watch(
  () => props.executionNodeIdentifierOptions,
  (newVal) => {
    if (!newVal.length) {
      localType.value = 'attribute'
    }
  },
  { immediate: true }
)

watch(
  () => props.loopAttributeReference,
  (newVal) => {
    if (newVal && newVal.records) {
      initializeFromExistingData()
    }
  },
  { immediate: true }
)

onMounted(() => {
  initializeFromExistingData()
})

function onTypeChange(val) {
  localType.value = val
  localValue.value = ''

  const referenceType = val === 'nodeIdentifier' ? 'nodeIdentifier' : 'attribute'
  emit('update:loopItemsReferenceType', referenceType)

  emit('loop-reference-identifier-change', '')
  emit('loop-attribute-reference-change', {
    type: 'records',
    records: '',
    model: null,
    valueType: null,
  })

  emit('update:modelValue', '')
}

function onDirectValueChange(val) {
  localValue.value = val
  emit('loop-reference-identifier-change', val)
  emit('update:modelValue', val)
}

function onReferenceValueChange(val) {
  localValue.value = val
  localType.value = 'attribute'

  const attributeReference = {
    type: 'records',
    records: val,
    model: loopMetadata.value.model,
    valueType: loopMetadata.value.valueType,
    referenceTo: loopMetadata.value.referenceTo,
    key: loopMetadata.value.originalField?.dbKey || '',
  }

  emit('update:loopItemsReferenceType', 'attribute')
  emit('loop-attribute-reference-change', attributeReference)
  emit('update:modelValue', val)
}

function onLoopMetadataChange(metadata) {
  loopMetadata.value = metadata
}

function initializeFromExistingData() {
  if (props.loopAttributeReference && props.loopAttributeReference.records) {
    localValue.value = props.loopAttributeReference.records

    loopMetadata.value = {
      model: props.loopAttributeReference.model,
      valueType: props.loopAttributeReference.valueType,
      referenceTo: props.loopAttributeReference.referenceTo,
      originalField: {
        dbKey: props.loopAttributeReference.key || '',
        columnName: props.loopAttributeReference.key || '',
        inputType: props.loopAttributeReference.valueType || 'string',
        primitiveType: props.loopAttributeReference.valueType || 'string',
      },
    }

    localType.value = 'attribute'
  }
}
</script>

<!-- Non-scoped: targets the composite loop execution selector widget.
     All rules nested under .loop-execution-selector-group to prevent global leaks. -->
<style lang="less" src="./loop-execution-reference-selector.less"></style>
