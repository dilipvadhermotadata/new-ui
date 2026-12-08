<template>
  <FlotoDrawer :open="open" @hide="emit('hide')">
    <template #title>
      <span v-if="rootSorting">
        {{ tc('reorder_department', 2) }}
      </span>
      <span v-else>
        {{ t('reorder_sub_departments_of_value', { value: parentNode.name }) }}
      </span>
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
    <template #actions>
      <MButton
        id="update-btn"
        :disabled="!sortedChildren"
        outline
        :loading="processing"
        @click="handleSubmit"
      >
        {{ t('update') }}
      </MButton>
      <MButton id="cancel-btn" variant="default" @click="() => emit('hide')">
        {{ t('cancel') }}
      </MButton>
    </template>
  </FlotoDrawer>
</template>

<script setup>
import { ref, watch, nextTick } from 'vue'
import { useI18n } from '@/composables/useI18n'
import CloneDeep from 'lodash/cloneDeep'
import SortableList from '@components/sortable/sortable-list.vue'
import SortableListItem from '@components/sortable/sortable-list-item.vue'
import { updateDepartmentsApi } from '../../department-api'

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
  return updateDepartmentsApi(sortedChildren.value).then(() => {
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
