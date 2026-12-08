<template>
  <FlotoCrudContainer
    ref="list"
    as-table
    :fetch-fn="fetchDepartmentFn"
    :columns="tableColumns"
    :selectable="selectable"
    v-bind="$attrs"
    @selection-change="emit('selection-change', $event)"
  >
    <template #form>
      <span />
    </template>
    <template #default="slotData">
      <slot v-bind="slotData"></slot>
    </template>
  </FlotoCrudContainer>
</template>

<script setup>
import { ref, computed } from 'vue'
import { getDepartmentsApi } from '@/state/department/api'
import { buildRelationalQualificationStructure } from '@/data/qualification'
import { useI18n } from '@/composables/useI18n'

defineOptions({
  name: 'DepartmentList',
})

const props = defineProps({
  fetchFn: { type: Function, default: undefined },
  selectable: { type: Boolean, default: false },
  hiddenColumns: {
    type: Array,
    default() {
      return ['contactNo']
    },
  },
  excludeItemsById: {
    type: Array,
    default() {
      return []
    },
  },
})

const emit = defineEmits(['selection-change'])

const { t } = useI18n()

const list = ref(null)

const tableColumns = computed(() => [
  { name: `${t('name')}`, key: 'name' },
  { name: `${t('description')}`, key: 'description' },
])

const fetchDepartmentFn = (limit, offset) => {
  const quals = []
  if (props.excludeItemsById.length) {
    quals.push(
      buildRelationalQualificationStructure('id', 'not_in', props.excludeItemsById, 'long', 'db')
    )
  }
  if (props.fetchFn) {
    return props.fetchFn(limit, offset)
  } else {
    return getDepartmentsApi({ quals })
  }
}

const refresh = () => {
  list.value.refresh()
}

defineExpose({
  refresh,
})
</script>
