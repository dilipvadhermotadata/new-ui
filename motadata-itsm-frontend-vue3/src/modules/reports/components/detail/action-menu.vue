<template>
  <FlotoActionMenuWrapper>
    <MDropdown ref="dropdownRef">
      <template #trigger>
        <MButton id="report-action-btn" variant="neutral-lighter" :shadow="false" shape="circle">
          <MIcon name="ellipsis-v" size="lg" />
        </MButton>
      </template>
      <template #menu>
        <!-- Same row markup as every other action menu: popover.less zeroes the
             icon's own margin inside a dropdown item, so the gap lives on the text. -->
        <MMenu class="action-menu p-1-5" :selectable="false">
          <MMenuItem id="duplicate-action-item" @click="hide">
            <FlotoLink
              :to="{
                name: 'reports.create',
                state: { selectedModule: report.moduleName, cloningId: report.id },
              }"
            >
              <MIcon name="copy-plus" class="action-menu-icon" />
              <span class="ml-1 action-menu-text">{{ t('duplicate') }}</span>
            </FlotoLink>
          </MMenuItem>
          <MMenuItem id="history-action-item" @click="openHistory">
            <div id="action-menu-child">
              <MIcon name="history" class="action-menu-icon" />
              <span class="ml-1 action-menu-text">{{ t('view_history') }}</span>
            </div>
          </MMenuItem>
          <MMenuItem v-if="report.canDelete" id="delete-action-item">
            <FlotoDeleteBtn
              :message="t('confirm_delete_item', { item: tc('report') })"
              @confirm="handleDelete"
            >
              <div id="action-menu-child">
                <MIcon name="trash-alt" class="action-menu-icon text-secondary-red" />
                <span class="ml-1 action-menu-text text-secondary-red">{{ t('delete') }}</span>
              </div>
            </FlotoDeleteBtn>
          </MMenuItem>
        </MMenu>
      </template>
    </MDropdown>

    <!-- Outside the dropdown: its overlay closes on the row click, which would take
         the drawer down with it. Hidden so the anchor earns no gap in the header row. -->
    <ReportHistoryDrawer
      ref="historyRef"
      class="hidden"
      :module-name="report.moduleName"
      :resource-id="report.id"
      :report-name="report.name"
    >
      <template #trigger><span /></template>
    </ReportHistoryDrawer>
  </FlotoActionMenuWrapper>
</template>

<script setup>
import { ref } from 'vue'
import { useI18n } from '@/composables/useI18n'
import ReportHistoryDrawer from '../report-history-drawer.vue'

defineOptions({ name: 'ReportDetailActionMenu' })

defineProps({
  report: { type: Object, required: true },
})

const emit = defineEmits(['delete'])

const { t, tc } = useI18n()

const dropdownRef = ref(null)
const historyRef = ref(null)

function hide() {
  dropdownRef.value && dropdownRef.value.hide && dropdownRef.value.hide()
}

function openHistory() {
  hide()
  historyRef.value?.open()
}

function handleDelete() {
  hide()
  emit('delete')
}
</script>
