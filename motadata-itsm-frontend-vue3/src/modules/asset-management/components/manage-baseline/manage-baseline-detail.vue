<template>
  <FlotoContentLoader
    class="h-full"
    :loading="loading"
    skeleton="detail-v2"
    :skeleton-props="{ description: true }"
  >
    <DetailV2
      v-if="baseline.id"
      :resource="baseline"
      :module-name="moduleName"
      :disabled="disabled"
      :update-api="update"
      :allowed-tabs="allowedTabs"
      :active-tab-key="activeTabKey"
      :tab-component="tabComponent"
      :tab-component-props="tabComponentProps"
      :tab-render-key="tabsRerenderCount"
      v-bind="{ ...attrs }"
      @update:active-tab-key="activeTabKey = $event"
      @refresh="refreshBaseline"
    >
      <template #before-title>
        <FlotoBackButton
          :to="backLink || getModuleRoute('asset-management', 'manage-baseline')"
          class="text-neutral-light mr-2 mt-1"
        />
      </template>
      <template #actions>
        <slot name="actions">
          <slot name="action-before" />
          <MTooltip>
            <template #trigger>
              <MButton
                shape="circle"
                variant="neutral-lighter"
                :shadow="false"
                :aria-label="t('refresh')"
                @click="refreshBaseline([activeTabKey], true)"
              >
                <MIcon name="sync" size="md" />
              </MButton>
            </template>
            {{ t('refresh') }}
          </MTooltip>
          <MButton
            v-if="baseline.status === 'draft'"
            id="publish-btn"
            @click="handlePublishBaseline"
          >
            {{ t('publish_baseline') }}
          </MButton>
          <MButton
            v-if="baseline.status === 'published' && baseline.enableAutomation"
            id="run-auto-assignment-btn"
            @click="handleRunAutoAssignmentProcess"
          >
            {{ tc('run_auto_assignment_process') }}
          </MButton>
          <slot name="action-after" />
        </slot>
      </template>
      <!-- A host's default slot still replaces the whole tab region, as on the legacy page. -->
      <template v-if="$slots.default" #tabs="tabsSlot">
        <slot :ticket="baseline" v-bind="tabsSlot" />
      </template>
    </DetailV2>
    <ConfirmPublishBaselineModal
      v-if="showConfirmPublishBasementModal"
      :baseline="baseline"
      @confirm="(update($event, true), (showConfirmPublishBasementModal = false))"
      @hide="showConfirmPublishBasementModal = false"
    >
      <template #message>
        {{ __t('you_want_to_publish_baseline') }}
      </template>
    </ConfirmPublishBaselineModal>
  </FlotoContentLoader>
</template>

<script setup>
import { ref, computed, watch, markRaw, useAttrs } from 'vue'
import { useRouter } from 'vue-router'
import { useI18n } from '@/composables/useI18n'
import { useModules } from '@/composables/useModules'
import Constants from '@/constants'
import {
  getBaselineApi,
  updateManageBaselineApi,
  runAutoAssignmentProcessApi,
} from '../../api/manage-baseline-api'
import ConfirmPublishBaselineModal from './confirm-publish-baseline-modal.vue'
import DetailV2 from './baseline-detail/detail-v2.vue'
import BaselineAutoAssignmentTab from './baseline-detail/baseline-tabs/auto-assignment-tab.vue'
import AttributeTableRow from './baseline-detail/attribute-table-row.vue'

defineOptions({ name: 'ManageBaselineDetail', inheritAttrs: false })

const { t, tc, __t } = useI18n()
const { getModuleRoute } = useModules()
const router = useRouter()
const attrs = useAttrs()

const props = defineProps({
  resourceId: { type: [String, Number], required: true },
  disabled: { type: Boolean, default: false },
  backLink: { type: Object, default: undefined },
})

defineEmits(['delete'])

const moduleName = Constants.BASELINE

const allowedTabs = ref([])
const activeTabKey = ref('baselineAttributeTab')
const tabsRerenderCount = ref(1)
const baseline = ref({})
const loading = ref(true)
const showConfirmPublishBasementModal = ref(false)

const tabComponent = computed(() => {
  return (allowedTabs.value.find((tab) => tab.id === activeTabKey.value) || {}).component
})

const tabComponentProps = computed(() => {
  return (allowedTabs.value.find((tab) => tab.id === activeTabKey.value) || {}).componentProps || {}
})

// Both tabs are read-only views of the record; the shell hands them the live resource.
const setTabs = () => {
  const tabs = [
    {
      id: 'baselineAttributeTab',
      key: 'attribute',
      name: tc('attribute'),
      component: markRaw(AttributeTableRow),
      componentProps: { disabled: true },
    },
    {
      id: 'baselineAutoAssignmentTab',
      key: 'auto-assignment',
      name: tc('auto_assignment'),
      component: markRaw(BaselineAutoAssignmentTab),
      componentProps: { disabled: true },
    },
  ]
  allowedTabs.value = Object.freeze(tabs)
}

const update = (change, forceUpdate = false) => {
  if (Object.keys(change).length) {
    if (forceUpdate !== true && 'status' in change && change.status === 'published') {
      showConfirmPublishBasementModal.value = true
      return Promise.resolve()
    }
    return updateManageBaselineApi({
      id: baseline.value.id,
      ...change,
    }).then((data) => {
      baseline.value = { ...baseline.value, ...data }
      return data
    })
  }
  return refreshBaseline()
}

const handlePublishBaseline = () => {
  update({ ...baseline.value, status: 'published' })
}

const handleRunAutoAssignmentProcess = () => {
  runAutoAssignmentProcessApi(baseline.value.id)
}

const refreshBaseline = (reRenderTabs = undefined, showLoader = false) => {
  if (showLoader) loading.value = true
  return getBaselineApi(props.resourceId)
    .then((data) => {
      baseline.value = data
      if (reRenderTabs && reRenderTabs.indexOf(activeTabKey.value) >= 0) {
        tabsRerenderCount.value = tabsRerenderCount.value + 1
      }
      return data
    })
    .finally(() => {
      if (showLoader) loading.value = false
    })
}

const getBaseline = () => {
  loading.value = true
  baseline.value = {}
  return getBaselineApi(props.resourceId)
    .then((data) => {
      loading.value = false
      baseline.value = data
      setTabs()
      return data
    })
    .catch(() => {
      loading.value = false
      router.replace(getModuleRoute('asset-management', 'manage-baseline'))
    })
}

watch(
  () => props.resourceId,
  () => {
    getBaseline()
  },
  { immediate: true }
)
</script>
