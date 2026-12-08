<template>
  <AdminPage remove-scroll>
    <MTab v-model:activeKey="currentTab" position="left" class="!px-4 flex-tab admin-hide-tabnav">
      <MTabPane key="leave_type" :tab="tc('leave_type')" class="flex flex-col h-full">
        <FlotoScrollView :key="currentTab" class="h-full">
          <LeaveTypeList v-if="currentTab === 'leave_type'" class="h-full" />
        </FlotoScrollView>
      </MTabPane>
      <MTabPane
        key="leave_configuration"
        :tab="tc('leave_type_configuration')"
        class="flex flex-col h-full"
      >
        <TenatPrefrencesForm
          v-if="currentTab === 'leave_configuration'"
          type="leave_configuration"
          :available-fields="['enableAssignmentRule', 'thresholdLeaveBalance']"
        />
      </MTabPane>
    </MTab>
  </AdminPage>
</template>

<script setup>
import { ref, watch } from 'vue'
import { useRoute } from 'vue-router'
import { useI18n } from '@/composables/useI18n'
import TenatPrefrencesForm from '../../components/tenant-preferences-form.vue'
import LeaveTypeList from './leave-type-list.vue'

defineOptions({ name: 'LeaveManagementView' })

const { tc } = useI18n()

const route = useRoute()

const currentTab = ref(route.query.tab || 'leave_type')
watch(
  () => route.query.tab,
  (tab) => {
    if (tab) currentTab.value = tab
  }
)
</script>
