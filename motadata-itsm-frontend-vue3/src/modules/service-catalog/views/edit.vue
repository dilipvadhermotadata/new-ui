<template>
  <FlotoContentLoader :loading="loading" skeleton="profile-form">
    <div ref="mainContainer" class="flex-1 flex flex-col">
      <ServiceCatalogForm
        v-if="defaultValue.id"
        :default-value="defaultValue"
        :processing="processing"
        :category="serviceCatalogCategories"
        @submit="handleUpdateServiceCatalog"
      >
        <MAffix :style="isDragging ? { pointerEvents: 'none' } : {}">
          <MTab v-model:activeKey="currentTab" class="affixed-tab !mx-2">
            <MTabPane key="user_form" :tab="t('service_catalog_form')" class="flex" />
            <MTabPane key="workflow" :tab="tc('workflow')" class="flex" />
            <MTabPane key="sla" :tab="tc('sla')" class="flex" />
            <MTabPane key="approval" :tab="tc('approval_workflow', 2)" class="flex" />
            <MTabPane key="task" :tab="tc('task', 2)" class="flex" />
            <MTabPane key="scenario" :tab="tc('scenario', 2)" class="flex" />
            <MTabPane key="request_model" :tab="t('service_model')" class="flex" />
            <MTabPane key="form_rules" :tab="tc('service_catalog_form_rule', 2)" class="flex" />
            <MTabPane key="email_notification" :tab="tc('email_notification', 2)" class="flex" />
            <MTabPane key="custom_rules" :tab="tc('custom_rules', 2)" class="flex" />
            <MTabPane key="print_template" :tab="t('print_template')" class="flex" />
          </MTab>
        </MAffix>
        <div class="min-h-[400px] flex flex-col flex-1 my-4">
          <UserForm v-if="currentTab === 'user_form'" :service="defaultValue" />
          <WorkflowList
            v-if="currentTab === 'workflow'"
            class="px-4"
            :add-route="getModuleRoute('service-catalog', 'create-workflow')"
            :parent-module="Constants.SERVICE_CATALOG"
            :parent-resource-id="defaultValue.id"
          />
          <SlaList
            v-if="currentTab === 'sla'"
            class="px-4"
            :add-route="getModuleRoute('service-catalog', 'create-sla')"
            :parent-module="Constants.SERVICE_CATALOG"
            :parent-resource-id="defaultValue.id"
          />
          <ApprovalList
            v-if="currentTab === 'approval'"
            class="px-4"
            :add-route="getModuleRoute('service-catalog', 'create-approval')"
            :parent-module="Constants.SERVICE_CATALOG"
            :parent-resource-id="defaultValue.id"
          />
          <TaskStages
            v-if="currentTab === 'task'"
            :parent-id="defaultValue.id"
            @start-dragging="isDragging = true"
            @stop-dragging="isDragging = false"
          />
          <ScenarioList
            v-if="currentTab === 'scenario'"
            class="px-4"
            :add-route="getModuleRoute('service-catalog', 'create-scenario')"
            :parent-module="Constants.SERVICE_CATALOG"
            :parent-resource-id="defaultValue.id"
          />
          <ChangeModelList
            v-if="currentTab === 'request_model'"
            class="px-4"
            :add-route="getModuleRoute('service-catalog', 'create-request-model')"
            :parent-module="Constants.SERVICE_CATALOG"
            :parent-resource-id="defaultValue.id"
          />
          <FormRulesList
            v-if="currentTab === 'form_rules'"
            class="px-4"
            :parent-module="Constants.SERVICE_CATALOG"
            :parent-resource-id="defaultValue.id"
          />
          <EmailNotificationList
            v-if="currentTab === 'email_notification'"
            :key="renderCount"
            ref="emailNotificationRef"
            class="px-4"
            :parent-module="Constants.SERVICE_CATALOG"
            :parent-resource-id="defaultValue.id"
            support-delete
            @delete-notification="handleNotificationDelete"
          >
            <template #add-controls="{ emailNotifications }">
              <ServiceCatalogEmailNotificationDrawer
                v-if="currentTab === 'email_notification'"
                class="mb-2"
                :parent-resource-id="defaultValue.id"
                :email-notifications="emailNotifications"
                @refresh="handleRefreshEmailNotification"
              />
            </template>
          </EmailNotificationList>
          <ServiceCatalogCutomRules
            v-if="currentTab === 'custom_rules'"
            class="px-4"
            :custom-rule-enable="defaultValue.customRuleEnable"
            :parent-module="Constants.SERVICE_CATALOG"
            :parent-resource-id="defaultValue.id"
            @change="
              (change) =>
                handleUpdateServiceCatalog({ ...defaultValue, customRuleEnable: change }, false)
            "
          />
          <PrintTemplateList
            v-if="currentTab === 'print_template'"
            is-service-catalog-module
            :parent-resource-id="defaultValue.id"
            :add-route="
              getModuleRoute('service-catalog', 'create-print-template', {
                query: {
                  type: Constants.SERVICE_CATALOG,
                },
              })
            "
          />
        </div>
      </ServiceCatalogForm>
    </div>
  </FlotoContentLoader>
