<template>
  <OverviewLayout :sections="sections">
    <!-- Both cards are the shared section card; mb-0! because the layout
         already spaces its sections. -->
    <template #managedSoftware>
      <DetailCard
        variant="section"
        icon="app-window"
        :title="tc('managed_software', 2)"
        class="mb-0!"
      >
        <template #header-actions>
          <span class="detail-label">{{
            tc('software_count', managedCount, { count: managedCount })
          }}</span>
        </template>
        <ManagedAssets v-if="managedCount" bare :managed-assets="resource.softwareAssetIds" />
        <div v-else class="overview-empty">{{ NO_VALUE }}</div>
      </DetailCard>
    </template>
    <template #licenseInfo>
      <DetailCard
        variant="section"
        icon="lucide-file-text"
        :title="t('license_info')"
        class="mb-0!"
      >
        <template v-if="!disabled" #header-actions>
          <MTooltip placement="top">
            <template #trigger>
              <MButton
                v-show="!licenseInfoRef?.isEditing"
                shape="circle"
                variant="transparent"
                size="small"
                :shadow="false"
                :aria-label="t('edit')"
                @click="licenseInfoRef?.startEditing()"
              >
                <MIcon name="lucide-square-pen" size="md" />
              </MButton>
            </template>
            {{ t('edit') }}
          </MTooltip>
        </template>
        <!-- The legacy License Info tab, edit form included, rendered inline. -->
        <LicenseInfoTab
          ref="licenseInfoRef"
          flat
          :resource="resource"
          :update-api="updateApi"
          :license-type="licenseType"
          :disabled="disabled"
        />
      </DetailCard>
    </template>
  </OverviewLayout>
</template>

<script setup>
import { ref, computed } from 'vue'
import { useI18n } from '@/composables/useI18n'
import DetailCard from '@/components/detail-card/detail-card.vue'
import OverviewLayout from '@components/overview/overview-layout.vue'
import { NO_VALUE } from '@components/overview/overview-helpers'
import ManagedAssets from '../detail/managed-assets.vue'
import LicenseInfoTab from '../license-info/license-info-tab.vue'

defineOptions({ name: 'SoftwareLicenseOverview' })

const props = defineProps({
  resourceId: { type: Number, required: true },
  moduleName: { type: String, required: true },
  resource: { type: Object, required: true },
  disabled: { type: Boolean, default: false },
  updateApi: { type: Function, required: true },
  licenseType: { type: Object, default: () => ({}) },
})

const { t, tc } = useI18n()

const licenseInfoRef = ref(null)

const managedCount = computed(() => (props.resource.softwareAssetIds || []).length)

const sections = computed(() =>
  [
    { type: 'slot', id: 'managedSoftware' },
    { type: 'slot', id: 'licenseInfo' },
  ].filter(Boolean)
)
</script>
