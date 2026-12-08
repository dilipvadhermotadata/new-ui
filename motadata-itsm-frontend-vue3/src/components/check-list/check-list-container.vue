<template>
  <!-- A plain column, not MRow/MCol: Ant's row wraps, and a wrapped flex line
       sizes to its content, which defeats `scrollable`'s bounded scroll region. -->
  <div class="flex min-h-0 flex-1 flex-col" :class="showProgress ? 'pt-3' : 'px-4'">
    <div class="flex min-h-0 flex-1 flex-col">
      <!-- showProgress (New Detail UI): one card around progress, items and the add link. -->
      <div
        :class="
          showProgress
            ? 'rounded-[10px] border border-line bg-page-bg p-4'
            : 'flex min-h-0 flex-1 flex-col'
        "
      >
        <div v-if="showProgress" class="mb-3">
          <div class="flex items-center justify-between mb-2">
            <span class="flex items-center gap-2.5">
              <span
                class="inline-flex h-7 w-7 items-center justify-center rounded bg-secondary-green/10 text-secondary-green"
              >
                <MIcon name="lucide-square-check-big" size="md" />
              </span>
              <span class="text-base font-semibold text-detail">{{ tc('check_list') }}</span>
              <!-- Colour on the inner span: legacy .bg-neutral-lightest also sets a text colour. -->
              <span
                class="inline-flex items-center rounded-full bg-neutral-lightest px-1.5 text-caption font-semibold"
              >
                <span class="text-detail-secondary">{{ doneCount }}/{{ total }}</span>
              </span>
            </span>
            <span class="text-caption lowercase text-detail-faint">
              {{ t('percent_done', { percent: percentDone }) }}
            </span>
          </div>
          <ProgressViewer
            class="checklist-progress flex"
            :model-value="percentDone"
            type="line"
            :show-info="false"
            stroke-color="var(--secondary-green)"
            trail-color="var(--code-tag-background-color)"
            :size="6"
          />
        </div>
        <FlotoCrudContainer
          ref="crudContainer"
          :fetch-fn="getCheckLists"
          :per-page="10000"
          :scrollable="scrollable"
          :use-padding="false"
          :update-fn="updateFn"
          :delete-fn="removeFn"
          :create-fn="createFn"
          :as-table="false"
          :show-no-data="!showProgress"
        >
          <!-- The crud container renders #form above the list; showProgress wants
               the add row after it, so that row lives at the end of #list-items. -->
          <template v-slot:form="{ submit }">
            <template v-if="!showProgress">
              <CheckListForm
                v-if="!disabled"
                :resource="resource"
                :module-name="moduleName"
                @submit="submit"
              />
              <span v-else />
            </template>
          </template>
          <template #no-data>
            <DetailEmptyState
              icon="lucide-square-check-big"
              :title="t('no_check_list_yet')"
              :subtitle="t('no_check_list_yet_subtitle')"
            />
          </template>
          <template v-slot:list-items="{ items, update, remove, submit }">
            <!-- showProgress rows are flat, not hierarchy-item's bordered boxes. -->
            <div
              v-for="item in items"
              :key="item.id"
              :class="
                showProgress
                  ? '-mx-2 flex min-h-10 items-center rounded px-2 py-1.5 transition-colors not-first:mt-0.5 hover:bg-neutral-lightest'
                  : 'hierarchy-item flex items-center'
              "
            >
              <div
                :class="
                  showProgress
                    ? 'flex flex-1 items-center min-w-0'
                    : 'title-container flex flex-1 items-center min-w-0 mb-3 !mr-0 text-neutral with-bg'
                "
              >
                <CheckListItem
                  :resource="resource"
                  :disabled="disabled"
                  :status="item"
                  @update="update($event)"
                  @remove="handleRemoveCheckList(item, remove)"
                />
              </div>
            </div>
            <!-- Prototype's inline add row instead of CheckListForm's popover.
                 Same permission gate CheckListForm applies, same submit. -->
            <template v-if="showProgress && !disabled && canUpdateTask(resource.moduleName)">
              <div v-if="adding" class="flex items-center gap-2 mt-2">
                <MInput
                  v-model="newItemName"
                  auto-focus
                  class="flex-1"
                  :placeholder="t('name')"
                  @enter-key="submitNewItem(submit)"
                />
                <MButton :disabled="!newItemName.trim()" @click="submitNewItem(submit)">
                  {{ t('add') }}
                </MButton>
                <MButton variant="default" @click="cancelAdd">{{ t('cancel') }}</MButton>
              </div>
              <FlotoAnchorLink
                v-else
                class="mt-2 inline-flex items-center gap-1.5 self-start text-sm font-500 text-page-link"
                @click="adding = true"
              >
                <MIcon name="lucide-plus" size="md" />
                {{ t('add_check_list') }}
              </FlotoAnchorLink>
            </template>
          </template>
        </FlotoCrudContainer>
      </div>
    </div>
  </div>
