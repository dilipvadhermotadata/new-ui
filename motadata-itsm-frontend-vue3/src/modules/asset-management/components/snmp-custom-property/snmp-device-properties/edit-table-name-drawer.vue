<template>
  <FlotoAnchorLink :aria-label="tc('edit')" @click="trigger">
    <slot>
      <MTooltip>
        <template v-slot:trigger>
          <MButton variant="transparent" :shadow="false" class="small-icon-button">
            <MIcon name="pencil" size="lg" />
          </MButton>
        </template>
        {{ tc('edit') }}
      </MTooltip>
    </slot>
    <FlotoDrawerForm
      ref="drawer"
      :open="isDrawerOpen"
      @cancel="cancelAction"
      @submit="handleUpdate"
    >
      <template v-slot:header> {{ t('edit_table') }}</template>
      <MRow>
        <MCol :size="6">
          <FlotoFormItem
            :placeholder="__tc('table_name')"
            :model-value="formData.tableName"
            rules="required|short_text"
            :label="__tc('table_name')"
          >
            <TableNamePicker v-model="formData.tableName" :parent-id="deviceId" />
          </FlotoFormItem>
        </MCol>
      </MRow>
      <ResizableTable :use-scroll="false" sticky-headers :min-height="0">
        <table
          class="item-list-table report-preview-table w-full"
          :style="{ borderCollapse: 'separate' }"
        >
          <thead>
            <tr>
              <td v-for="column in tableColumns" :key="column.key" class="text-ellipsis sticky">
                {{ column.name }}
              </td>
            </tr>
          </thead>
          <tbody>
            <tr v-for="row in properties" :key="row.id">
              <td
                v-for="column in tableColumns.filter((i) => i.key !== 'actions')"
                :key="column.key"
                class="text-ellipsis"
              >
                {{ row[column.key] }}
              </td>
            </tr>
          </tbody>
        </table>
      </ResizableTable>
      <template v-slot:actions="{ submit, hide, processing }">
        <MButton class="mx-1" :loading="processing" @click="submit">
          {{ t('update') }}
        </MButton>
        <MButton variant="default" @click="hide">
          {{ t('cancel') }}
        </MButton>
      </template>
    </FlotoDrawerForm>
  </FlotoAnchorLink>
</template>

<script setup>
import { ref, reactive } from 'vue'
import { useI18n } from '@/composables/useI18n'
import ResizableTable from '@/components/table/resizable-table.vue'
import TableNamePicker from './table-name-picker.vue'
import { bulkUpdateSnmpPropertiesApi } from '../../../api/snmp-properties-api'

defineOptions({ name: 'EditTableNameDrawer' })

const { t, tc, __tc } = useI18n()
const emit = defineEmits(['refresh'])

const props = defineProps({
  tableName: { type: String, required: true },
  deviceId: { type: Number, required: true },
  properties: {
    type: Array,
    default() {
      return []
    },
  },
})

const tableColumns = [
  {
    name: __tc('display_name'),
    key: 'oidLablel',
  },
  {
    name: __tc('oid'),
    key: 'oid',
  },
]

const isDrawerOpen = ref(false)
const formData = reactive({
  tableName: props.tableName,
})

function trigger() {
  setTimeout(() => {
    formData.tableName = props.tableName
    isDrawerOpen.value = true
  }, 400)
}

function cancelAction() {
  isDrawerOpen.value = false
}

function handleUpdate() {
  const updatedData = {}
  props.properties.forEach((p) => {
    updatedData[p.id] = { tableName: formData.tableName }
  })
  bulkUpdateSnmpPropertiesApi(updatedData).then(() => {
    cancelAction()
    emit('refresh')
  })
}
</script>