</template>

<script setup>
import { ref, computed } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { useI18n } from '@/composables/useI18n'
import Constants from '@/constants'
import { useModules } from '@/composables/useModules'
import { useCategoryComputed } from '@/state/category/helpers'
import WorkflowList from '@modules/advanced-workflow/views/list.vue'
import SlaList from '@modules/sla/views/list.vue'
import ApprovalList from '@modules/approval/views/list.vue'
import ScenarioList from '@modules/scenario/views/list.vue'
import ChangeModelList from '@modules/change-model/views/list.vue'
import FormRulesList from '@modules/form-rules/views/list.vue'
import EmailNotificationList from '@modules/email-notification/views/list.vue'
import ServiceCatalogEmailNotificationDrawer from '../components/service-catalog-email-notification-drawer.vue'
import ServiceCatalogForm from '../components/service-catalog-form.vue'
import ServiceCatalogCutomRules from '../components/service-catalog-custom-rules.vue'
import UserForm from '../components/user-form.vue'
import TaskStages from '../components/task-stages.vue'
import PrintTemplateList from '@modules/print-template/views/print-template-list.vue'
import { updateServiceCatalogApi, getServiceCatalogApi } from '../service-catalog-api'

defineOptions({ name: 'EditServiceCatalog' })

const route = useRoute()
const router = useRouter()
const { t, tc } = useI18n()
const { getModuleRoute } = useModules()
const { getCategoriesByModule } = useCategoryComputed()

const mainContainer = ref(null)
const emailNotificationRef = ref(null)
const defaultValue = ref({})
const currentTab = ref(route.query.tabName || route.query.activeTab || 'user_form')
const processing = ref(false)
const loading = ref(true)
const isDragging = ref(false)
const renderCount = ref(1)

const serviceCatalogCategories = computed(() => {
  return getCategoriesByModule.value('service_catalog')
})

const selectedCategory = computed(() => {
  if (defaultValue.value.categoryId) {
    return (
      serviceCatalogCategories.value.find((c) => c.id === defaultValue.value.categoryId) ||
      undefined
    )
  }
  return undefined
})

// created() equivalent
getServiceCatalogApi(route.params.id).then(
  (data) => {
    defaultValue.value = data
    loading.value = false
  },
  () => router.replace({ name: '404' })
)

function handleNotificationDelete() {
  renderCount.value++
}

function handleUpdateServiceCatalog(data, redirectToList = true) {
  processing.value = true
  updateServiceCatalogApi(data)
    .then((responseData) => {
      processing.value = false
      defaultValue.value = responseData
      if (redirectToList) {
        const category = selectedCategory.value
        router.push(getModuleRoute('service-catalog', '', category ? { params: { category } } : {}))
      }
    })
    .finally(() => (processing.value = false))
}

function handleRefreshEmailNotification() {
  emailNotificationRef.value?.refresh()
}
</script>
