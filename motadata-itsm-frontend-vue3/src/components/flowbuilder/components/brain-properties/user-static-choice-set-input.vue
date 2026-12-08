<template>
  <div class="rounded border border-solid border-neutral-lighter flex flex-col flex-2 p-2">
    <MultipleFormItems v-model="options" button-size="small" :show-icon="false">
      <template v-slot:add-item="{ add }">
        <FlotoAnchorLink :aria-label="tc('add')" class="flex items-center" @click="add">
          <MIcon name="plus-circle" class="mr-1" />
          {{ tc('add') }}
        </FlotoAnchorLink>
      </template>
      <template v-slot="{ item, remove, update, index }">
        <UserStaticChoiceItemRow
          :key="item.guid"
          :item="item"
          :item-index="index"
          :remove="remove"
          :update="update"
        />
      </template>
    </MultipleFormItems>
  </div>
</template>

<script setup>
import { computed } from 'vue'
import MultipleFormItems from '@/components/multiple-form-item.vue'
import { generateId } from '@/utils/id'
import UserStaticChoiceItemRow from './user-static-choice-item-row.vue'
import { useI18n } from '@/composables/useI18n'

defineOptions({ name: 'UserStaticChoiceSetInput' })

const { tc } = useI18n()

const props = defineProps({
  modelValue: {
    type: Array,
    default() {
      return []
    },
  },
})

const emit = defineEmits(['update:modelValue'])

const guid = generateId()

const options = computed({
  get() {
    return props.modelValue || []
  },
  set(newOptions) {
    emit('update:modelValue', newOptions || [])
  },
})
</script>
