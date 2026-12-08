<template>
  <div>
    <FlotoCrudContainer
      ref="listRef"
      prepend-new-item
      item-key="id"
      :scrollable="false"
      :fetch-fn="getSummaryBaselines"
      :delete-fn="deleteSummaryBaselines"
      :create-fn="addSummaryBaselines"
      :update-fn="updateSummaryBaselines"
      :show-no-data="false"
      @form-hide="resetSelection"
    >
      <!-- Only one baseline can exist per asset, so once the card is there the
           add row has nothing left to do; until then the empty state carries it.
           `items` is also empty mid-fetch, hence the loading guard. -->
      <template v-slot:add-controls="{ items, create, loading }">
        <div
          v-if="!loading && !items.length"
          class="baseline-empty flex flex-col items-center justify-center rounded-[14px] border border-dashed border-[var(--detail-border)] bg-[var(--detail-surface)] py-10 text-center"
        >
          <span
            class="baseline-empty-icon mb-3 inline-flex h-11 w-11 items-center justify-center rounded-full bg-[var(--detail-tag-neutral-bg)] text-detail-faint"
          >
            <MIcon name="history" size="lg" />
          </span>
          <div class="baseline-empty-title text-body font-500 text-detail">
            {{ t('no_baseline_yet') }}
          </div>
          <div class="baseline-empty-hint mt-1 mb-4 text-sm text-detail-faint">
            {{ t('no_baseline_yet_hint') }}
          </div>
          <MButton v-if="!disabled" variant="outline" @click="create">
            <MIcon name="lucide-plus" size="sm" />
            <span>{{ t('add_baseline') }}</span>
          </MButton>
        </div>
      </template>
      <!-- One baseline per asset, so the wait reads as that one card. -->
      <template #waiting>
        <div class="w-3/5 min-w-0">
          <FlotoCardSkeleton class="p-0!" :card-count="1" :col-size="12" />
        </div>
      </template>
      <template v-slot:form-header="{ item }">
        {{ tc(item.id ? 'change_baseline' : 'add_baseline') }}
      </template>
      <template v-slot:form-items="{ item }">
        <AddBaselineForm
          :resource="resource"
          :baseline-data="item"
          @selection-change="selectionChange"
        />
      </template>
      <template v-slot:form-actions="{ submit, cancel, item }">
        <MButton
          id="update-add-btn"
          :disabled="selectedItems.length === 0 || selectedItems.length > 1"
          @click="submit"
        >
          {{ t(item.id ? 'update' : 'add') }}
        </MButton>
        <MButton id="cancel-btn" variant="default" @click="cancel">
          {{ t('cancel') }}
        </MButton>
      </template>
      <template v-slot:list-items="{ items, edit, remove }">
        <div v-for="item in items" :key="item.id" class="baseline-card-wrapper w-3/5 min-w-0">
          <div
            class="baseline-card rounded-[12px] border border-[var(--detail-border)] bg-[var(--page-background-color)] p-5"
          >
            <div class="flex items-start justify-between gap-3">
              <div class="min-w-0">
                <div class="flex items-center flex-wrap">
                  <span class="resource-name-pill">{{ item.name }}</span>
                  <span class="baseline-card-title text-title font-semibold text-regular">{{
                    item.displayName
                  }}</span>
                </div>
                <div class="baseline-card-meta mt-2 flex flex-wrap gap-x-6 gap-y-1.5">
                  <div class="flex items-center gap-1">
                    <span
                      class="baseline-card-meta-label text-sm whitespace-nowrap text-neutral-regular"
                      >{{ tc('created_on') }}:</span
                    >
                    <span class="baseline-card-meta-value text-sm whitespace-nowrap text-regular">
                      {{ item.createdTime ? datetime(item.createdTime) : '---' }}
                    </span>
                  </div>
                  <div class="flex items-center gap-1">
                    <span
                      class="baseline-card-meta-label text-sm whitespace-nowrap text-neutral-regular"
                      >{{ tc('created_by') }}:</span
                    >
                    <span class="baseline-card-meta-value text-sm whitespace-nowrap text-regular">
                      <FlotoUserDrawer :user-id="item.createdById" disabled />
                    </span>
                  </div>
                </div>
              </div>

              <div class="baseline-card-actions flex shrink-0 items-center gap-1">
                <BaselineListAttributeDrawer :attributes="item.rules">
                  <MTooltip>
                    <template v-slot:trigger>
                      <span class="baseline-card-action">
                        <MIcon name="eye" size="lg" />
                      </span>
                    </template>
                    {{ t('view') }}
                  </MTooltip>
                </BaselineListAttributeDrawer>
                <MTooltip>
                  <template v-slot:trigger>
                    <MButton
                      variant="transparent"
                      :shadow="false"
                      class="baseline-card-action"
                      @click="emit('navigate-tab', 'history', { historyType: 'baseline_history' })"
                    >
                      <MIcon name="lucide-history" size="lg" />
                    </MButton>
                  </template>
                  {{ t('baseline_history') }}
                </MTooltip>
                <MTooltip v-if="!disabled">
                  <template v-slot:trigger>
                    <MButton
                      variant="transparent"
                      :shadow="false"
                      class="baseline-card-action"
                      @click="edit(item)"
                    >
                      <MIcon name="exchange" size="lg" />
                    </MButton>
                  </template>
                  {{ tc('change_baseline') }}
                </MTooltip>
                <FlotoDeleteBtn
                  v-if="!disabled"
                  only-icon
                  size="lg"
                  :message="t('confirm_delete_item', { item: tc('baseline') })"
                  @confirm="remove(item)"
                />
              </div>
            </div>
          </div>
        </div>
      </template>
    </FlotoCrudContainer>
  </div>
