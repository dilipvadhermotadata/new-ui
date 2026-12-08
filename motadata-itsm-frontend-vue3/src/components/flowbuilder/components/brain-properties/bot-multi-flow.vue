<template>
  <BotPropertiesForm
    :model-value="modelValue"
    :in-progress="inProgress"
    :chat-flow-data="chatFlowData"
    v-bind="attrs"
    @submit="handleSubmit"
    @cancel="emit('cancel')"
  >
    <MCol :size="12">
      <MRow :gutter="0">
        <MCol class="mx-2">
          <SortableList
            :value="sortedChildren"
            tag="div"
            filter=".sort-disabled"
            @update="handleOrderChange"
          >
            <SortableListItem
              v-for="item in sortedChildren"
              :key="item.chatBrainId"
              use-margin
              :use-seperator="false"
              use-bg
            >
              <div>
                {{ getBrainName(item.chatBrainId) }}
              </div>
            </SortableListItem>
          </SortableList>
        </MCol>
      </MRow>
    </MCol>
  </BotPropertiesForm>
</template>

<script setup>
import { computed, inject, useAttrs } from 'vue'
import SortableList from '@/components/sortable/sortable-list.vue'
import SortableListItem from '@/components/sortable/sortable-list-item.vue'
import BotPropertiesForm from './forms/bot-properties-form.vue'
import { useBaseBrainProperties, baseBrainProps } from '../../mixins/base-brain-properties.js'

defineOptions({ name: 'BotMultiFlowBrainProperties' })

const attrs = useAttrs()

const props = defineProps({
  ...baseBrainProps,
})

const emit = defineEmits(['update:modelValue', 'submit', 'cancel'])

const { handleSubmit } = useBaseBrainProperties(emit)

const canvasContext = inject('canvasContext')

const childrenIds = computed(() => {
  return (props.modelValue.children || []).map((i) => i.id) || []
})

const sortedChildren = computed({
  get() {
    return (props.modelValue.chatBrainInfos || []).filter(
      (i) => childrenIds.value.indexOf(i.chatBrainId) >= 0
    )
  },
  set(newValue) {
    emit('update:modelValue', {
      ...props.modelValue,
      chatBrainInfos: newValue,
    })
  },
})

function handleOrderChange({ items }) {
  sortedChildren.value = items
}

function getBrainName(id) {
  return (canvasContext?.availableBrains?.find((b) => b.id === id) || {}).name
}
</script>
