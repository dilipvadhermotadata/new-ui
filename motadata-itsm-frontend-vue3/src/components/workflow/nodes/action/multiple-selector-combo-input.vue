<template>
  <div>
    <MultipleFormItems
      v-model="items"
      button-size="small"
      :show-icon="false"
      :add-btn-text="t('add_value', { value: label })"
    >
      <template v-slot:add-item="{ add }">
        <div
          :class="{
            '!mb-0': Array.isArray(inputType) && inputType.includes('technician'),
          }"
          class="flex mb-2"
        >
          <!-- Borderless blue link-style CTA (Figma): "+ Add <label>" in the page
               link colour, not an outlined button. -->
          <MButton
            variant="link"
            class="!flex !items-center !p-0 font-medium text-(--page-link-color)!"
            :aria-label="t('add_value', { value: label })"
            @click="add"
          >
            <MIcon name="plus" size="sm" aria-hidden="true" />
            {{ t('add_value', { value: label }) }}
          </MButton>
        </div>
      </template>
      <template v-slot="{ item, remove, update, total }">
        <div :key="item.guid" class="flex items-center mb-0.5">
          <div class="flex-1 pr-2">
            <SelectorCombo
              :model-value="item.value"
              :value-origin-type="item.valueOriginType"
              :hidden-types="['expression']"
              class="w-full"
              @update:valueOriginType="
                (valueOriginType) => handleValueOriginTypeChange(valueOriginType, update)
              "
            >
              <template v-slot:direct>
                <slot name="direct" :item="item" :update="update">
                  <component
                    :is="directComponent"
                    :model-value="item.value"
                    v-bind="directComponentProps"
                    @update:model-value="(value) => handleValueChange(value, update)"
                  />
                </slot>
              </template>
              <template v-slot:reference>
                <slot name="reference" :item="item" :update="update">
                  <ReferenceFieldSelector
                    :model-value="item.value"
                    :placeholder="tc('select')"
                    :is-array="isArray"
                    :value-type="valueType"
                    :input-type="inputType"
                    :skip-array-type-check="skipArrayTypeCheck"
                    :drawer-title="t('select_field', { field: label })"
                    @update:model-value="(value) => handleValueChange(value, update)"
                  />
                </slot>
              </template>
            </SelectorCombo>
          </div>
          <div v-if="total > 1" class="flex-shrink-0">
            <MTooltip placement="top">
              <template v-slot:trigger>
                <a class="text-secondary-red" @click="remove">
                  <MIcon name="times-circle" size="lg" />
                </a>
              </template>
              {{ t('remove') }}
            </MTooltip>
          </div>
        </div>
      </template>
    </MultipleFormItems>
  </div>
</template>

<script setup>
import { computed } from 'vue'
import { useI18n } from '@/composables/useI18n'
import { generateId } from '@utils/id'
import MultipleFormItems from '@components/multiple-form-item.vue'
import SelectorCombo from '../selector-combo.vue'
import ReferenceFieldSelector from '../reference-field-selector.vue'

defineOptions({ name: 'MultipleSelectorComboInput' })

const props = defineProps({
  modelValue: {
    type: Array,
    default() {
      return []
    },
  },
  label: {
    type: String,
    required: true,
  },
  directComponent: {
    type: String,
    default: undefined,
  },
  directComponentProps: {
    type: Object,
    default() {
      return {}
    },
  },
  isArray: {
    type: Boolean,
    default: false,
  },
  valueType: {
    type: String,
    default: 'long',
  },
  inputType: {
    type: [String, Array],
    required: true,
  },
  skipArrayTypeCheck: {
    type: Boolean,
    default: false,
  },
})

const emit = defineEmits(['update:modelValue'])

const { t, tc } = useI18n()

const items = computed({
  get() {
    if (!props.modelValue || props.modelValue.length === 0) {
      return [
        {
          guid: generateId(),
          value: props.isArray ? [] : '',
          valueOriginType: 'direct',
        },
      ]
    }
    return props.modelValue
  },
  set(items) {
    emit('update:modelValue', items)
  },
})

function handleValueChange(value, update) {
  update({ value })
}

function handleValueOriginTypeChange(valueOriginType, update) {
  if (valueOriginType === 'direct') {
    // reverting to direct must not leak the stale reference value into the input
    update({ valueOriginType, value: props.isArray ? [] : '' })
  } else {
    // switching to reference commits only after a value is picked — keep it
    update({ valueOriginType })
  }
}
</script>
