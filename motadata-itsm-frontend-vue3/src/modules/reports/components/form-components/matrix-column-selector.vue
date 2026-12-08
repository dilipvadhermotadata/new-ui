<template>
  <FlotoDrawer @show="handleShow">
    <template #trigger="{ open }">
      <div class="my-2">
        <MButton outline @click="open">
          {{ tc('select_column', 2) }}
        </MButton>
        <MButton
          v-if="reportSelectedColumns.length"
          variant="error"
          class="ml-2"
          outline
          @click="$emit('clear')"
        >
          {{ tc('remove_all_column', 2) }}
        </MButton>
      </div>
      <!-- <a @click="open">
        <MIcon name="pencil" size="lg" class="text-neutral-light" />
      </a> -->
    </template>
    <template #title>
      {{ tc('select_column', 2) }}
    </template>
    <FlotoFixedView>
      <MInput v-model="query" auto-focus class="search-box" :placeholder="t('search')">
        <template #prefix>
          <MIcon name="search" />
        </template>
      </MInput>
      <FlotoScrollView>
        <MRow class="pr-4" :gutter="0">
          <MCol>
            <MCollapse
              v-if="Object.keys(columnGroups).length"
              :accordion="false"
              class="my-4"
              :default-active-key="Object.keys(columnGroups)[0]"
            >
              <MCollapsePanel
                v-for="(c, group) in columnGroups"
                :key="group"
                :header="t(`reportModule.${group}`)"
              >
                <ColumnSelectionList
                  v-model="selectedColumns[group]"
                  collapsible-column-selection
                  class="w-full -my-4"
                  :query="query"
                  :columns="c"
                  :all-columns="columns"
                />
              </MCollapsePanel>
            </MCollapse>
          </MCol>
        </MRow>
      </FlotoScrollView>
    </FlotoFixedView>
    <template #actions="{ hide }">
      <MButton id="done-btn" @click="handleSelection(hide)">
        {{ t('done') }}
      </MButton>
      <MButton id="cancel-btn" variant="default" @click="hide">
        {{ t('cancel') }}
      </MButton>
    </template>
  </FlotoDrawer>
</template>

<script setup>
import { ref, computed } from 'vue'
import { useI18n } from '@/composables/useI18n'
import Uniq from 'lodash/uniq'
import Flatten from 'lodash/flatten'
import { searchList } from '@utils/arr'
import ColumnSelectionList from './column-selection-list.vue'

defineOptions({ name: 'MatrixColumnSelector' })

const { t, tc } = useI18n()

const props = defineProps({
  columns: { type: Array, required: true },
  reportSelectedColumns: {
    type: Array,
    default() {
      return []
    },
  },
})

const emit = defineEmits(['selected', 'clear'])

const selectedColumns = ref({})
const query = ref('')

const columnGroups = computed(() => {
  const selectedColumnKeys = props.reportSelectedColumns.map(
    (c) => `${c.key}@${c.aggregateFunction}`
  )
  let col = props.columns
  if (query.value) {
    col = searchList(props.columns, query.value, 'text')
  }
  const groups = Uniq(Flatten(col.map((c) => c.aggregateFunctions)))
  const groupMaps = {}
  groups.forEach((g) => {
    groupMaps[g] = col.filter(
      (c) =>
        c.aggregateFunctions.indexOf(g) >= 0 && selectedColumnKeys.indexOf(`${c.key}@${g}`) === -1
    )
  })
  return groupMaps
})

const allColumnGroups = computed(() => {
  const selectedColumnKeys = props.reportSelectedColumns.map(
    (c) => `${c.key}@${c.aggregateFunction}`
  )
  let col = props.columns
  const groups = Uniq(Flatten(col.map((c) => c.aggregateFunctions)))
  const groupMaps = {}
  groups.forEach((g) => {
    groupMaps[g] = col.filter(
      (c) =>
        c.aggregateFunctions.indexOf(g) >= 0 && selectedColumnKeys.indexOf(`${c.key}@${g}`) === -1
    )
  })
  return groupMaps
})

function handleShow() {
  selectedColumns.value = {}
  query.value = ''
}

function handleSelection(hideFn) {
  const groups = Object.keys(selectedColumns.value)
  const selectedColumnsData = []
  groups.forEach((g) => {
    selectedColumns.value[g].forEach((column) => {
      const foundColumn = allColumnGroups.value[g].find((c) => c.key === column)
      selectedColumnsData.push({ ...foundColumn, aggregateFunction: g })
    })
  })
  emit('selected', selectedColumnsData)
  hideFn()
}
</script>
