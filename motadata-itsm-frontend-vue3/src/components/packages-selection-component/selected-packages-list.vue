<template>
  <div>
    <div v-if="selectedItemIds.length">
      <div class="p-3 flex items-center bulk-action-header">
        <MTooltip>
          <template #trigger>
            <FlotoAnchorLink
              :aria-label="`${t('unselect_all')}`"
              class="mr-2"
              @click="toggleSelectAll(false)"
            >
              <MIcon name="minus-square" size="lg" />
            </FlotoAnchorLink>
          </template>
          {{ t('unselect_all') }}
        </MTooltip>
        <BulkActions
          v-bind="attrs"
          mode="deployment"
          :module-name="moduleName"
          :selected-item-ids="selectedItemIds"
          :toggle-select-all="toggleSelectAll"
          :refresh-list="(e) => e"
        />
      </div>
    </div>
    <div class="flex flex-1 flex-col min-h-0">
      <MRow
        :class="[
          'flex-1 flex-no-wrap min-h-0',
          scrollable ? 'overflow-x-auto overflow-y-hidden' : 'overflow-hidden',
        ]"
        :gutter="0"
      >
        <MCol class="min-w-0">
          <div>
            <div class="flex flex-1 flex-col">
              <ResizableTable
                style="line-height: undet"
                sticky-headers
                :use-scroll="false"
                :min-height="0"
                :selectable="selectable"
                @resize-done="(e) => (columnWidths = e)"
              >
                <table class="item-list-table w-full">
                  <thead v-if="!selectedItemIds.length">
                    <tr>
                      <td class="checkbox sticky">
                        <MCheckbox
                          v-if="items.length > 0"
                          :checked="selectedItemIds.length === items.length && items.length > 0"
                          @change="toggleSelectAll"
                        />
                      </td>
                      <td
                        v-for="(column, index) in columns"
                        :key="column.key"
                        class="sticky"
                        :class="column.class"
                        :style="columnStyle(column, index)"
                        :data-initial-width="column.width"
                        :align="column.align"
                      >
                        <div class="flex items-center">
                          <span class="min-w-0 flex-1 text-ellipsis">{{ column.name }}</span>
                        </div>
                      </td>
                    </tr>
                  </thead>
                  <tbody v-if="itemToDisplay.length">
                    <tr v-for="item in itemToDisplay" :key="item.id">
                      <td class="checkbox">
                        <MCheckbox
                          :checked="selectedItemIds.indexOf(item.id) >= 0"
                          @change="() => toggleSelectItem(item)"
                        />
                      </td>
                      <td class="text-ellipsis">{{ item.name }}</td>
                      <td class="text-ellipsis">{{ item.displayName }}</td>
                      <td class="text-ellipsis">
                        {{
                          item.osArchitecture
                            ? (
                                architectureOptionsLocal.find(
                                  (o) => o.key === item.osArchitecture
                                ) || {}
                              ).text
                            : '---'
                        }}
                      </td>
                      <td class="text-ellipsis">
                        {{
                          item.fileType
                            ? (
                                packageFileTypeOptionsLocal.find(
                                  (o) => o.value === item.fileType
                                ) || {}
                              ).text
                            : '---'
                        }}
                      </td>
                      <td>
                        <FlotoDropdownPicker
                          :as-input="false"
                          :model-value="item.userType"
                          :options="userTypeOptionsLocal"
                          @update:model-value="(val) => emit('change', { ...item, userType: val })"
                        />
                      </td>
                      <td>
                        <FlotoDeleteBtn
                          only-icon
                          size="lg"
                          :message="
                            t('confirm_delete_item', { item: `${tc('application_package')}` })
                          "
                          @confirm="() => emit('remove', item)"
                        />
                      </td>
                    </tr>
                  </tbody>
                </table>
              </ResizableTable>
            </div>
          </div>
        </MCol>
      </MRow>
    </div>
  </div>
</template>

<script setup>
import Pick from 'lodash/pick'
import { ref, computed, useAttrs } from 'vue'
import ResizableTable from '@/components/table/resizable-table.vue'
import { architectureOptions } from '@/modules/computer/helpers/options-map'
import { packageFileTypeOptions, userTypeOptions } from '@/modules/packages/helpers/option-map'
import BulkActions from '@/modules/patch/components/bulk-actions.vue'
import Constants from '@/constants'
import { useI18n } from '@/composables/useI18n'

defineOptions({ name: 'SelectedPackagesList', inheritAttrs: false })

const props = defineProps({
  items: { type: Array, default: () => [] },
  packages: { type: Array, default: () => [] },
  selectable: { type: Boolean, default: false },
  // Enable horizontal scroll for the wide table. Off by default so existing consumers
  // (e.g. remote-deployment) keep the original clipped layout; the workflow deploy-package
  // usage opts in.
  scrollable: { type: Boolean, default: false },
})

const emit = defineEmits(['change', 'remove', 'selection-change'])
const attrs = useAttrs()
const { t, tc } = useI18n()

const moduleName = Constants.PACKAGES
const architectureOptionsLocal = architectureOptions()
const packageFileTypeOptionsLocal = packageFileTypeOptions()
const userTypeOptionsLocal = userTypeOptions()

const columns = [
  { name: `${t('packages_id')}`, key: 'name' },
  { name: `${tc('name')}`, key: 'displayName' },
  { name: `${tc('architecture')}`, key: 'osArchitecture' },
  { name: `${t('packages_type')}`, key: 'fileType' },
  { name: `${t('user_type')}`, key: 'userType' },
  { name: `${tc('action')}`, key: 'action', width: '100px' },
]

const selectedItemIds = ref([])
const columnWidths = ref([])

const itemToDisplay = computed(() =>
  props.items.map((i) => ({
    ...i,
    ...(props.packages || []).find((p) => p.id === i.configId),
  }))
)

function toggleSelectAll(selectValue) {
  if (selectValue) {
    selectedItemIds.value = props.items.map(({ configId }) => configId)
  } else {
    selectedItemIds.value = []
  }
  requestAnimationFrame(() => {
    emit(
      'selection-change',
      selectedItemIds.value.map((id) => props.items.find((i) => i.id === id))
    )
  })
}

function toggleSelectItem(item) {
  const itemId = item.id
  const index = selectedItemIds.value.indexOf(itemId)
  if (index !== -1) {
    selectedItemIds.value = selectedItemIds.value.filter((x) => x !== itemId)
  } else {
    selectedItemIds.value = [...selectedItemIds.value, itemId]
  }
}

function getFieldValue(item, key) {
  return (props.packages.find((o) => o.id === item.configId) || {})[key]
}

function columnStyle(column, index) {
  return {
    width: `${(columnWidths.value || [])[index]}px`,
    ...Pick(column, ['minWidth']),
  }
}
</script>
