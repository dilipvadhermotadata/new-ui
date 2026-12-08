<template>
  <div class="sync-rule-form-wrapper">
    <FlotoForm @submit="handleSubmit">
      <FlotoFixedView :gutter="0">
        <MRow :gutter="0" class="px-4">
          <MCol :lg="8" :sm="10" auto-size>
            <FlotoPageHeader
              use-divider
              :back-link="backRoute"
              :title="t('value_sync_rule', { value: t(syncRule.id ? 'edit' : 'create') })"
            >
              <template v-slot:after-title>
                <div class="inline-flex justify-end">
                  <MButton
                    id="create-update-syncRule-btn"
                    type="submit"
                    :loading="processing"
                    class="!mx-2"
                  >
                    {{ t(syncRule.id ? 'update' : 'create') }}
                  </MButton>
                  <FlotoLink id="cancel-btn" :to="backRoute" as-button variant="default">
                    {{ t('cancel') }}
                  </FlotoLink>
                </div>
              </template>
            </FlotoPageHeader>
          </MCol>
        </MRow>
        <FlotoScrollView v-floto-popup-scroll>
          <MRow :gutter="0" class="mb-4 px-4">
            <MCol :lg="8" :sm="10" auto-size>
              <MRow :gutter="0" class="flex-1">
                <MCol :size="12">
                  <MRow :gutter="0">
                    <MCol class="mx-2">
                      <FlotoFormItem
                        id="syncRule-name-input"
                        v-model="syncRule.name"
                        :label="`${t('name')}`"
                        :placeholder="t('name')"
                        rules="required|short_text"
                      />
                    </MCol>
                  </MRow>
                </MCol>
                <MCol :size="12">
                  <MRow :gutter="0">
                    <MCol class="mx-2">
                      <FlotoFormItem
                        id="description-input"
                        v-model="syncRule.description"
                        :rows="4"
                        rules="description"
                        :label="t('description')"
                        :placeholder="t('description_instruction')"
                        type="textarea"
                      />
                    </MCol>
                  </MRow>
                </MCol>
                <MCol :size="12">
                  <MRow :gutter="0">
                    <MCol class="mx-2">
                      <FlotoFormItem
                        id="should-perform-asset-ci-creation"
                        class="switch-form-item"
                        :label="
                          moduleName === Constants.ASSET
                            ? tc('enable_ci_creation_on_asset_creation')
                            : tc('enable_asset_creation_on_ci_creation')
                        "
                      >
                        <MSwitch v-model="syncRule.shouldPerformAssetCiCreation" size="small" />
                      </FlotoFormItem>
                    </MCol>
                  </MRow>
                </MCol>
                <template v-if="syncRule.shouldPerformAssetCiCreation">
                  <MRow :gutter="0" class="px-2 py-2 flex-1 mb-2">
                    <MCol class="asset-ci-creation-input p-2">
                      <MCol :size="12">
                        <MRow :gutter="0">
                          <MCol class="mx-2">
                            <FlotoFormItem :label="tc('condition', 2)">
                              <QualificationList
                                ref="qualificationListRef"
                                v-model="syncRule.qualifications"
                                :module-name="moduleName"
                                :operators="syncRule.qualifications.operators"
                                :qualification-options="qualificationOptions"
                              />
                            </FlotoFormItem>
                          </MCol>
                        </MRow>
                      </MCol>
                      <MCol v-if="moduleName === Constants.ASSET" :size="6">
                        <MRow :gutter="0">
                          <MCol class="mx-2">
                            <FlotoFormItem
                              id="asset-type-picker"
                              :label="tc('ci_type')"
                              rules="required|nonzero"
                              v-model="syncRule.assetCiTypeId"
                            >
                              <FlotoCITypePicker v-model="syncRule.assetCiTypeId" as-input />
                            </FlotoFormItem>
                          </MCol>
                        </MRow>
                      </MCol>
                      <MCol v-if="moduleName === Constants.CMDB" :size="6">
                        <MRow :gutter="0">
                          <MCol class="mx-2">
                            <FlotoFormItem
                              id="asset-type-picker"
                              :label="tc('asset_type')"
                              v-model="syncRule.assetCiTypeId"
                              rules="required|nonzero"
                            >
                              <FlotoAssetTypePicker
                                v-model="syncRule.assetCiTypeId"
                                :available-asset-type="
                                  getAssetTypeSystemName[Constants.ASSET_HARDWARE]
                                "
                                as-input
                              />
                            </FlotoFormItem>
                          </MCol>
                        </MRow>
                      </MCol>
                    </MCol>
                  </MRow>
                </template>
                <MCol :size="12">
                  <MRow :gutter="0">
                    <MCol class="mx-2">
                      <FlotoFormItem
                        id="should-perform-asset-ci-creation"
                        class="switch-form-item"
                        :label="
                          moduleName === Constants.ASSET
                            ? tc('enable_asset_to_ci_field_mapping')
                            : tc('enable_ci_to_asset_field_mapping')
                        "
                      >
                        <MSwitch v-model="syncRule.shouldPerformAssetCiFieldMapping" size="small" />
                      </FlotoFormItem>
                    </MCol>
                  </MRow>
                </MCol>
                <MCol v-if="syncRule.shouldPerformAssetCiFieldMapping" :size="12">
                  <MRow :gutter="0">
                    <MCol class="mx-2">
                      <SyncRuleActionInputList
                        v-model="syncRule.syncRuleActions"
                        :max="5"
                        :module-name="moduleName"
                        :action-options="actionOptions"
                        :qualification-options="qualificationOptions"
                      />
                    </MCol>
                  </MRow>
                </MCol>
              </MRow>
            </MCol>
          </MRow>
        </FlotoScrollView>
      </FlotoFixedView>
      <template v-slot:submit>
        <span />
      </template>
    </FlotoForm>
  </div>
</template>

<script setup>
import { ref, computed } from 'vue'
import { useI18n } from '@/composables/useI18n'
import Constants from '@/constants'
import QualificationList from '@/components/qualification/qualification-list.vue'
import { getAssetTypeSystemName } from '@/modules/asset/helpers/asset-type'
import SyncRuleActionInputList from './sync-rule-action-input-list.vue'

defineOptions({ name: 'SyncRuleForm' })

const { t, tc } = useI18n()

const emit = defineEmits(['submit', 'type-change'])

const props = defineProps({
  defaultValue: { type: Object, required: true },
  supportData: { type: Object, required: true },
  processing: { type: Boolean, default: false },
  backRoute: { type: Object, required: true },
  moduleName: { type: String, required: true },
})

const qualificationListRef = ref(null)

const syncRule = ref({
  ...props.defaultValue,
})

const qualificationOptions = computed(() => {
  return props.supportData.qualifications || []
})

const actionOptions = computed(() => {
  return []
})

function handleSubmit() {
  emit('submit', syncRule.value)
}

function resetFormData() {
  syncRule.value = {
    ...syncRule.value,
    qualifications: {
      groups: [],
      operators: [],
    },
  }
  emit('type-change', props.moduleName)
}

function handleChange(change) {
  syncRule.value = {
    ...syncRule.value,
    ...change,
  }
}
</script>
<style lang="less" scoped>
.sync-rule-form-wrapper {
  display: flex;
  flex-direction: column;
  flex: 1;
  min-height: 0;

  :deep(> form) {
    display: flex;
    flex-direction: column;
    flex: 1;
    min-height: 0;

    > form {
      display: flex;
      flex-direction: column;
      flex: 1;
      min-height: 0;
    }
  }
}

.asset-ci-creation-input {
  border-radius: 8px;

  border: 1px solid var(--border-color);
}
</style>
