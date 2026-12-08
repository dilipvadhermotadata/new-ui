<template>
  <FlotoAnchorLink
    :aria-label="tc(type, 2)"
    class="flex justify-center items-center"
    @click="trigger"
  >
    <slot>
      <MIcon name="filter" size="lg" />
    </slot>
    <FlotoDrawer :open="isDrawerOpen" width="65%" :wrap-style="{ zIndex: 1052 }" @hide="handleHide">
      <template v-slot:title>
        {{ tc(type, 2) }}
      </template>
      <UserList
        searchable
        selectable
        column-selectable
        :scrollable="false"
        :type="type"
        :fetch-fn="fetchUserFn"
        v-bind="$attrs"
        :max-allowed-selection="multiple ? undefined : 1"
        @selection-change="selectionChange"
      />
      <template v-slot:actions="{ hide }">
        <MButton
          :disabled="!selectedItems.length"
          variant="primary"
          class="!mr-2"
          @click="handleAddAction"
        >
          {{ t('add') }}
        </MButton>
        <MButton variant="default" @click="hide">
          {{ t('cancel') }}
        </MButton>
      </template>
    </FlotoDrawer>
  </FlotoAnchorLink>
</template>

<script setup>
import { ref, useAttrs } from 'vue'
import { buildRelationalQualificationStructure } from '@/data/qualification'
import UserList from '@/components/item-selection-list/user-list.vue'
import { getUsersExtendedInfoApi } from '@/modules/users/users-api'
import CloneDeep from 'lodash/cloneDeep'
import { useI18n } from '@/composables/useI18n'

// Define component name
defineOptions({
  name: 'UserSelectionDrawer',
  inheritAttrs: false,
})

// Props
const props = defineProps({
  type: {
    type: String,
    required: true,
  },
  multiple: {
    type: Boolean,
    default: false,
  },
  hiddenOptionsKeys: {
    type: Array,
    default() {
      return []
    },
  },
  visibleOptionsKeys: {
    type: Array,
    default() {
      return []
    },
  },
})

// Emits
const emit = defineEmits(['submit', 'trigger'])

// Composables
const { t, tc } = useI18n()
const attrs = useAttrs()

// Reactive data
const isDrawerOpen = ref(false)
const selectedItems = ref([])

// Methods
const fetchUserFn = (type, searchCriterias, limit, offset) => {
  const criterias = CloneDeep(searchCriterias)

  const filter = {}
  if (props.type === 'requester') {
    filter.cxoUser = true
  }
  if (props.hiddenOptionsKeys && props.hiddenOptionsKeys.length) {
    filter.excludedIds = props.hiddenOptionsKeys
  }
  if (props.visibleOptionsKeys && props.visibleOptionsKeys.length) {
    filter.ids = props.visibleOptionsKeys
  }

  // Filter server-side too: filtering only the returned page leaves short pages and a wrong total.
  const { key: filterKey, value: filterValue } = attrs['filter-data'] || {}
  if (filterKey === 'userType' && filterValue) {
    criterias.quals.push(
      buildRelationalQualificationStructure('userType', 'equal', filterValue, 'enum', 'db')
    )
  }

  if (attrs['group-id']) {
    criterias.quals.push(
      buildRelationalQualificationStructure(
        'group_members',
        'in',
        attrs['group-id'],
        'long',
        'variable'
      )
    )
  }

  return getUsersExtendedInfoApi(type, filter, criterias, limit, offset).then((data) => {
    const filterData = attrs['filter-data'] || {}
    if (Object.keys(filterData).length && filterData.key && filterData.value) {
      data.items = data.items.filter((o) => o[filterData.key] === filterData.value)
    }
    return data
  })
}

const handleAddAction = () => {
  const selectedItemIds = selectedItems.value.map((i) => i.id) || []
  const value = props.multiple ? selectedItemIds : selectedItemIds[0]
  emit(
    'submit',
    value,
    (selectedItems.value || []).filter((e) => e)
  )
  isDrawerOpen.value = false
  selectedItems.value = []
}

const selectionChange = (items) => {
  selectedItems.value = items
}

const trigger = () => {
  setTimeout(() => {
    isDrawerOpen.value = true
  }, 400)
  // Only notify parent; parent will close dropdown and then call `open()` via ref
  emit('trigger')
}

const handleHide = () => {
  setTimeout(() => {
    isDrawerOpen.value = false
    selectedItems.value = []
  }, 400)
}

// Expose programmatic controls so parent can open after dropdown fully closes
defineExpose({
  open: () => {
    isDrawerOpen.value = true
  },
  close: () => {
    isDrawerOpen.value = false
    selectedItems.value = []
  },
})
</script>
