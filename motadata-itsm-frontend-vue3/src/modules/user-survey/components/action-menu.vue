<template>
  <FlotoActionMenuWrapper ref="actionMenuWrapper">
    <MDropdown
      ref="dropdownMenu"
      :open="dropdownOpen"
      @show="handleShow"
      @openChange="handleDropdownVisibleChange"
    >
      <template v-slot:trigger>
        <MButton variant="neutral-lighter" class="text-neutral" :shadow="false" shape="circle">
          <MIcon name="ellipsis-v" size="lg" />
        </MButton>
      </template>
      <template v-slot:menu>
        <MMenu ref="menuContainerRef" class="action-menu p-1-5" :selectable="false">
          <MMenuItem v-if="askforDesignStatus" @click="handleMenuClick(openLaunchSurveyDrawer)">
            <div id="action-menu-child">
              <MIcon name="rocket" class="action-menu-icon" size="lg" />
              <span class="ml-1 action-menu-text">
                {{ t('launch_survey') }}
              </span>
            </div>
          </MMenuItem>
          <MMenuItem>
            <Archive
              :resource-id="userSurvey.id"
              :module-name="moduleName"
              bind-shortcut
              @trigger="hide"
              @done="handleArchive"
            />
          </MMenuItem>
          <MMenuItem
            v-if="askforDesignStatus || askforReadytoLaunchStatus"
            @click="handleMenuClick(openEmailTemplateDrawer)"
          >
            <div id="action-menu-child">
              <MIcon name="envelope" class="action-menu-icon" size="lg" />
              <span class="ml-1 action-menu-text">
                {{ t('update_email_template') }}
              </span>
            </div>
          </MMenuItem>
          <MMenuItem @click="handleMenuClick(openCopySurveyDrawer)">
            <div id="action-menu-child">
              <MIcon name="copy" class="action-menu-icon" size="lg" />
              <span class="ml-1 action-menu-text">
                {{ t('copy_survey') }}
              </span>
            </div>
          </MMenuItem>
          <MMenuItem
            v-if="askforDesignStatus || askforReadytoLaunchStatus"
            @click="handleMenuClick(openCancelSurvey)"
          >
            <div id="action-menu-child">
              <MIcon name="times" class="action-menu-icon" size="lg" />
              <span class="ml-1 action-menu-text">
                {{ t('cancel_survey') }}
              </span>
            </div>
          </MMenuItem>
        </MMenu>
      </template>
    </MDropdown>
  </FlotoActionMenuWrapper>

  <CopySurvey
    :user-survey="userSurvey"
    :open="showCopySurveyDrawer"
    @close="showCopySurveyDrawer = false"
  />

  <UpdateEmailTemplateDrawer
    :user-survey="userSurvey"
    :module-name="moduleName"
    :open="showEmailTemplateDrawer"
    @close="showEmailTemplateDrawer = false"
  />

  <LaunchSurvey
    :default-survey="userSurvey"
    :open="showLaunchSurveyDrawer"
    @close="showLaunchSurveyDrawer = false"
    @refresh="emit('refresh')"
  />

  <CancelSurvey
    :user-survey="userSurvey"
    :module-name="moduleName"
    :update-api="updateApi"
    :open="showCancelSurvey"
    @close="showCancelSurvey = false"
  />
</template>

<script setup>
import { ref, computed } from 'vue'
import { useI18n } from '@/composables/useI18n'
import { useAuthComputed } from '@/state/auth/helpers'
import { DESIGN, READYTOLAUNCH } from '@/modules/user-survey/helpers/utils'
import Archive from './action-menu-items/archive.vue'
import UpdateEmailTemplateDrawer from './action-menu-items/update-email-template-drawer.vue'
import CopySurvey from './action-menu-items/copy-survey.vue'
import CancelSurvey from './action-menu-items/cancel-survey.vue'
import LaunchSurvey from './action-menu-items/launch-survey-form.vue'

defineOptions({ name: 'ActionMenu' })

const props = defineProps({
  moduleName: { type: String, required: true },
  userSurvey: { type: Object, required: true },
  disabled: { type: Boolean, default: false },
  updateApi: { type: Function, default: undefined },
})

const emit = defineEmits(['archive', 'update', 'refresh'])

const { t } = useI18n()
const { user } = useAuthComputed()

const actionMenuWrapper = ref(null)
const dropdownMenu = ref(null)
const menuContainerRef = ref(null)
const dropdownOpen = ref(false)
const showCopySurveyDrawer = ref(false)
const showEmailTemplateDrawer = ref(false)
const showLaunchSurveyDrawer = ref(false)
const showCancelSurvey = ref(false)

const askforDesignStatus = computed(() => {
  return DESIGN.indexOf(props.userSurvey.surveyStatus) >= 0
})

const askforReadytoLaunchStatus = computed(() => {
  return READYTOLAUNCH.indexOf(props.userSurvey.surveyStatus) >= 0
})

function handleShow() {
  actionMenuWrapper.value?.updateMenuItems(menuContainerRef.value)
}

function hide() {
  dropdownOpen.value = false
}

function handleDropdownVisibleChange(visible) {
  dropdownOpen.value = visible
}

function handleMenuClick(fn) {
  hide()
  fn?.()
}

function openCopySurveyDrawer() {
  showCopySurveyDrawer.value = true
}

function openEmailTemplateDrawer() {
  showEmailTemplateDrawer.value = true
}

function openLaunchSurveyDrawer() {
  showLaunchSurveyDrawer.value = true
}

function openCancelSurvey() {
  showCancelSurvey.value = true
}

function handleArchive() {
  emit('archive')
}
</script>
