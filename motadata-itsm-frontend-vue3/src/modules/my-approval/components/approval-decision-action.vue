<template>
  <div class="decision-action">
    <div class="flex items-center">
      <ApproveBtn
        :item="{ ...approver, approverId: approver.id }"
        :approval-settings="approvalSettings"
        @refresh="emit('refresh')"
      >
        <template v-slot:trigger="{ onUpdate }">
          <template v-if="status === 'pending'">
            <MTooltip v-if="compact">
              <template v-slot:trigger>
                <MButton
                  shape="circle"
                  variant="default"
                  class="!mx-1 button-success"
                  :style="successButtonStyle"
                  @click="onUpdate"
                >
                  <MIcon name="check" size="sm" />
                </MButton>
              </template>
              {{ t('approve') }}
            </MTooltip>
            <MButton
              v-else
              :class="['mr-2 button-success', solidSizeClass]"
              :shadow="false"
              @click="onUpdate"
            >
              <MIcon v-if="showIcons" name="check" size="md" />
              {{ t('approve') }}
            </MButton>
          </template>
        </template>
      </ApproveBtn>
      <RejectBtn
        :item="{ ...approver, approverId: approver.id }"
        :approval-settings="approvalSettings"
        @refresh="emit('refresh')"
      >
        <template v-slot:trigger="{ onUpdate }">
          <template v-if="status === 'pending'">
            <MTooltip v-if="compact">
              <template v-slot:trigger>
                <MButton
                  shape="circle"
                  variant="default"
                  class="!mx-1 button-error"
                  :style="errorButtonStyle"
                  @click="onUpdate"
                >
                  <MIcon name="times" size="sm" />
                </MButton>
              </template>
              {{ t('reject') }}
            </MTooltip>
            <MButton
              v-else
              :class="['button-error', solidSizeClass]"
              :shadow="false"
              @click="onUpdate"
            >
              <MIcon v-if="showIcons" name="times" size="md" />
              {{ t('reject') }}
            </MButton>
          </template>
        </template>
      </RejectBtn>
      <ReferBackBtn
        :item="{ ...approver, approverId: approver.id }"
        :approval-settings="approvalSettings"
        @refresh="emit('refresh')"
      >
        <template v-slot:trigger="{ onUpdate }">
          <template v-if="status === 'pending'">
            <MTooltip v-if="compact">
              <template v-slot:trigger>
                <MButton
                  shape="circle"
                  variant="default"
                  class="!mx-1 button-warning"
                  :style="warningButtonStyle"
                  @click="onUpdate"
                >
                  <MIcon name="undo" size="sm" />
                </MButton>
              </template>
              {{ t('refer_back') }}
            </MTooltip>
            <MButton
              v-else-if="!referBackInMenu"
              :class="['ml-2 button-warning', solidSizeClass]"
              :shadow="false"
              @click="onUpdate"
            >
              <MIcon v-if="showIcons" name="undo" size="md" />
              {{ t('refer_back') }}
            </MButton>
          </template>
        </template>
      </ReferBackBtn>
      <!-- A decided approval reads as the button it replaced: same tint, no click. -->
      <MButton
        v-if="inApproval && decidedButtonClass"
        :class="['cursor-default pointer-events-none', solidSizeClass, decidedButtonClass.class]"
        :shadow="false"
        tabindex="-1"
      >
        <MIcon v-if="showIcons" :name="decidedButtonClass.icon" size="md" />
        {{ t(status) }}
      </MButton>
      <StatusIcon v-else-if="status !== 'pending'" :status="status" show-status />
    </div>
    <slot name="delegator-info"></slot>
  </div>
</template>

<script setup>
import { computed } from 'vue'
import { useI18n } from '@/composables/useI18n'
import StatusIcon from '@components/approval/components/approval-status-icon.vue'
import ApproveBtn from '../components/approve-btn.vue'
import RejectBtn from '../components/reject-btn.vue'
import ReferBackBtn from '../components/refer-back-btn.vue'
import { usePreferenceComputed } from '@state/preference/helpers'
import { getTagStyleFromColor, colors } from '@utils/color'
import { useIsApprovalDetailHost } from '@/composables/useApprovalDetailHost'

defineOptions({ name: 'ApprovalDecisionAction' })

const props = defineProps({
  status: { type: String, required: true },
  approvalSettings: { type: Object, required: true },
  approver: { type: Object, required: true },
  // When true, render Approve / Reject / Refer Back as small icon-only
  // circular buttons with tooltips instead of full icon + text buttons.
  compact: { type: Boolean, default: false },
  // Set by the approver row, which offers Refer Back in its three-dot menu.
  referBackInMenu: { type: Boolean, default: false },
  // `md` in the approval page's header (icon + text, tinted), `sm` in approver rows.
  size: { type: String, default: 'sm' },
})

const emit = defineEmits(['refresh'])

const { t } = useI18n()

const inApproval = useIsApprovalDetailHost()
const solidSizeClass = computed(() => `button-action-${props.size}`)
const showIcons = computed(() => props.size === 'md')

const DECIDED_BUTTON = {
  approved: { class: 'button-success', icon: 'check' },
  pre_approved: { class: 'button-success', icon: 'check' },
  rejected: { class: 'button-error', icon: 'times' },
  referred_back: { class: 'button-warning', icon: 'undo' },
}
const decidedButtonClass = computed(() => DECIDED_BUTTON[props.status])

// Use computed properties from Pinia store helper
const { theme } = usePreferenceComputed()

const successButtonStyle = computed(() => getTagStyleFromColor(colors.success, theme.value))
const errorButtonStyle = computed(() => getTagStyleFromColor(colors.error, theme.value))
const warningButtonStyle = computed(() => getTagStyleFromColor(colors.warning, theme.value))
</script>

<style lang="less" scoped>
/* Positioning context for the optional delegator-info slot below the buttons. */
.decision-action {
  display: flex;
  flex-direction: column;
  position: relative;
}
</style>
