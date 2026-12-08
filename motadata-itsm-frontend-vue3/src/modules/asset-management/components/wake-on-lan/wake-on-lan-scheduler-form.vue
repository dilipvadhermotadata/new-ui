<template>
  <FlotoContentLoader
    :loading="loading"
    skeleton="form"
    class="flex flex-col flex-1 min-h-0 h-full"
  >
    <FlotoForm class="flex flex-col flex-1 h-full" @submit="handleSubmit">
      <FlotoFixedView :gutter="0" :no-height="false">
        <MRow :gutter="0" class="px-4">
          <MCol :lg="12" :sm="12" auto-size>
            <FlotoPageHeader
              use-divider
              :use-padding="false"
              :back-link="getModuleRoute('asset-management', 'wake-on-lan')"
              :title="`${t(formData.id ? 'edit' : 'create')} ${tc('wol_schedule')}`"
            >
              <template #after-title>
                <div class="inline-flex justify-end">
                  <MButton id="add-update-btn" type="submit" :loading="globalProcessing">
                    {{ t(formData.id ? 'update' : 'add') }}
                  </MButton>
                  <FlotoLink
                    id="cancel-btn"
                    :to="getModuleRoute('asset-management', 'wake-on-lan')"
                    as-button
                    variant="default"
                  >
                    {{ t('cancel') }}
                  </FlotoLink>
                </div>
              </template>
            </FlotoPageHeader>
          </MCol>
        </MRow>
        <FlotoScrollView>
          <MRow :gutter="0" class="mb-4 px-4">
            <MCol :lg="12" :sm="12" auto-size>
              <MRow class="flex-no-wrap">
                <MCol class="pl-4">
                  <MRow>
                    <MCol>
                      <MRow>
                        <MCol :size="6">
                          <FlotoFormItem
                            id="name"
                            v-model="formData.name"
                            :placeholder="tc('name')"
                            :label="tc('name')"
                            rules="required|short_text"
                          />
                        </MCol>
                      </MRow>
                      <MRow>
                        <MCol :size="6">
                          <FlotoFormItem
                            id="description-input"
                            v-model="formData.description"
                            :label="t('description')"
                            rules="description"
                            type="textarea"
                            :rows="5"
                            :placeholder="t('description')"
                          />
                        </MCol>
                      </MRow>
                    </MCol>

                    <MCol :size="12">
                      <ScheduleForm v-model="formData.flotoSchedule" />
                    </MCol>
                    <MCol :size="12">
                      <FlotoFormItem
                        id="agent-ids-input"
                        :label="`${tc('computer', 2)}`"
                        rules="required"
                        v-model="formData.targetComputerList"
                      >
                        <div
                          class="flex flex-1 flex-col min-h-0"
                          :style="{ height: `${computerTableHeight}px` }"
                        >
                          <WolAssetSelectionComponent
                            ref="computerSelectionRef"
                            v-model="formData.targetComputerList"
                            :module-name="constants.ASSET_HARDWARE"
                            scrollable
                            :asset-type-ids="assetTypeIds"
                            allow-bulk-action
                            selectable
                          />
                        </div>
                      </FlotoFormItem>
                    </MCol>
                  </MRow>
                </MCol>
              </MRow>
            </MCol>
          </MRow>
        </FlotoScrollView>
      </FlotoFixedView>
      <template #submit>
        <span />
      </template>
    </FlotoForm>
  </FlotoContentLoader>
</template>

<script setup>
import { ref, computed, nextTick } from 'vue'
import { useI18n } from '@/composables/useI18n'
import constants from '@/constants'
import { useModules } from '@/composables/useModules'
import { useAssetTypeComputed } from '@/state/asset-type/helpers'
import { calculateTableHeight } from '@/utils/table'
import { findValueObject } from '@/data/recursive'
import ScheduleForm from '@/modules/auto-ticket-create/components/schedule-form.vue'
import WolAssetSelectionComponent from './wol-asset-selection-component.vue'

defineOptions({ name: 'WakeOnLanSchedulerForm' })

const { t, tc } = useI18n()
const { getModuleRoute } = useModules()
const { assetTypes } = useAssetTypeComputed()

const props = defineProps({
  defaultValue: { type: Object, required: true },
  processing: { type: Boolean, default: false },
})

const emit = defineEmits(['submit'])

const loading = ref(false)
const internalProcessing = ref(false)
const formData = ref({ ...props.defaultValue })
const computerSelectionRef = ref(null)

const computerTableHeight = computed(() => {
  const length = (formData.value.targetComputerList || []).length
  return calculateTableHeight(length)
})

const assetTypeIds = computed(() => {
  const assetTypeMap = ['Windows Desktop', 'Windows Laptop']
  const selectedAssetTypes = []
  assetTypeMap
    .map((type) => {
      return findValueObject(assetTypes.value, type, 'children', 'systemName')
    })
    .map(function getChildIds(item = {}) {
      selectedAssetTypes.push(item.id)
      if (item.children && item.children.length) {
        return item.children.forEach(getChildIds)
      }
    })
  return selectedAssetTypes
})

const globalProcessing = computed(() => {
  return props.processing || internalProcessing.value
})

const handleSubmit = () => {
  internalProcessing.value = true
  emit('submit', formData.value)
  nextTick(() => {
    internalProcessing.value = false
  })
}
</script>

<style scoped>
:deep(form) {
  height: 100%;
}
</style>
