<template>
  <FlotoDrawer :open="open" @hide="$emit('hide')">
    <template v-slot:title>
      <span v-if="rootSorting">
        {{ tc('reorder_category', 2) }}
      </span>
      <span v-else> {{ tc('reorder_sub_category_of', 2) }} {{ parentNode.name }} </span>
    </template>
    <SortableList :model-value="sortedChildren" tag="div" @update="handleOrderChange">
      <template #item="{ item }">
        <SortableListItem use-margin :use-seperator="false" use-bg>
          <div>
            {{ item.name }}
          </div>
        </SortableListItem>
      </template>
    </SortableList>
    <template v-slot:actions>
      <MButton
        id="update-btn"
        :disabled="!sortedChildren"
        outline
        :loading="processing"
        @click="handleSubmit"
      >
        {{ t('update') }}
      </MButton>
      <MButton id="cancel-btn" variant="default" @click="$emit('hide')">
        {{ t('cancel') }}
      </MButton>
    </template>
  </FlotoDrawer>
</template>

<script setup>
import { ref, watch, nextTick } from 'vue'
import CloneDeep from 'lodash/cloneDeep'
import { useI18n } from '@/composables/useI18n'
import { updateCategoriesApi } from '../category-api'
import SortableList from '@/components/sortable/sortable-list.vue'
import SortableListItem from '@/components/sortable/sortable-list-item.vue'

defineOptions({ name: 'SortDrawer' })

const { t, tc } = useI18n()

const props = defineProps({
  parentNode: {
    type: Object,
    required: true,
  },
  open: { type: Boolean, default: false },
  rootSorting: { type: Boolean, default: false },
  sortableItems: {
    type: Array,
    default() {
      return []
    },
  },
  moduleName: { type: String, required: true },
})

const emit = defineEmits(['hide', 'update-children', 'update-root'])

const processing = ref(false)
const sortedChildren = ref([])

watch(
  () => props.sortableItems,
  (newValue) => {
    sortedChildren.value = CloneDeep([...newValue])
  },
  { immediate: true }
)

function handleOrderChange({ items }) {
  sortedChildren.value = items
}

function handleSubmit() {
  processing.value = true
  const newSortedChildren = sortedChildren.value.map((i, index) => ({
    ...i,
    order: index + 1,
  }))
  return updateCategoriesApi(props.moduleName, newSortedChildren).then(() => {
    processing.value = false
    if (props.rootSorting) {
      emit('update-root', sortedChildren.value)
    } else {
      emit('update-children', props.parentNode, sortedChildren.value)
    }
    nextTick(() => {
      emit('hide')
    })
  })
}
</script>