</template>
<script setup>
import { ref } from 'vue'
import { useI18n } from '@/composables/useI18n'
import datetime from '@/filters/datetime'
import Bus from '@utils/emitter'
import {
  checkSummaryBaselineRelationExistApi,
  getSummaryBaselineApi,
  deleteSummaryBaselinesApi,
  createSummaryBaselinesApi,
  updateSummaryBaselinesApi,
} from '../../../asset-api'
import AddBaselineForm from './add-baseline-form.vue'
import BaselineListAttributeDrawer from './baseline-list-attribute-drawer.vue'

defineOptions({ name: 'BaselineList' })

const props = defineProps({
  resourceId: { type: Number, required: true },
  resource: { type: Object, required: true },
  disabled: { type: Boolean, default: false },
})

const emit = defineEmits(['refresh', 'navigate-tab'])
const { t, tc } = useI18n()

const listRef = ref(null)
const selectedItems = ref([])
const baselineData = ref({})

function refresh() {
  listRef.value?.refresh()
}

function selectionChange(items) {
  selectedItems.value = items
}

// The picker remounts empty on every open, so a selection left from a cancelled form must not survive.
function resetSelection() {
  selectedItems.value = []
}

function checkExist() {
  return checkSummaryBaselineRelationExistApi(props.resourceId)
}

function getSummaryBaselines(limit, offset) {
  return checkSummaryBaselineRelationExistApi(props.resourceId).then((data) => {
    if (data === true) {
      return getSummaryBaselineApi(props.resourceId).then((baseline) => {
        baselineData.value = baseline.items
        Bus.emit('asset:run-variance-detection', !!baseline.items.length)
        return baseline
      })
    } else {
      return Promise.resolve({ items: [], total: 0 })
    }
  })
}

function deleteSummaryBaselines({ id }) {
  return deleteSummaryBaselinesApi(props.resourceId).then((data) => {
    refresh()
    emit('refresh')
    Bus.emit('asset:run-variance-detection', false)
    return data
  })
}

function addSummaryBaselines(data) {
  const baselineId = selectedItems.value.map((i) => i.id)
  return createSummaryBaselinesApi(props.resourceId, baselineId).then((data) => {
    refresh()
    emit('refresh')
    return data
  })
}

function updateSummaryBaselines(data) {
  const baselineId = selectedItems.value.map((i) => i.id)
  return updateSummaryBaselinesApi(props.resourceId, baselineId).then((data) => {
    refresh()
    emit('refresh')
    return data
  })
}
</script>

<style scoped>
/* The eye trigger is a plain span (its drawer wrapper is the clickable <a>),
   the change button is an MButton root, and the delete button comes from
   FlotoDeleteBtn — size all three the same so the row reads evenly. */
.baseline-card-action,
.baseline-card-actions :deep(.ant-btn) {
  display: flex;
  align-items: center;
  justify-content: center;
  width: 32px !important;
  height: 32px !important;
  padding: 0;
  cursor: pointer;
  background: transparent !important;
  border: none !important;
  border-radius: 4px;
  box-shadow: none;
}

/* Colour only the eye/change pair — FlotoDeleteBtn keeps its own danger red. */
.baseline-card-action {
  color: var(--neutral-light) !important;
}

.baseline-card-action:hover,
.baseline-card-actions :deep(.ant-btn:hover) {
  background: var(--neutral-lightest) !important;
}

.baseline-card-action:hover {
  color: var(--primary-alt) !important;
}
</style>
