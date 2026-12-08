<template>
  <div class="flex flex-col flex-1 px-2">
    <MultipleFormItems
      v-model="ratingDetails"
      :default-data="{ emoji: '⭐' }"
      :max-items="maxItems"
      button-size="small"
      :show-icon="false"
      :can-add="canAdd"
      :add-btn-text="`${t('add_type', { type: t(ratingType) })}`"
    >
      <template v-slot:add-item="{ add }">
        <div class="mt-0">
          <FlotoAnchorLink
            :aria-label="`${t('add_type', { type: t(ratingType) })}`"
            class="flex items-center"
            @click="add"
          >
            <MIcon name="plus-circle" class="mr-1" />
            {{ `${t('add_type', { type: t(ratingType) })}` }}
          </FlotoAnchorLink>
        </div>
      </template>

      <template v-slot="{ index, item, remove, update }">
        <RatingDetailsItem
          :item="item"
          :scale-number="index + 1"
          :remove="remove"
          :rating-type="ratingType"
          :update="update"
          :disabled="disabled"
        />
      </template>
    </MultipleFormItems>
  </div>
</template>

<script setup>
import { computed, ref, watch } from 'vue'
import { useI18n } from '@/composables/useI18n'
import MultipleFormItems from '@components/multiple-form-item.vue'
import RatingDetailsItem from './rating-details-item.vue'

defineOptions({
  name: 'RatingDetails',
})

// Props
const props = defineProps({
  modelValue: {
    type: Array,
    default() {
      return []
    },
  },
  // eslint-disable-next-line
  canAdd: { type: Boolean, default: true },
  maxItems: { type: Number, required: true },
  ratingType: { type: String, required: true },
})

// Emits
const emit = defineEmits(['update:modelValue'])

// Composables
const { t } = useI18n()

// Reactive data
const disabled = ref(false)

// Computed properties
const ratingDetails = computed({
  get() {
    return props.modelValue || []
  },
  set(ratingDetails) {
    return emit('update:modelValue', ratingDetails || [])
  },
})

// Watchers
watch(
  () => props.maxItems,
  (newValue, preValue) => {
    if (newValue !== preValue) {
      ratingDetails.value = ratingDetails.value.slice(0, newValue)
    }
  }
)

// Scales are type-specific (star/emoji/custom icons), so each type keeps its own rows;
// switching back restores what was entered instead of losing it.
const scalesByType = {}

watch(
  () => props.ratingType,
  (newValue, preValue) => {
    if (newValue !== preValue) {
      scalesByType[preValue] = ratingDetails.value
      ratingDetails.value = (scalesByType[newValue] || []).slice(0, props.maxItems)
    }
  }
)
</script>
