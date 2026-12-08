<template>
  <div class="flex flex-1 flex-col">
    <div class="tabs">
      <MAffix>
        <MTab v-model:activeKey="currentTab" class="affixed-tab" position="top">
          <MTabPane key="patch_approval_policy" :tab="tc('approval_policy')" />
          <MTabPane key="patch_decline_policy" :tab="tc('decline_policy')" />
        </MTab>
      </MAffix>
    </div>
    <div class="flex flex-col flex-1">
      <PatchApprovalPolicy
        v-if="currentTab === 'patch_approval_policy'"
        class="mt-0"
        :save-fn="props.saveFn"
        :default-value="props.defaultValue"
      />
      <DeclinePatch v-if="currentTab === 'patch_decline_policy'" />
    </div>
    <div class="flex flex-col flex-1 mt-2">
      <MRow>
        <MCol :size="6">
          <div class="h3-div font-semibold text-primary mb-4">{{ tc('recommended_action') }}</div>
          <div
            class="bg-gradient rounded p-4 items-center border border-solid border-neutral-lighter"
          >
            <div class="flex items-center justify-between">
              <div class="flex items-center">
                <div class="medium-icon-button mr-2">
                  <MIcon name="patch-deployment" class="text-primary" size="lg" />
                </div>
                <div>
                  <div class="font-medium text-primary mb-1">{{ tc('deployment_management') }}</div>
                  <div class="text-neutral-darker">
                    {{ tc('recommended_deployment_management_description') }}
                  </div>
                </div>
              </div>
              <FlotoLink
                as-button
                variant="transparent"
                :to="getModuleRoute('patch-management', 'deployment-management')"
              >
                <span class="text-primary">{{ tc('configure') }}</span>
                <MIcon name="arrow-right" class="ml-1 text-primary" />
              </FlotoLink>
            </div>
          </div>
        </MCol>
      </MRow>
    </div>
  </div>
</template>

<script setup>
import { ref } from 'vue'
import { useI18n } from '@/composables/useI18n'
import { useModules } from '@/composables/useModules'
import PatchApprovalPolicy from './patch-approval-policy.vue'
import DeclinePatch from './decline-patch/list.vue'

defineOptions({ name: 'FileServer' })

const props = defineProps({
  saveFn: { type: Function, required: true },
  defaultValue: { type: Object, required: true },
})

const { tc } = useI18n()
const { getModuleRoute } = useModules()

const currentTab = ref('patch_approval_policy')
</script>