</template>

<script setup>
import { ref, computed } from 'vue'
import { useI18n } from '@/composables/useI18n'
import { useTaskPermissions } from '@/composables/useTaskPermission'
import CheckListForm from './check-list-form.vue'
import {
  getCheckListApi,
  removeCheckListApi,
  updateCheckListApi,
  createCheckListApi,
} from './check-list-api'
import CheckListItem from './check-list-item.vue'
import DetailEmptyState from '@/components/detail-empty-state/detail-empty-state.vue'
import ProgressViewer from '@/components/numeric-slider/progress-viewer.vue'

defineOptions({ name: 'CheckListContainer' })

const props = defineProps({
  moduleName: { type: String, required: true },
  resource: { type: Object, required: true },
  disabled: { type: Boolean, default: false },
  resourceId: { type: Number, required: true },
  // Opt-in so every other consumer of this shared container keeps its
  // current look — only the callers that actually want the prototype's
  // "N/M · X% done" header turn it on.
  showProgress: { type: Boolean, default: false },
  // Drawer hosts: the list scrolls inside the crud container, under a fixed add row.
  scrollable: { type: Boolean, default: false },
})

const { t, tc } = useI18n()
const { canUpdateTask } = useTaskPermissions()
const crudContainer = ref(null)

const adding = ref(false)
const newItemName = ref('')

function cancelAdd() {
  adding.value = false
  newItemName.value = ''
}

// Same payload shape CheckListForm emits ({ name }), through the same submit.
function submitNewItem(submit) {
  const name = newItemName.value.trim()
  if (!name) return
  submit({ name })
  cancelAdd()
}
// Mirrors whatever getCheckLists last fetched — the same fetchFn instance
// FlotoCrudContainer re-invokes after every create/update/delete, so this
// stays in sync without a second, independent fetch.
const items = ref([])
const total = computed(() => items.value.length)
const doneCount = computed(() => items.value.filter((i) => i.checked).length)
const percentDone = computed(() =>
  total.value ? Math.round((doneCount.value / total.value) * 100) : 0
)

const handleRemoveCheckList = (item, removeFn) => {
  return removeFn(item)
}

const getCheckLists = (limit) => {
  return getCheckListApi(props.moduleName, props.resourceId, { limit }).then((data) => {
    items.value = data
    return { items: data }
  })
}

const createFn = (data) => {
  return createCheckListApi(props.moduleName, props.resourceId, data).then((created) => {
    items.value = [...items.value, created]
    return created
  })
}

const updateFn = (data) => {
  return updateCheckListApi(props.moduleName, props.resourceId, data).then((updated) => {
    items.value = items.value.map((i) => (i.id === updated.id ? updated : i))
    if ('default' in updated && updated.default === true) {
      return refresh()
    }
    return updated
  })
}

const removeFn = (status) => {
  return removeCheckListApi(props.moduleName, props.resourceId, status).then((result) => {
    items.value = items.value.filter((i) => i.id !== status.id)
    return result
  })
}

const refresh = () => {
  crudContainer.value.refresh()
}
</script>

<style scoped>
.checklist-progress :deep(.ant-progress-line) {
  margin: 0;
  line-height: 0;
}

.checklist-progress :deep(.ant-progress-inner) {
  display: block;
}
</style>
