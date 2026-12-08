<template>
  <MRow :gutter="0">
    <MCol :lg="12" :sm="12" auto-size>
      <MRow>
        <MCol :size="12">
          <h5>
            <div class="flex flex-1 justify-between">
              {{ tc('target_endpoint', 2) }}
              <TargetPreviewDrawer
                v-if="
                  (formData.endPointIds || []).length || (formData.computerScopeRests || []).length
                "
                :target="{
                  endPointIds: formData.endPointIds,
                  computerScopeRests: formData.computerScopeRests,
                }"
              />
            </div>
          </h5>
          <MDivider class="!mt-0" />
        </MCol>
      </MRow>
    </MCol>
    <MCol :size="12">
      <MRow :gutter="0">
        <MCol class="mx-2 target-container">
          <MRow>
            <MCol :size="12">
              <MRow :gutter="0">
                <MCol class="mx-2 pt-2" :style="{ overflowX: 'auto' }">
                  <span class="text-neutral">{{ tc('remote_office', 2) }}</span>
                  <div
                    class="flex flex-1 flex-col min-h-0"
                    :style="{ height: `${remoteOfficeTableHeigh}px` }"
                  >
                    <DeploymentTargetComponent v-model="formData.computerScopeRests" scrollable />
                  </div>
                </MCol>
              </MRow>
            </MCol>
            <MCol :size="12">
              <MRow :gutter="0">
                <MCol class="mx-2"><MDivider /></MCol>
              </MRow>
              <MRow :gutter="0">
                <MCol class="mx-2">
                  <span class="text-neutral">{{ tc('endpoint', 2) }}</span>
                  <div
                    class="flex flex-1 flex-col min-h-0"
                    :style="{ height: `${computerTableHeigh}px` }"
                  >
                    <ComputerSelectionComponent
                      v-model="formData.endPointIds"
                      scrollable
                      item-label="endpoint"
                      import-filter-type="endpoint"
                      :fetch-fn="props.fetchFn"
                    />
                  </div>
                </MCol>
              </MRow>
            </MCol>
          </MRow>
        </MCol>
      </MRow>
    </MCol>
  </MRow>
</template>

<script setup>
import { computed } from 'vue'
import { useI18n } from '@/composables/useI18n'
import TargetPreviewDrawer from '@components/deployment-target/target-preview-drawer.vue'
import DeploymentTargetComponent from '@components/deployment-target/deployment-target.vue'
import ComputerSelectionComponent from '@components/computer-selection-component/computer-selection-component.vue'
import { calculateTableHeight } from '@utils/table'

defineOptions({ name: 'ComputerForm' })

const props = defineProps({
  formData: { type: Object, required: true },
  fetchFn: { type: Function, default: undefined },
})

const { t, tc } = useI18n()

const remoteOfficeTableHeigh = computed(() => {
  const length = (props.formData.computerScopeRests || []).length
  return calculateTableHeight(length)
})

const computerTableHeigh = computed(() => {
  const length = (props.formData.endPointIds || []).length
  return calculateTableHeight(length)
})
</script>
