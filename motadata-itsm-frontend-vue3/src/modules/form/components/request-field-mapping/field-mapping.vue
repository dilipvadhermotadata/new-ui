<template>
  <div class="flex flex-col flex-1 px-2">
    <MRow v-if="fieldMapping.length > 0" :gutter="0">
      <MCol :size="6">{{ t('user_field', 2) }}</MCol>
      <MCol :size="6" class="pl-2">{{ t('request_field', 2) }}</MCol>
    </MRow>
    <MultipleFormItems
      v-model="fieldMapping"
      button-size="small"
      :show-icon="false"
      :can-add="canAdd"
      :add-btn-text="t('add_field_mapping')"
    >
      <template v-slot:add-item="{ add }">
        <div class="mt-0">
          <FlotoAnchorLink
            :aria-label="t('add_field_mapping')"
            class="flex items-center"
            @click="add"
          >
            <MIcon name="plus-circle" class="mr-1" />
            {{ t('add_field_mapping') }}
          </FlotoAnchorLink>
        </div>
      </template>

      <template v-slot="{ item, remove, update }">
        <FieldMappingItem
          :item="item"
          :remove="remove"
          :update="update"
          :disabled="disabled"
          :user-field-options="userFieldOptions"
          :request-field-options="requestFieldOptions"
        />
      </template>
    </MultipleFormItems>
  </div>
</template>

<script setup>
import { computed, ref } from 'vue'
import { useI18n } from '@/composables/useI18n'
import MultipleFormItems from '@components/multiple-form-item.vue'
import FieldMappingItem from './field-mapping-item.vue'

defineOptions({
  name: 'FieldMapping',
})

const props = defineProps({
  modelValue: {
    type: Array,
    default() {
      return []
    },
  },
  disabled: { type: Boolean, default: false },
  userFieldOptions: {
    type: Array,
    default() {
      return []
    },
  },
  requestFieldOptions: {
    type: Array,
    default() {
      return []
    },
  },
  canAdd: { type: Boolean, default: true },
})

const emit = defineEmits(['update:modelValue', 'change'])

const { t } = useI18n()

// Internal disabled state for save-in-progress (kept as internal reactive)
const disabled = computed(() => props.disabled)

const fieldMapping = computed({
  get() {
    return props.modelValue || []
  },
  set(value) {
    emit('update:modelValue', value || [])
    emit('change', value || [])
  },
})
</script>
