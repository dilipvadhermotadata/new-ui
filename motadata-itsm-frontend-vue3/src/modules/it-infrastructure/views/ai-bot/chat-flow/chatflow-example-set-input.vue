<template>
  <div class="rounded border border-solid border-neutral-lighter flex flex-col flex-2 p-2">
    <MultipleFormItems v-model="examples" button-size="small" :show-icon="false">
      <template v-slot:add-item="{ add }">
        <FlotoAnchorLink :aria-label="tc('add')" class="flex items-center" @click="add">
          <MIcon name="plus-circle" class="mx-1" />
          {{ tc('add') }}
        </FlotoAnchorLink>
      </template>
      <template v-slot="{ item, remove, update, index }">
        <ChatFlowExampleItemRow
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
import { useI18n } from '@/composables/useI18n'
import MultipleFormItems from '@/components/multiple-form-item.vue'
import ChatFlowExampleItemRow from './chatflow-example-item-row.vue'

defineOptions({ name: 'ChatFlowExamplesSetInput' })

const props = defineProps({
  modelValue: {
    type: Array,
    default() {
      return []
    },
  },
})

const emit = defineEmits(['update:modelValue'])

const { tc } = useI18n()

const examples = computed({
  get() {
    return props.modelValue || []
  },
  set(val) {
    emit('update:modelValue', val || [])
  },
})
</script>
