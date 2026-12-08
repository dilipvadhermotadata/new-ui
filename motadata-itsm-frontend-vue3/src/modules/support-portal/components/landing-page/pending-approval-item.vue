<template>
  <div :key="item.id" class="approval-item">
    <div class="flex flex-col min-w-0">
      <div class="item-title">
        <ResourceListTitle
          :name="item.name"
          :subject="item.subject"
          :link="
            modulesStore.getRoute('view-approval', {
              params: { id: props.item.approverId },
            })
          "
          open-in-new-tab
        />
      </div>
      <div class="item-sub-title mt-2 text-light">
        {{ formatDatetime(item.createdAt) }}
        <div class="my-1">
          <FlotoUserAvatar :size="20" :user-id="item.requesterId" />
          <span class="requester-name text-neutral px-1">
            {{ item.approvalRequesterName }}
          </span>
        </div>
      </div>
    </div>
    <div class="flex items-center justify-end gap-1 ps-4">
      <MTooltip>
        <template v-slot:trigger>
          <ApproveBtn :item="item" :approval-settings="approvalSettings" @refresh="handleRefresh">
            <template v-slot:trigger="{ onUpdate: onApprove }">
              <MButton
                shape="circle"
                :style="successButtonStyle"
                class="button-success"
                variant="default"
                :disabled="isDisabled"
                @click="onApprove"
              >
                <MIcon name="check" size="sm" />
              </MButton>
            </template>
          </ApproveBtn>
        </template>
        {{ t('approve') }}
      </MTooltip>
      <MTooltip>
        <template v-slot:trigger>
          <RejectBtn :item="item" :approval-settings="approvalSettings" @refresh="handleRefresh">
            <template v-slot:trigger="{ onUpdate: onReject }">
              <MButton
                shape="circle"
                :style="errorButtonStyle"
                class="button-error"
                variant="default"
                :disabled="isDisabled"
                @click="onReject"
              >
                <MIcon name="times" size="sm" />
              </MButton>
            </template>
          </RejectBtn>
        </template>
        {{ t('reject') }}
      </MTooltip>
      <MTooltip>
        <template v-slot:trigger>
          <ReferBackBtn :item="item" :approval-settings="approvalSettings" @refresh="handleRefresh">
            <template v-slot:trigger="{ onUpdate: onReferBack }">
              <MButton
                shape="circle"
                :style="warningButtonStyle"
                class="button-warning"
                variant="default"
                :disabled="isDisabled"
                @click="onReferBack"
              >
                <MIcon name="undo" size="sm" />
              </MButton>
            </template>
          </ReferBackBtn>
        </template>
        {{ t('refer_back') }}
      </MTooltip>
    </div>
  </div>
</template>

<script setup>
import { computed } from 'vue'
import { useRouter } from 'vue-router'
import ApproveBtn from '@modules/my-approval/components/approve-btn.vue'
import RejectBtn from '@modules/my-approval/components/reject-btn.vue'
import ReferBackBtn from '@modules/my-approval/components/refer-back-btn.vue'
import { useLicenseComputed } from '@state/license/helpers'
import { usePreferenceComputed } from '@state/preference/helpers'
import { useI18n } from '@/composables/useI18n'
import { useModulesStore } from '@/state/modulesStore'
import Constants from '@constants'
import { getTagStyleFromColor } from '@utils/color'
import ResourceListTitle from '@components/resource/resource-list-title.vue'
import datetime from '@/filters/datetime'

defineOptions({
  name: 'PendingApprovalItem',
})

// Props
const props = defineProps({
  item: { type: Object, required: true },
  approvalSettings: { type: Object, required: true },
})

// Emits
const emit = defineEmits(['refresh'])

// Composables
const { t } = useI18n()
const router = useRouter()
const modulesStore = useModulesStore()
const { availableModules } = useLicenseComputed()
const { theme } = usePreferenceComputed()

// Computed properties
const errorButtonStyle = computed(() => {
  const errorButtonColor = getComputedStyle(document.documentElement).getPropertyValue(
    '--error-button-bg'
  )
  return getTagStyleFromColor(errorButtonColor, theme.value)
})

const successButtonStyle = computed(() => {
  const successButtonColor = getComputedStyle(document.documentElement).getPropertyValue(
    '--success-button-bg'
  )
  return getTagStyleFromColor(successButtonColor, theme.value)
})

const warningButtonStyle = computed(() => {
  const warningButtonColor = getComputedStyle(document.documentElement).getPropertyValue(
    '--warning-button-bg'
  )
  return getTagStyleFromColor(warningButtonColor, theme.value)
})

const isDisabled = computed(() => {
  const currentModuleName =
    [
      Constants.ASSET_HARDWARE,
      Constants.ASSET_SOFTWARE,
      Constants.ASSET_NON_IT,
      Constants.ASSET_CONSUMABLE,
    ].indexOf(props.item.module) >= 0
      ? Constants.ASSET
      : props.item.module
  return availableModules.value.indexOf(currentModuleName) === -1
})

const formatDatetime = (value) => {
  return datetime(value)
}

// Methods
const handleRefresh = () => {
  emit('refresh')
}
</script>

<style lang="less" scoped>
.approval-item {
  display: flex;
  margin-bottom: 0.5rem;
  justify-content: space-between;

  // background: var(--neutral-lightest);
  border-bottom: 1px solid var(--neutral-lightest);

  .item-title {
    font-size: 0.813rem;
    font-weight: 400;

    & a {
      color: var(--page-text-color);
    }
  }

  .item-sub-title {
    font-size: 0.688rem;
    font-weight: 300;
  }
}

.requester-name {
  font-size: 13px;
}
</style>
