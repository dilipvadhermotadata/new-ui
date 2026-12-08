<template>
  <FlotoDrawer :open="open" @hide="$emit('hide')">
    <template v-slot:title>
      <span v-if="rootSorting">
        {{ t('re_order_location') }}
      </span>
      <span v-else>
        {{ t('re_order_sub_location_of', { location: parentNode.name }) }}
      </span>
    </template>
    <SortableList
      :model-value="sortedChildren"
      tag="div"
      filter=".sort-disabled"
      @update="handleOrderChange"
    >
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
      <MButton id="cancel-btn" variant="default" @click="() => $emit('hide')">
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
// import { updateLocationsApi } from '../../location-api'

defineOptions({
  name: 'SortDrawer',
})

// Props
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

// Emits
const emit = defineEmits(['hide', 'update-root', 'update-children'])

// Composables
const { t } = useI18n()

// Reactive data
const processing = ref(false)
const sortedChildren = ref([])

// Watchers
watch(
  () => props.sortableItems,
  (newValue) => {
    sortedChildren.value = CloneDeep([...newValue])
  },
  { immediate: true }
)

// Methods
const handleOrderChange = ({ items }) => {
  sortedChildren.value = items
}

const handleSubmit = () => {
  if (props.rootSorting) {
    emit('update-root', sortedChildren.value)
  } else {
    emit('update-children', props.parentNode, sortedChildren.value)
  }
  nextTick(() => {
    emit('hide')
  })
  // return updateLocationsApi(sortedChildren.value).then((data) => {
  //   processing.value = false
  //   if (props.rootSorting) {
  //     emit('update-root', sortedChildren.value)
  //   } else {
  //     emit('update-children', props.parentNode, sortedChildren.value)
  //   }
  //   nextTick(() => {
  //     emit('hide')
  //   })
  // })
}
</script>
