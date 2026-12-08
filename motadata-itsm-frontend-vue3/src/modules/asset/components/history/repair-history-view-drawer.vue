<template>
  <FlotoDrawer width="55%" :open="show" class="flex" @hide="handleDrawerHide">
    <template v-slot:title> {{ tc('repair_history') }} </template>
    <MRow v-if="history" :gutter="0">
      <MCol :lg="12" :sm="12" auto-size>
        <MRow :gutter="0">
          <MCol :size="12" class="pl-2">
            <h5>{{ __tc('send_to_repair_details', 2) }}</h5>
            <MDivider class="mt-0" />
          </MCol>
          <MCol :size="6" class="pl-2">
            <FlotoFormItemReadOnly :label="tc('requester')">
              <FlotoRequesterPicker :model-value="history.requesterId" disabled placeholder="---" />
            </FlotoFormItemReadOnly>
          </MCol>
          <MCol :size="6" class="pl-2">
            <FlotoFormItemReadOnly :label="`${tc('reference_number')}`">
              {{ history.referenceNumber ? history.referenceNumber : '---' }}
            </FlotoFormItemReadOnly>
          </MCol>
          <MCol :size="6" class="pl-2">
            <FlotoFormItemReadOnly :label="tc('vendor')">
              <VendorPicker
                disabled
                :model-value="history.vendorId"
                placeholder="---"
                :as-input="false"
              />
            </FlotoFormItemReadOnly>
          </MCol>
          <MCol :size="6" class="pl-2">
            <FlotoFormItemReadOnly :label="`${tc('vendor_phone')}`">
              {{ history.contectNo ? history.contectNo : '---' }}
            </FlotoFormItemReadOnly>
          </MCol>
          <MCol :size="6" class="pl-2">
            <FlotoFormItemReadOnly :label="`${tc('vendor_email')}`">
              {{ history.vendorEmail ? history.vendorEmail : '---' }}
            </FlotoFormItemReadOnly>
          </MCol>
          <MCol :size="6" class="pl-2">
            <FlotoFormItemReadOnly :label="tc('sent_date')">
              {{ !history.movementDate ? '---' : datetime(history.movementDate) }}
            </FlotoFormItemReadOnly>
          </MCol>
          <MCol :size="6" class="pl-2">
            <FlotoFormItemReadOnly :label="tc('expected_return_date')">
              {{ !history.expectedDate ? '---' : datetime(history.expectedDate) }}
            </FlotoFormItemReadOnly>
          </MCol>
          <MCol :size="6" class="pl-2">
            <FlotoFormItemReadOnly :label="tc('in_warranty')">
              {{ history.inWarranty === true ? tc('yes') : tc('no') }}
            </FlotoFormItemReadOnly>
          </MCol>
          <MCol :size="6" class="pl-2">
            <FlotoFormItemReadOnly :label="tc('remark', 2)">
              {{ history.remarks ? history.remarks : '---' }}
            </FlotoFormItemReadOnly>
          </MCol>
          <MCol :size="6" class="pl-2">
            <FlotoFormItemReadOnly :label="tc('out_movement_id')">
              <ResourceListTitle
                :name="history.movementOutName"
                :link="
                  modulesStore.getModuleRoute('asset-management', 'movement-view', {
                    params: { id: history.movementOut },
                  })
                "
              />
            </FlotoFormItemReadOnly>
          </MCol>
          <MCol :size="12" class="pl-2 mt-3">
            <h5>{{ __tc('return_from_repair_details', 2) }}</h5>
            <MDivider class="mt-0" />
          </MCol>
          <MCol :size="6" class="pl-2">
            <FlotoFormItemReadOnly :label="tc('return_date')">
              {{ !history.returnDate ? '---' : datetime(history.returnDate) }}
            </FlotoFormItemReadOnly>
          </MCol>
          <MCol :size="6" class="pl-2">
            <FlotoFormItemReadOnly :label="__tc('fault')">
              {{ history.fault ? history.fault : '---' }}
            </FlotoFormItemReadOnly>
          </MCol>
          <MCol :size="6" class="pl-2">
            <FlotoFormItemReadOnly :label="tc('repair_type')">
              <AssetMovementRepairTypePicker
                :model-value="history.repairType"
                placeholder="---"
                disabled
              />
            </FlotoFormItemReadOnly>
          </MCol>
          <MCol :size="6" class="pl-2">
            <FlotoFormItemReadOnly :label="`${tc('repair_cost')}`">
              {{ history.repairCost >= 0 ? history.repairCost : '---' }}
            </FlotoFormItemReadOnly>
          </MCol>
          <MCol :size="6" class="pl-2">
            <FlotoFormItemReadOnly :label="tc('solution')">
              {{ history.solution ? history.solution : '---' }}
            </FlotoFormItemReadOnly>
          </MCol>
          <MCol :size="6" class="pl-2">
            <FlotoFormItemReadOnly :label="tc('warranty_covered')">
              {{ history.warrantyCovered ? tc('yes') : tc('no') }}
            </FlotoFormItemReadOnly>
          </MCol>
          <MCol :size="6" class="pl-2">
            <FlotoFormItemReadOnly :label="tc('replaced')">
              {{ history.replaced ? tc('yes') : tc('no') }}
            </FlotoFormItemReadOnly>
          </MCol>
          <MCol :size="6" class="pl-2">
            <FlotoFormItemReadOnly :label="tc('replaced_by')">
              <span v-if="history.replaceBy === 0">---</span>
              <span v-else>
                <AssetPickerDrawer
                  v-if="history.replaceBy"
                  :model-value="history.replaceBy"
                  disabled
                  placeholder="---"
                  :as-input="false"
                  :module-name="history.refModel"
                  :fetch-fn="fetchAssetData"
                />
              </span>
            </FlotoFormItemReadOnly>
          </MCol>
          <MCol :size="6" class="pl-2">
            <FlotoFormItemReadOnly :label="tc('in_movement_id')">
              <ResourceListTitle
                :name="history.movementInName"
                :link="
                  modulesStore.getModuleRoute('asset-management', 'movement-view', {
                    params: { id: history.movementIn },
                  })
                "
              />
            </FlotoFormItemReadOnly>
          </MCol>
        </MRow>
      </MCol>
    </MRow>
    <template v-slot:actions="{ hide }">
      <MButton variant="default" @click="hide">
        {{ tc('done') }}
      </MButton>
    </template>
  </FlotoDrawer>
</template>

<script setup>
import AssetMovementRepairTypePicker from '@components/data-picker/asset-movement-repair-type-picker.vue'
import AssetPickerDrawer from '@components/data-picker/asset-picker-drawer.vue'
import { searchAssetsApi } from '@modules/asset/asset-api'
import ResourceListTitle from '@components/resource/resource-list-title.vue'
import VendorPicker from '@components/data-picker/vendor-picker.vue'
import datetime from '@/filters/datetime'
import { useI18n } from '@/composables/useI18n'
import { useModulesStore } from '@/state/modulesStore'

defineOptions({
  name: 'RepairHistoryViewDrawer',
})

const props = defineProps({
  show: {
    type: Boolean,
    default: false,
  },
  history: {
    type: Object,
    default: undefined,
  },
})

const emit = defineEmits(['update:show'])

const { t, tc, __tc } = useI18n()
const modulesStore = useModulesStore()

function fetchAssetData(moduleName, searchCriterias, limit, offset) {
  return searchAssetsApi(moduleName, searchCriterias, limit, offset)
}

function handleDrawerHide() {
  emit('update:show', false)
}
</script>
