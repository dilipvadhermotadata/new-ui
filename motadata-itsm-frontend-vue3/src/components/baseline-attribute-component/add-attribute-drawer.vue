<template>
  <FlotoDrawerForm
    ref="drawer"
    width="40%"
    class="inline-block"
    @cancel="onCancel"
    @submit="onSubmit"
    @show="onShow"
  >
    <template #trigger="slotData">
      <slot name="trigger" v-bind="slotData"><span /></slot>
    </template>
    <template #header>
      <h5 class="mb-0">{{ tc('add_attribute', 2) }}</h5>
    </template>
    <FlotoContentLoader :loading="loading">
      <FlotoFixedView>
        <MInput v-model="query" auto-focus class="search-box mt-2 mb-4" :placeholder="t('search')">
          <template #prefix>
            <MIcon name="search" />
          </template>
        </MInput>
        <div :class="collapsibleColumnSelection ? 'ml-1' : 'ml-1 mb-2'">
          <MCheckbox
            :checked="data.columns.length === availableColumns.length"
            @change="handleSelectAll"
          >
            <strong>
              {{ t('select_all_field', 2) }}
            </strong>
          </MCheckbox>
        </div>
        <FlotoScrollView>
          <MRow v-if="!collapsibleColumnSelection" :gutter="0" class="pr-4">
            <ColumnSelectionList
              v-model="data.columns"
              :columns="availableColumns"
              :query="query"
            />
          </MRow>
          <MRow v-else class="pr-4" :gutter="0">
            <MCol>
              <MCollapse
                v-if="Object.keys(columnGroups).length"
                :accordion="false"
                class="my-4 collapse-menu"
                :default-active-key="Object.keys(columnGroups)[0]"
              >
                <MCollapsePanel v-for="(c, group) in columnGroups" :key="group" :header="tc(group)">
                  <ColumnSelectionList
                    v-model="data.columns"
                    :collapsible-column-selection="collapsibleColumnSelection"
                    class="w-full -my-4"
                    :columns="c"
                    :all-columns="availableColumns"
                    :query="query"
                  />
                </MCollapsePanel>
              </MCollapse>
            </MCol>
          </MRow>
        </FlotoScrollView>
      </FlotoFixedView>
    </FlotoContentLoader>
    <template #actions="{ submit, hide }">
      <MButton id="add-btn" variant="primary" :loading="processing" @click="submit">
        {{ t('add') }}
      </MButton>
      <MButton id="cancel-btn" variant="default" @click="hide">
        {{ t('cancel') }}
      </MButton>
    </template>
  </FlotoDrawerForm>
</template>

<script setup>
import { ref, computed, watch } from 'vue'
import GroupBy from 'lodash/groupBy'
import { searchList } from '@/utils/arr'
import ColumnSelectionList from '@/modules/reports/components/form-components/column-selection-list.vue'
import { useI18n } from '@/composables/useI18n'

const props = defineProps({
  availableColumns: { type: [Array, Object], required: true },
  defaultSelectedColumns: {
    type: Array,
    default() {
      return []
    },
  },
  collapsibleColumnSelection: { type: Boolean, default: true },
  disabled: { type: Boolean, default: false },
})

const emit = defineEmits(['submit'])

const { t, tc } = useI18n()

const drawer = ref(null)
const loading = ref(false)
const query = ref('')
const processing = ref(false)
const data = ref({
  columns: [],
})

const columnGroups = computed(() => {
  if (props.collapsibleColumnSelection) {
    let col = props.availableColumns
    if (query.value) {
      col = searchList(props.availableColumns, query.value, 'text')
    }
    return GroupBy(col, 'groupName')
  }
  return {}
})

watch(
  () => props.defaultSelectedColumns,
  (newValue) => {
    getDefaultSelection(newValue)
  }
)

const onShow = () => {
  getDefaultSelection(props.defaultSelectedColumns)
}

const handleSelectAll = (event) => {
  if (event === true) {
    const availableColumns = props.availableColumns
    const selected = availableColumns.map((a) => a.key)
    data.value = {
      ...data.value,
      columns: selected,
    }
  } else {
    data.value = {
      ...data.value,
      columns: [],
    }
  }
}

const onCancel = () => {
  data.value = {
    columns: [],
  }
  query.value = ''
}

const onSubmit = () => {
  const columns = props.availableColumns.filter((c) => data.value.columns.indexOf(c.key) >= 0)
  emit('submit', columns)
  query.value = ''
  drawer.value.hide()
}

const getDefaultSelection = (columns) => {
  const availableColumns = props.availableColumns
  const selected = availableColumns
    .map((a) => a.key)
    .filter((key) => {
      return columns.indexOf(key) >= 0
    })
  data.value = {
    ...data.value,
    columns: selected,
  }
}
</script>
