<template>
  <FlotoCrudContainer
    ref="list"
    as-table
    :fetch-fn="fetchGroupsFn"
    :delete-fn="deleteFn ? deleteGroupFn : undefined"
    :columns="tableColumns"
    :selectable="selectable"
    v-bind="$attrs"
    @selection-change="emit('selection-change', $event)"
  >
    <template #form>
      <span />
    </template>
    <template v-if="$slots['bulk-actions']" #bulk-actions="slotData">
      <slot name="bulk-actions" v-bind="slotData" />
    </template>
    <template #users="{ item }">
      <td>
        <UsersAvatarList v-if="(item.users || []).length" :users="item.users" />
        <span v-else>{{ t('no_user_assigned') }}</span>
      </td>
    </template>
    <template #actions="{ item, remove }">
      <td>
        <FlotoDeleteBtn
          only-icon
          size="lg"
          :message="t('confirm_remove_item', { item: tc('technician_group') })"
          @confirm="remove"
        />
      </td>
    </template>
    <template #default="slotData">
      <slot v-bind="slotData"></slot>
    </template>
  </FlotoCrudContainer>
</template>

<script setup>
import { ref, computed } from 'vue'
import { getGroupsApi } from '@/modules/user-groups/user-groups-api'
import { buildRelationalQualificationStructure } from '@/data/qualification'
import { useI18n } from '@/composables/useI18n'
import UsersAvatarList from '@/components/users-avatar-list.vue'

defineOptions({
  name: 'UserGroupList',
})

const props = defineProps({
  fetchFn: { type: Function, default: undefined },
  deleteFn: { type: Function, default: undefined },
  hasActions: { type: Boolean, default: false },
  type: { type: String, required: true },
  selectable: { type: Boolean, default: false },
  // Members' initials, as on the Technician Groups page.
  showUsers: { type: Boolean, default: false },
  excludeItemsById: {
    type: Array,
    default() {
      return []
    },
  },
  hiddenColumns: {
    type: Array,
    default() {
      return ['contactNo']
    },
  },
})

const emit = defineEmits(['selection-change'])

const { t, tc } = useI18n()

const list = ref(null)

const tableColumns = computed(() => [
  { name: `${t('name')}`, key: 'name' },
  { name: `${t('description')}`, key: 'description' },
  ...(props.showUsers ? [{ name: tc('technician', 2), key: 'users' }] : []),
  ...(props.hasActions
    ? [{ name: `${tc('action')}`, key: 'actions', width: '120px', align: 'left' }]
    : []),
])

const fetchGroupsFn = (limit, offset) => {
  const quals = []
  if (props.excludeItemsById.length) {
    quals.push(
      buildRelationalQualificationStructure('id', 'not_in', props.excludeItemsById, 'long', 'db')
    )
  }
  if (props.fetchFn) {
    return props.fetchFn(props.type, limit, offset)
  } else {
    return getGroupsApi(props.type, { quals }, limit, offset)
  }
}

const deleteGroupFn = ({ id }) => props.deleteFn(props.type, id)

const refresh = () => {
  list.value.refresh()
}

defineExpose({
  refresh,
})
</script>
