<template>
  <div class="flex flex-col flex-1">
    <!-- Rows are all local, so one page must hold them: `paging=false` alone still
         shows "Load more" past the user's page size, and it re-appends every row. -->
    <FlotoCrudContainer
      ref="listRef"
      as-table
      :fetch-fn="fetchRows"
      :delete-fn="deleteRow"
      :columns="tableColumns"
      :paging="false"
      :per-page="10000"
      :scrollable="false"
      :show-no-data="true"
    >
      <template #add-controls>
        <div class="mb-4 flex items-center gap-3">
          <!-- Client-side filter over the record's own files, so MInput rather
               than FlotoSearchBar, which needs a search API behind it. -->
          <div class="w-[280px] max-w-full">
            <MInput v-model="searchQuery" :placeholder="`${t('search')}...`" allow-clear>
              <template #prefix>
                <MIcon name="lucide-search" size="md" class="text-detail-muted" />
              </template>
            </MInput>
          </div>

          <MDropdown
            :options="typeFilterOptions"
            :model-value="typeFilter"
            class="ml-auto"
            @change="handleTypeFilterChange"
          >
            <template #trigger>
              <!-- The button is inline-block, so the label/icon row aligns on a span. -->
              <MButton variant="neutral-lighter" :shadow="false">
                <span class="!flex items-center !gap-2">
                  <span>{{ activeTypeFilterLabel }}</span>
                  <MIcon name="filter" size="sm" />
                </span>
              </MButton>
            </template>
          </MDropdown>

          <MTooltip v-if="!disabled" placement="top">
            <template #trigger>
              <MButton
                variant="primary"
                shape="circle"
                :shadow="false"
                :aria-label="t('add_attachment')"
                @click="drawerOpen = true"
              >
                <MIcon name="lucide-plus" size="md" />
              </MButton>
            </template>
            {{ t('add_attachment') }}
          </MTooltip>
        </div>
      </template>

      <template #no-data>
        <DetailEmptyState
          icon="lucide-paperclip"
          :title="t('no_attachments_yet')"
          :subtitle="t('no_attachments_yet_subtitle')"
        />
      </template>

      <template #fileName="{ item }">
        <td class="text-ellipsis">
          <a
            :href="urlFor(item.file)"
            target="_blank"
            rel="noopener"
            class="inline-flex min-w-0 max-w-full items-center gap-2"
          >
            <MIcon name="lucide-paperclip" size="sm" class="shrink-0 text-detail-muted" />
            <span class="text-ellipsis">{{ item.file.realName }}</span>
          </a>
        </td>
      </template>
      <template #type="{ item }">
        <td>
          <DetailTagPill :label="item.typeLabel" :tone="item.tone" />
        </td>
      </template>
      <template #date="{ item }">
        <td class="text-ellipsis">{{ item.date ? datetime(item.date, false) : '---' }}</td>
      </template>
      <template #uploadedBy="{ item }">
        <td class="text-ellipsis">{{ item.file.uploadedBy || '---' }}</td>
      </template>
      <template #actions="{ item, remove }">
        <td>
          <span class="inline-flex items-center gap-1">
            <MTooltip placement="top">
              <template #trigger>
                <MButton
                  shape="circle"
                  variant="transparent"
                  :shadow="false"
                  :aria-label="tc('download')"
                  :disabled="isDownloading(item.file)"
                  @click="download(item.file)"
                >
                  <MIcon
                    :name="isDownloading(item.file) ? 'spinner' : 'download'"
                    :spin="isDownloading(item.file)"
                    size="md"
                  />
                </MButton>
              </template>
              {{ tc('download') }}
            </MTooltip>
            <FlotoDeleteBtn
              v-if="!disabled"
              only-icon
              size="lg"
              :message="t('confirm_remove_item', { item: item.file.realName })"
              @confirm="remove"
            />
          </span>
        </td>
      </template>
    </FlotoCrudContainer>

    <AttachmentDrawer
      v-if="!disabled"
      :open="drawerOpen"
      :resource="resource"
      :update-api="updateApi"
      :initial-type="typeFilter === 'all' ? 'license_file' : typeFilter"
      @update:open="drawerOpen = $event"
    />
  </div>
</template>

<script setup>
import { ref, computed, watch } from 'vue'
import { useI18n } from '@/composables/useI18n'
import datetime from '@/filters/datetime'
import { transformAttachment } from '@/data/attachment'
import { useAttachmentActions } from '@/components/attachments/useAttachmentActions'
import DetailTagPill from '@/components/detail-card/detail-tag-pill.vue'
import DetailEmptyState from '@/components/detail-empty-state/detail-empty-state.vue'
import AttachmentDrawer from './attachment-drawer.vue'
import { ATTACHMENT_TYPES, attachmentTypeById } from '../helpers/attachment-types'

defineOptions({ name: 'AttachmentTab' })

const props = defineProps({
  resource: { type: Object, required: true },
  updateApi: { type: Function, required: true },
  disabled: { type: Boolean, default: false },
})

const { t, tc } = useI18n()
const { urlFor, download, isDownloading } = useAttachmentActions()

const listRef = ref(null)
const searchQuery = ref('')
const typeFilter = ref('all')
const drawerOpen = ref(false)

const tableColumns = computed(() => [
  { key: 'fileName', name: t('file_name') },
  { key: 'type', name: t('type'), width: '160px' },
  { key: 'date', name: t('invoice_purchase_order_date'), width: '220px' },
  { key: 'uploadedBy', name: t('uploaded_by'), width: '190px' },
  { key: 'actions', name: tc('action', 2), width: '110px' },
])

const typeFilterOptions = computed(() => [
  { key: 'all', text: t('all') },
  ...ATTACHMENT_TYPES.map((type) => ({ key: type.id, text: t(type.labelKey) })),
])

const activeTypeFilterLabel = computed(
  () => (typeFilterOptions.value.find((o) => o.key === typeFilter.value) || {}).text
)

// MDropdown emits the whole option, not its key.
function handleTypeFilterChange(option) {
  typeFilter.value = option?.key || 'all'
}

// One row per file across the three typed slots. `index` identifies the file
// inside its slot: names repeat and refFileName can be absent.
const rows = computed(() =>
  ATTACHMENT_TYPES.flatMap((type) =>
    (props.resource[type.attachmentKey] || []).map((raw, index) => ({
      id: `${type.id}-${index}`,
      type: type.id,
      typeLabel: t(type.labelKey),
      tone: type.tone,
      index,
      file: transformAttachment(raw),
      date: type.dateKey ? props.resource[type.dateKey] : null,
    }))
  )
)

const visibleRows = computed(() => {
  const query = searchQuery.value.trim().toLowerCase()
  return rows.value.filter(
    (row) =>
      (typeFilter.value === 'all' || row.type === typeFilter.value) &&
      (!query || (row.file.realName || '').toLowerCase().includes(query))
  )
})

// The container owns the table; the rows are the record's own, so the "fetch"
// is local and the list refreshes whenever the filters or the record change.
function fetchRows() {
  return Promise.resolve({ items: visibleRows.value, total: visibleRows.value.length })
}

watch(visibleRows, () => listRef.value?.refresh())

function deleteRow(row) {
  const type = attachmentTypeById(row.type)
  const remaining = (props.resource[type.attachmentKey] || []).filter((_, i) => i !== row.index)
  return props.updateApi({ [type.attachmentKey]: remaining })
}
</script>
