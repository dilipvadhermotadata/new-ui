<template>
  <FlotoDrawer @show="handleShow">
    <template #trigger="{ open }">
      <div class="my-2">
        <MButton outline @click="open">
          {{ tc('select_column', 2) }}
        </MButton>
        <MButton
          v-if="columnValue.length"
          variant="error"
          class="mx-2"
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
      <MInput v-model="query" auto-focus class="search-box my-4" :placeholder="t('search')">
        <template #prefix>
          <MIcon name="search" />
        </template>
      </MInput>
      <FlotoScrollView>
        <MRow v-if="!reportContext.collapsibleColumnSelection" :gutter="0" class="pr-4">
          <ColumnSelectionList v-model="selectedColumns" :columns="columns" :query="query" />
        </MRow>
        <MRow v-else class="pr-4" :gutter="0">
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
                :header="`${tc(group)}`"
              >
                <ColumnSelectionList
                  v-model="selectedColumns"
                  :collapsible-column-selection="reportContext.collapsibleColumnSelection"
                  class="w-full -my-4"
                  :columns="c"
                  :all-columns="columns"
                  :query="query"
                />
              </MCollapsePanel>
            </MCollapse>
          </MCol>
        </MRow>
      </FlotoScrollView>
    </FlotoFixedView>
    <template #actions="{ hide }">
      <MButton id="done-btn" class="mx-1" @click="handleSelection(hide)">
        {{ t('done') }}
      </MButton>
      <MButton id="cancel-btn" variant="default" @click="hide">
        {{ t('cancel') }}
      </MButton>
    </template>
  </FlotoDrawer>
</template>

<script setup>
import { ref, computed, inject } from 'vue'
import { useI18n } from '@/composables/useI18n'
import GroupBy from 'lodash/groupBy'
import { searchList } from '@utils/arr'
import ColumnSelectionList from './column-selection-list.vue'

defineOptions({ name: 'TabularColumnSelector' })

const { t, tc } = useI18n()

const props = defineProps({
  columns: { type: Array, required: true },
  columnValue: { type: Array, required: true },
})

const emit = defineEmits(['selected', 'clear'])

// Inject reportContext from parent
const reportContext = inject('reportContext', {})

const selectedColumns = ref([])
const query = ref('')

const columnGroups = computed(() => {
  if (reportContext.collapsibleColumnSelection) {
    let col = props.columns
    if (query.value) {
      col = searchList(props.columns, query.value, 'text')
    }
    return GroupBy(col, 'groupName')
  }
  return {}
})

function handleShow() {
  selectedColumns.value = []
  query.value = ''
}

function handleSelection(hideFn) {
  const selectedColumnsData = props.columns.filter((c) => selectedColumns.value.indexOf(c.key) >= 0)
  emit('selected', selectedColumnsData)
  hideFn()
}
</script>
