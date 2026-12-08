<template>
  <div>
    <MRow v-if="showSubscriberForm || showNoficationSchedule" class="mb-3">
      <MCol>
        <MCollapse
          :default-active-key="
            showSubscriberForm ? ['manage_subscriber'] : ['notification_schedule']
          "
          class="flex-1"
          :accordion="false"
        >
          <MCollapsePanel v-if="showSubscriberForm" key="manage_subscriber">
            <template #header>
              <h6 class="mb-0 text-primary">
                {{ t('manage_subscriber') }}
              </h6>
            </template>
            <MRow>
              <MCol>
                <MRow>
                  <MCol :size="6" class="mb-2">
                    <MCheckboxGroup
                      v-model="formData.recepientEmails"
                      class="w-full !flex !flex-col"
                    >
                      <MRow v-for="item in allSubscriberData" :key="item.key" class="p-1">
                        <MCol>
                          <MCheckbox :value="item.key">
                            {{ item.text }}
                          </MCheckbox>
                        </MCol>
                      </MRow>
                    </MCheckboxGroup>
                  </MCol>
                </MRow>
                <MRow v-if="!isTechnicianReplyNotification">
                  <MCol :size="6">
                    <FlotoFormItem :label="tc('technician')">
                      <FlotoTechnicianPicker
                        v-model="formData.technicianIds"
                        class="cursor-default"
                        multiple
                        as-input
                      />
                    </FlotoFormItem>
                  </MCol>
                </MRow>
                <MRow v-if="!isTechnicianReplyNotification">
                  <MCol :size="6">
                    <FlotoFormItem :label="tc('email', { receipent: '' })">
                      <FlotoTagsPicker
                        v-model="formData.emails"
                        class="cursor-default"
                        placeholder="---"
                        type="email"
                      />
                    </FlotoFormItem>
                  </MCol>
                </MRow>
              </MCol>
            </MRow>
          </MCollapsePanel>
          <MCollapsePanel v-if="daysInputEnable || daysReminderEnable" key="notification_schedule">
            <template #header>
              <h5 class="mb-0 text-primary">
                {{ t('notification_schedule') }}
              </h5>
            </template>
            <MRow>
              <MCol>
                <MRow>
                  <MCol v-if="daysInputEnable" :size="6">
                    <FlotoFormItem
                      v-model="formData.notifyDays"
                      :precision="0"
                      type="number"
                      :placeholder="
                        formData.name === 'Notify Subscriber When Asset Does Not Report to Server'
                          ? t('notify_after_days')
                          : t('notify_before_days')
                      "
                      :label="
                        formData.name === 'Notify Subscriber When Asset Does Not Report to Server'
                          ? t('notify_after_days')
                          : t('notify_before_days')
                      "
                      rules="required|nonzero|min_value:1|max_value:999"
                    />
                  </MCol>
                  <MCol v-if="daysReminderEnable" :size="6">
                    <FlotoFormItem
                      v-model="formData.notifyReminderDays"
                      :precision="0"
                      type="number"
                      :placeholder="t('notify_reminder_days')"
                      :label="t('notify_reminder_days')"
                      :rules="{
                        // eslint-disable-next-line
                        min_value: 1,
                        // eslint-disable-next-line
                        max_value: formData.notifyDays,
                      }"
                    />
                  </MCol>
                </MRow>
              </MCol>
            </MRow>
          </MCollapsePanel>
        </MCollapse>
      </MCol>
    </MRow>
  </div>
</template>

<script setup>
import { computed } from 'vue'
import { useI18n } from '@/composables/useI18n'
import Constants from '@constants'
defineOptions({ name: 'ManageSubscriberForm' })

const props = defineProps({
  modelValue: { type: Object, required: true },
  moduleName: { type: String, required: true },
  daysInputEnable: { type: Boolean, default: false },
  daysReminderEnable: { type: Boolean, default: false },
})

const emit = defineEmits(['update:modelValue'])

