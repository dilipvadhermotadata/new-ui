<template>
  <div>
    <MAutoComplete
      :backfill="true"
      class="w-full"
      :size="size"
      :loading="loading"
      :auto-focus="false"
      :disabled="disabled"
      option-label-prop="table-name"
      :value="modelValue"
      :placeholder="t('search_table')"
      @pressEnter="emit('pressEnter')"
      @change="handleChange"
      @select="handleSelect"
      @search="handleSearch"
    >
      <template v-slot:options>
        <MSelectOption v-for="table in tables" :key="table.tableName" :table-name="table.tableName">
          {{ table.tableName }}
        </MSelectOption>
      </template>
    </MAutoComplete>
  </div>
</template>

<script setup>
import { ref, onBeforeMount } from 'vue'
import { useI18n } from '@/composables/useI18n'
import UniqBy from 'lodash/uniqBy'
import Throttle from 'lodash/throttle'
import { getSnmpPropertyApi } from '@/modules/asset-management/api/snmp-properties-api'

defineOptions({ name: 'TableNamePicker' })

const { t, tc } = useI18n()

const props = defineProps({
  parentId: { type: Number, required: true },
  modelValue: { type: String, default: undefined },
  size: { type: String, default: undefined },
  disabled: { type: Boolean, default: false },
})

const emit = defineEmits(['update:modelValue', 'pressEnter'])

const tables = ref([])
const loading = ref(false)
const selectedItem = ref(undefined)

function handleChange(v) {
  if (!v || (selectedItem.value && v !== selectedItem.value.tableName)) {
    selectedItem.value = undefined
  }
  emit('update:modelValue', v)
  const r = tables.value.find((r) => r.tableName === v)
  if (r) {
    selectedItem.value = r
  }
}

function handleSelect(value) {
  emit('update:modelValue', value)
  const r = tables.value.find((r) => r.tableName === value)
  if (r) {
    selectedItem.value = r
  }
}

const handleSearch = Throttle(function (value) {
  loading.value = true
  getSnmpPropertyApi(props.parentId, { tableName: value })
    .then(
      (data) =>
        (tables.value = UniqBy(data.items, 'tableName').map((i) => ({
          ...i,
          name: i.tableName,
          tableName: i.tableName,
          key: i.tableName,
          text: i.tableName,
        })))
    )
    .finally(() => (loading.value = false))
}, 650)
</script>

<style lang="less" scoped>
:deep(.ant-select-selector) {
  padding: 0 !important;
}
</style>
