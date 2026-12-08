<template>
  <FlotoActionMenuWrapper ref="actionMenuWrapper">
    <MDropdown
      ref="dropdownMenu"
      @show="handleActionMenuShow"
      @openChange="handleDropdownVisibleChange"
      :open="dropdownOpen"
    >
      <template #trigger>
        <MButton id="action-btn" variant="neutral-lighter" :shadow="false" shape="circle">
          <MIcon name="ellipsis-v" size="lg" />
        </MButton>
      </template>
      <template #menu>
        <MMenu ref="menuContainerRef" class="action-menu p-1-5" :selectable="false">
          <!-- Relations/Audit are tabs now, so their drawer entries are gone;
               Print and Delete moved in from the header. -->
          <MMenuItem
            v-if="!isPortal && kb.canEdit && kb.status !== 'expired' && hasCreateApprovalPermission"
            id="ask-for-approval"
            @click="((showApprovalDrawer = true), hide())"
          >
            <div id="action-menu-child">
              <MIcon name="my-approval" class="action-menu-icon" />
              <span class="ml-1 action-menu-text">{{ t('ask_for_approval') }}</span>
            </div>
          </MMenuItem>
          <MMenuItem v-if="kb.status !== 'expired'" id="print" @click="(emit('print'), hide())">
            <div id="action-menu-child">
              <MIcon name="print" class="action-menu-icon" />
              <span class="ml-1 action-menu-text">{{ t('print') }}</span>
            </div>
          </MMenuItem>
          <MMenuItem v-if="!isPortal && kb.canDelete" id="delete" class="action-menu-danger">
            <!-- FlotoDeleteBtn keeps the header button's confirm step. -->
            <FlotoDeleteBtn
              :message="t('confirm_delete_item', { item: tc('knowledge') })"
              @confirm="(emit('delete'), hide())"
            >
              <div id="action-menu-child">
                <MIcon name="trash-alt" class="action-menu-icon text-secondary-red" />
                <span class="ml-1 action-menu-text text-secondary-red">{{ t('delete') }}</span>
              </div>
            </FlotoDeleteBtn>
          </MMenuItem>
        </MMenu>
      </template>
    </MDropdown>
  </FlotoActionMenuWrapper>

  <ApprovalAction
    :show="showApprovalDrawer"
    :module-name="moduleName"
    :parent-id="kb.id"
    :resource-name="kb.name"
    @update:show="showApprovalDrawer = $event"
    @done="emit('approval-changed')"
  />
</template>

<script setup>
import { computed, ref } from 'vue'
import { useI18n } from '@/composables/useI18n'
import { usePreferenceComputed } from '@state/preference/helpers'
import ApprovalAction from '@components/approval/approval-action.vue'

defineOptions({ name: 'ActionMenu' })

const props = defineProps({
  kb: { type: Object, required: true },
  moduleName: { type: String, required: true },
  // Requester view: only Print, mirroring read.vue's !isPortalLogin gate.
  isPortal: { type: Boolean, default: false },
})

const emit = defineEmits(['approval-changed', 'print', 'delete'])

// Template refs
const actionMenuWrapper = ref(null)
const dropdownMenu = ref(null)
const menuContainerRef = ref(null)

// Local state
const showApprovalDrawer = ref(false)

// i18n
const { t, tc } = useI18n()

// Computed properties
const { myAllowedModules } = usePreferenceComputed()

const hasCreateApprovalPermission = computed(() => {
  return myAllowedModules.value.includes('knowledge.create.approval')
})

const hide = () => {
  dropdownMenu.value?.hide?.()
}
</script>
