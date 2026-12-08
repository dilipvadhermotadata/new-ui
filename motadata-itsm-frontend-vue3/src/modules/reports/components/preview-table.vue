<template>
  <!-- Only for summary report table  -->
  <div v-if="reportType === 'summary'">
    <template v-if="data.groupList.length">
      <div v-for="(group, gIndex) in data.groupList" :key="gIndex">
        <div class="text-muted mb-2">{{ group.groupTitle }}</div>
        <ResizableTable
          v-if="group.table.body.length && group.table.header.length"
          :use-scroll="false"
          sticky-headers
          :disabled="group.summayAsMatrix"
          :min-height="0"
        >
          <table
            class="detail-table w-full"
            :class="{
              bordered: group.summayAsMatrix,
              'min-w-full': group.summayAsMatrix,
            }"
          >
            <thead v-if="group.table.header">
              <tr v-for="headerRow in group.table.matrixHeader" :key="headerRow.key">
                <td
                  v-for="c in headerRow"
                  :key="c.key"
                  :colspan="c.colspan"
                  :rowspan="c.rowspan"
                  class="text-ellipsis"
                  :class="{
                    'text-center': group.summayAsMatrix,
                    'non-resizable': c.colspan || c.rowspan,
                  }"
                  :align="c.colspan || c.rowspan ? 'center' : undefined"
                >
                  {{ c.text }}
                </td>
              </tr>
              <tr v-for="headerRow in group.table.header" :key="headerRow.key">
                <td
                  v-for="columnKey in summaryHeaderColumns(group.table)"
                  :key="headerRow[columnKey].key"
                  :colspan="headerRow[columnKey].colspan"
                  :rowspan="headerRow[columnKey].rowspan"
                  class="text-ellipsis"
                  :class="{
                    sticky: true,
                    'non-resizable': headerRow[columnKey].colspan || headerRow[columnKey].rowspan,
                    'text-center': group.summayAsMatrix,
                  }"
                  :align="
                    headerRow[columnKey].colspan || headerRow[columnKey].rowspan
                      ? 'center'
                      : undefined
                  "
                >
                  {{ headerRow[columnKey].text }}
                </td>
              </tr>
            </thead>
            <tbody v-if="group.table.body">
              <tr v-for="(row, index) in group.table.body" :key="index">
                <td
                  v-for="columnKey in group.table.columns"
                  :key="columnKey"
                  class="text-ellipsis"
                  :class="{
                    'text-center': group.summayAsMatrix && !(row[columnKey] || {}).headerColumn,
                    'font-semibold header-column': (row[columnKey] || {}).headerColumn,
                  }"
                >
                  {{ row[columnKey].text }}
                </td>
              </tr>
            </tbody>
          </table>
        </ResizableTable>
      </div>
    </template>
    <div v-else>
      <FlotoNoData size="small" />
    </div>
  </div>
  <!-- tabular and matrix repot table -->
  <div v-else>
    <div v-if="data.body.length && data.header.length" class="flex flex-col flex-1">
      <ResizableTable
        :use-scroll="false"
        sticky-headers
        :disabled="reportType === 'matrix'"
        :min-height="0"
      >
        <table
          class="detail-table"
          :class="{
            'border-separate': reportType === 'tabular',
            bordered: reportType === 'matrix',
            'w-full': reportType !== 'matrix',
            'min-w-full': reportType === 'matrix',
            'matrix-table': reportType === 'matrix',
          }"
        >
          <thead v-if="data.header">
            <tr v-for="headerRow in data.matrixHeader" :key="headerRow.key">
              <td
                v-for="c in headerRow"
                :key="c.key"
                :colspan="c.colspan"
                :rowspan="c.rowspan"
                class="text-ellipsis"
                :class="{
                  'text-center': reportType === 'matrix',
                  'non-resizable': c.colspan || c.rowspan,
                }"
                :style="
                  reportType === 'tabular'
                    ? { width: '100px', minWidth: '100px' }
                    : reportType === 'matrix'
                      ? { minWidth: '100px' }
                      : {}
                "
                :align="c.colspan || c.rowspan ? 'center' : undefined"
              >
                {{ c.text }}
              </td>
            </tr>
            <tr v-for="headerRow in data.header" :key="headerRow.key">
              <td
                v-for="columnKey in headerColumns"
                :key="headerRow[columnKey].key"
                :colspan="headerRow[columnKey].colspan"
                :rowspan="headerRow[columnKey].rowspan"
                class="text-ellipsis"
                :class="{
                  'text-center': reportType === 'matrix',
                  sticky: reportType !== 'matrix',
                  'non-resizable': headerRow[columnKey].colspan || headerRow[columnKey].rowspan,
                }"
                :style="
                  reportType === 'tabular'
                    ? { width: '100px', minWidth: '100px' }
                    : reportType === 'matrix'
                      ? { minWidth: '100px' }
                      : {}
                "
                :align="
                  headerRow[columnKey].colspan || headerRow[columnKey].rowspan
                    ? 'center'
                    : undefined
                "
              >
                {{ headerRow[columnKey].text }}
              </td>
            </tr>
          </thead>
          <tbody v-if="data.body">
            <tr v-for="(row, index) in data.body" :key="index">
              <!-- group by column to show full with column -->
              <template v-if="row[Object.keys(row)[0]].tabularColumnGroupRow">
                <td
                  v-for="sectionRow in row"
                  :key="sectionRow.key"
                  :colspan="sectionRow.colspan"
                  class="text-ellipsis header-column sticky top-7.5"
                >
                  {{ sectionRow.text }}
                </td>
              </template>
              <template v-else>
                <!-- regular data column -->
                <td
                  v-for="columnKey in dataColumns"
                  :key="columnKey"
                  class="text-ellipsis"
                  :class="{
                    'text-center': reportType === 'matrix' && !(row[columnKey] || {}).headerColumn,
                    'font-semibold header-column': (row[columnKey] || {}).headerColumn,
                  }"
                >
                  {{ row[columnKey].text }}
                </td>
              </template>
            </tr>
          </tbody>
        </table>
      </ResizableTable>
      <div v-if="data.numberFunctionTables">
        <div v-for="(preview, index) in data.numberFunctionTables" :key="index">
          <h5>{{ preview.table.title }}</h5>
          <PreviewTable report-type="tabular" :data="preview" />
        </div>
      </div>
    </div>
    <FlotoNoData v-else-if="reportType === 'matrix'" />
  </div>
</template>

<script setup>
import ResizableTable from '@components/table/resizable-table.vue'
import { computed } from 'vue'

defineOptions({ name: 'PreviewTable' })

const props = defineProps({
  data: { type: Object, required: true },
  reportType: { type: String, required: true },
})

const headerColumns = computed(() => {
  const headerRow = (props.data.header || [])[0]
  return (props.data.columns || []).filter((c) => headerRow[c])
})

const dataColumns = computed(() => props.data.columns)

function getColspan(row, columnKey) {
  if (!row) {
    return undefined
  }
  if (row && row[columnKey]) {
    return row[columnKey].colspan
  }
  if (Object.keys(row) === 1) {
    return row[Object.keys(row)[0]].colspan
  }
  return undefined
}

function summaryHeaderColumns(table) {
  const headerRow = table.header[0]
  return table.columns.filter((c) => headerRow[c])
}
</script>