const { t, tc } = useI18n()
// Build subscriber options based on moduleName (runs once at creation, same as Vue 2 data())
let options = [
  { text: t('managed_by_user'), key: '{#asset.managebyemail#}' },
  {
    text: t('managed_by_user_groups'),
    key: '{#asset.assetmanageGroupEmails#}',
  },
  { text: t('asset_group_owners'), key: '{#asset.assetGroupOwner#}' },
  {
    text: t('asset_group_emails'),
    key: '{#asset.assetGroupEmails#}',
  },
  ...([Constants.ASSET_CONSUMABLE, Constants.QUANTITY_DETAILS, Constants.ALLOCATION_DETAIL].indexOf(
    props.moduleName
  ) === -1
    ? [{ text: t('used_by'), key: '{#asset.usedbyemail#}' }]
    : []),
  ...([Constants.ALLOCATION_DETAIL].indexOf(props.moduleName) === 0
    ? [
        {
          text: t('allocated_user'),
          key: '{#allocatedUser.email#}',
        },
      ]
    : []),
]
if (props.moduleName === Constants.SOFTWARE_LICENSE) {
  options = [
    { text: t('managed_by_user'), key: '{#license.managebyemail#}' },
    {
      text: t('managed_by_user_groups'),
      key: '{#license.assetmanageGroupEmails#}',
    },
    {
      text: t('asset_group_owners'),
      key: '{#license.assetGroupOwner#}',
    },
    {
      text: t('asset_group_emails'),
      key: '{#asset.assetGroupEmails#}',
    },
  ]
}
if (props.moduleName === Constants.AUTO_TICKET_CREATE) {
  options = [
    {
      text: t('assigned_technician_group'),
      key: '{#technician.group.email#}',
    },
    {
      text: t('assigned_technician'),
      key: '{#technician.email#}',
    },
  ]
}
if (props.moduleName === Constants.AUTO_TASK_CREATE) {
  options = [
    {
      text: t('assigned_technician_group'),
      key: '{#task.technician.group.email#}',
    },
    {
      text: t('assigned_technician'),
      key: '{#task.owneremail#}',
    },
  ]
}
if (props.moduleName === Constants.CONTRACT) {
  options = [
    {
      text: t('assigned_owner'),
      key: '{#contract.owneremail#}',
    },
  ]
}
if (props.moduleName === Constants.KNOWLEDGE) {
  options = [
    {
      text: tc('knowledge_folder_owner'),
      key: '{#knowledge.folder.owner.email#}',
    },
    {
      text: tc('knowledge_author'),
      key: '{#knowledge.author.email#}',
    },
  ]
}
if (
  props.moduleName === Constants.CI_FIELD_TRANSITION_HISTORY ||
  props.modelValue.moduleName === Constants.CMDB
) {
  options = [
    { text: t('managed_by_user'), key: '{#ci.managebyemail#}' },
    {
      text: t('managed_by_user_groups'),
      key: '{#ci.cimanageGroupEmails#}',
    },
    { text: t('ci_group_owners'), key: '{#ci.ciGroupOwner#}' },
    {
      text: t('ci_group_emails'),
      key: '{#ci.ciGroupEmails#}',
    },
    {
      text: t('used_by'),
      key: '{#ci.usedbyemail#}',
    },
  ]
}
const isTechnicianReplyNotification =
  props.modelValue.name === 'Notify recipients when Technician replies on the request'
if (isTechnicianReplyNotification) {
  options = [
    { text: tc('requester'), key: 'requester.email' },
    { text: t('cc_emails'), key: 'ccEmail' },
  ]
}
const allSubscriberData = options

const showSubscriberForm = computed(() => {
  return (
    isTechnicianReplyNotification ||
    [
      Constants.ASSET,
      Constants.ASSET_HARDWARE,
      Constants.ASSET_SOFTWARE,
      Constants.ASSET_NON_IT,
      Constants.ASSET_CONSUMABLE,
      Constants.SOFTWARE_LICENSE,
      Constants.AUTO_TICKET_CREATE,
      Constants.AUTO_TASK_CREATE,
      Constants.CONTRACT,
      Constants.QUANTITY_DETAILS,
      Constants.ALLOCATION_DETAIL,
      Constants.ASSET_FIELD_TRANSITION_HISTORY,
      Constants.CI_FIELD_TRANSITION_HISTORY,
      Constants.CMDB,
      Constants.KNOWLEDGE,
    ].indexOf(props.modelValue.moduleName) >= 0
  )
})

const showNoficationSchedule = computed(() => {
  return props.daysInputEnable || props.daysReminderEnable
})

const formData = computed({
  get() {
    return props.modelValue
  },
  set(v) {
    emit('update:modelValue', v)
  },
})
</script>
