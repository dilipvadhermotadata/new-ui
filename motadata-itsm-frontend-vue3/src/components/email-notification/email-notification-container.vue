<template>
  <MRow :gutter="0" class="flex-1 h-full">
    <MCol :size="12">
      <FlotoCrudContainer
        ref="crudContainerRef"
        :default-item="defaultNotification"
        :fetch-fn="getNotifications"
        :scrollable="false"
        :create-fn="addNotification"
        :skeleton="skeleton"
        :show-no-data="true"
      >
        <!-- Optional custom add-controls — same conditional-passthrough
             pattern as #item/#empty-state below: only overrides the built-in
             send-email-btn row when a consumer actually supplies an
             #add-controls slot (an empty `<template #add-controls />` still
             counts as "supplied" — $slots checks presence, not content — so
             a consumer can suppress this row entirely), so every other usage
             of this component keeps its current row unchanged. -->
        <template v-if="$slots['add-controls']" v-slot:add-controls="slotProps">
          <slot name="add-controls" v-bind="slotProps" />
        </template>
        <template v-else v-slot:add-controls="{ create }">
          <Component
            :is="stickySearch ? 'MAffix' : 'div'"
            v-if="!disabled"
            :offset-top="offsetTop"
            @change="searchAffixed = $event"
          >
            <div :class="{ 'pt-2': searchAffixed }" class="sticky-tab-header">
              <MRow>
                <MCol class="m-align-button">
                  <MTooltip>
                    <template v-slot:trigger>
                      <MButton
                        id="send-email-btn"
                        variant="neutral"
                        class="!flex justify-center button-primary rounded items-center p-2"
                        @click="create"
                      >
                        <MIcon name="lucide-mail" size="lg" />
                      </MButton>
                    </template>
                    {{ t('send_email') }}
                  </MTooltip>
                </MCol>
              </MRow>
            </div>
          </Component>
        </template>
        <template v-slot:form-header>
          {{ t('send_email') }}
        </template>
        <template v-slot:form-items="{ item: notification }">
          <EmailNotificationForm :notification="notification" :module-name="moduleName" />
        </template>
        <template v-slot:form-actions="{ submit, cancel, processing }">
          <MButton id="send-btn" class="mx-1" :loading="processing" @click="submit">
            {{ t('send') }}
          </MButton>
          <MButton id="cancel-btn" variant="default" @click="cancel">
            {{ t('cancel') }}
          </MButton>
        </template>
        <!-- Optional custom item row — same conditional-passthrough pattern as
             empty-state below: only overrides the default EmailNotification
             row when a consumer actually supplies an #item slot, so every
             other usage of this component keeps its current row appearance
             unchanged. -->
        <template v-if="$slots['item']" v-slot:item="{ item }">
          <slot name="item" :item="item" />
        </template>
        <template v-else v-slot:item="{ item }">
          <EmailNotification :key="item.id" :notification="item" />
        </template>
        <!-- Optional custom empty state — only overrides FlotoCrudContainer's own
             default (a plain FlotoNoData) when a consumer actually provides it, so
             every other usage of this component keeps its current appearance
             unchanged. openCompose is the same create-form trigger the built-in
             "send-email-btn" above already calls (FlotoCrudContainer.showCreateForm
             is a thin wrapper around the same create fn that slot receives). -->
        <template v-if="$slots['empty-state']" v-slot:no-data>
          <slot name="empty-state" :open-compose="openCompose" />
        </template>
      </FlotoCrudContainer>
    </MCol>
  </MRow>
</template>

<script setup>
import { ref, computed, watch, onMounted } from 'vue'
import EmailNotificationForm from './email-notification-form.vue'
import EmailNotification from './email-notification.vue'
import { getNotificationApi, createNotificationApi } from './api'
import { useAuthComputed } from '@/state/auth/helpers'
import { useI18n } from '@/composables/useI18n'

defineOptions({ name: 'EmailNotificationContainer' })

const { t, tc } = useI18n()

// Props
const props = defineProps({
  resource: { type: Object, required: true },
  resourceId: { type: Number, required: true },
  moduleName: { type: String, required: true },
  disabled: { type: Boolean, default: false },
  watcher: {
    type: Object,
    default: () => ({}),
  },
  stickySearch: { type: Boolean, default: false },
  // FlotoCrudContainer's own default ('table') for every existing usage; the
  // sidebar panel renders stacked cards, so it asks for 'card-list'.
  skeleton: { type: String, default: 'table' },
  offsetTop: { type: Number, default: 0 },
  defaultOutgoingEmailId: { type: Number, default: 0 },
})

// State
const searchAffixed = ref(false)
const defaultOutgoingEmail = ref({})
const crudContainerRef = ref(null)
const { user } = useAuthComputed()

function openCompose() {
  crudContainerRef.value?.showCreateForm()
}

// Default notification
const defaultNotification = ref({
  subject: `[${props.resource.name}]: ${props.resource.subject}`,
  emailSendConfigId: props.defaultOutgoingEmailId,
  emails: [],
  technicianGroups: [],
  requesterGroups: [],
  content: '',
  attachments: [],
  resourceAsAttachment: false,
  ...props.watcher,
})

// Watch for watcher prop changes
watch(
  () => props.watcher,
  (newValue) => {
    defaultNotification.value = {
      subject: `[${props.resource.name}]: ${props.resource.subject}`,
      emailSendConfigId: props.defaultOutgoingEmailId,
      emails: [],
      technicianGroups: [],
      requesterGroups: [],
      content: '',
      attachments: [],
      resourceAsAttachment: false,
      ...newValue,
    }
  },
  { deep: true }
)

// Initialize user signature
onMounted(() => {
  if (user.value?.signature) {
    defaultNotification.value = {
      ...defaultNotification.value,
      content: `<br />${user.value.signature}`,
    }
  }
})

// Methods
const getNotifications = (limit, offset) => {
  return getNotificationApi(props.moduleName, props.resourceId, limit, offset)
}

const addNotification = (data) => {
  return createNotificationApi(props.moduleName, props.resourceId, { ...data })
}

defineExpose({ openCompose })
</script>
