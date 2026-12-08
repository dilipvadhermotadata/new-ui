<template>
  <div class="w-full p-12">
    <MRow class="flex justify-center">
      <MCol :span="24">
        <div class="mb-8 text-center">
          <h1 class="font-semibold text-neutral-darkest mb-2">
            {{ t('technician_invite') }}
          </h1>
          <h5 class="text-light m-0">
            {{ t('invite_technician_description') }}
          </h5>
        </div>
        <div
          v-if="showEmailWarning"
          class="border border-error bg-error-lightest text-error rounded-md px-4 py-3 flex items-center justify-between mb-6"
        >
          <div class="flex items-start gap-3">
            <MIcon name="exclamation-triangle" class="text-error mt-0.5" />
            <div>
              <p class="text-sm font-semibold m-0">
                {{ t('email_not_configured') }}
              </p>
              <p class="text-xs text-error m-0">
                {{ t('email_not_configured_message') }}
              </p>
            </div>
          </div>
          <MButton class="button-error" size="small" @click="$emit('goto-email-setup')">
            {{ t('configure_now') }}
          </MButton>
        </div>
        <div class="bg-white border border-neutral-lighter rounded-lg p-6 mb-6">
          <FlotoForm ref="formRef" layout="vertical" @submit="sendInvite">
            <MRow :gutter="16">
              <MCol :span="8">
                <FlotoFormItem
                  v-model="inviteForm.name"
                  label="Name"
                  required
                  rules="required"
                  validation-label="name"
                >
                  <MInput v-model:value="inviteForm.name" />
                </FlotoFormItem>
              </MCol>
              <MCol :span="8">
                <FlotoFormItem
                  v-model="inviteForm.email"
                  label="Email"
                  required
                  rules="required|email"
                  validation-label="email"
                >
                  <MInput v-model:value="inviteForm.email" />
                </FlotoFormItem>
              </MCol>
              <MCol :span="8">
                <FlotoFormItem
                  v-model="inviteForm.roles"
                  label="Roles"
                  required
                  rules="required"
                  validation-label="roles"
                >
                  <FlotoDropdownPicker
                    v-model="inviteForm.roles"
                    as-input
                    multiple
                    class="w-full"
                    :options="roleOptions"
                  />
                </FlotoFormItem>
              </MCol>
            </MRow>
            <template #submit>
              <div class="text-right">
                <MButton
                  variant="primary"
                  type="submit"
                  :loading="sendingInvite"
                  :disabled="isSendInviteDisabled"
                >
                  {{ t('send_invites') }}
                </MButton>
              </div>
            </template>
          </FlotoForm>
        </div>

        <div
          v-if="invitedUsers.length > 0"
          class="bg-white border border-neutral-lighter rounded-lg p-6 mb-6"
        >
          <h3 class="text-lg font-semibold text-neutral-darkest mb-4">
            {{ t('invitation_sent') }}
          </h3>
          <div class="overflow-auto">
            <table class="w-full text-left border-b border-neutral-lighter rounded-lg">
              <thead>
                <tr class="text-neutral uppercase text-xs">
                  <th class="px-4 py-2 border-b border-neutral-lighter">
                    {{ t('name') }}
                  </th>
                  <th class="px-4 py-2 border-b border-neutral-lighter">
                    {{ t('email') }}
                  </th>
                  <th class="px-4 py-2 border-b border-neutral-lighter">
                    {{ t('roles') }}
                  </th>
                  <th class="px-4 py-2 border-b border-neutral-lighter text-center">
                    {{ t('actions') }}
                  </th>
                </tr>
              </thead>
              <tbody>
                <tr
                  v-for="invite in tableInvites"
                  :key="invite.email"
                  class="text-neutral-darkest text-sm"
                >
                  <td class="px-4 py-2 border-b border-neutral-lighter">
                    {{ invite.name }}
                  </td>
                  <td class="px-4 py-2 border-b border-neutral-lighter">
                    <span class="text-neutral">{{ invite.email }}</span>
                  </td>
                  <td class="px-4 py-2 border-b border-neutral-lighter">
                    <div class="max-w-[240px]">
                      <template v-if="invite.roleNames.length">
                        <MTooltip :title="invite.roleNames.join(', ')">
                          <template #trigger>
                            <span
                              class="block truncate"
                              :class="{ 'text-neutral': invite.cancelled }"
                            >
                              {{ invite.roleNames.join(', ') }}
                            </span>
                          </template>
                        </MTooltip>
                      </template>
                      <span v-else>-</span>
                    </div>
                  </td>
                  <td class="px-4 py-2 border-b border-neutral-lighter text-center">
                    <MButton
                      variant="text"
                      type="danger"
                      class="button-error !border-none"
                      size="small"
                      :disabled="invite.cancelled"
                      @click="removeInvite(invite)"
                    >
                      <MIcon name="times" class="text-secondary-red" />
                    </MButton>
                  </td>
                </tr>
              </tbody>
            </table>
          </div>
        </div>
      </MCol>
    </MRow>
  </div>
</template>

<script setup>
import { ref, reactive, computed, onMounted } from 'vue'
import { getRolesApi } from '@/modules/roles/roles-api'
import { useI18n } from '@/composables/useI18n'
import { useNotifications } from '@/composables/useNotifications'
import { sendTechnicianInviteApi, cancelTechnicianInviteApi } from '../api'

const { t } = useI18n()
const { errorNotification, successNotification } = useNotifications()

defineOptions({
  name: 'TechnicianInviteStep',
})

const emit = defineEmits(['next', 'back', 'technician-invites-updated', 'goto-email-setup'])

const props = defineProps({
  isEmailSetupCompleted: { type: Boolean, default: false },
})
const formRef = ref(null)
const sendingInvite = ref(false)
const isSendInviteDisabled = computed(
  () => sendingInvite.value || props.isEmailSetupCompleted !== true
)

// Invite form
const inviteForm = reactive({
  name: '',
  email: '',
  roles: [],
})

// Roles dropdown options
const roles = ref([])
const roleOptions = computed(() =>
  roles.value.map((role) => ({
    ...role,
    text: role.text || role.name,
    value: role.id,
    key: role.key ?? role.id,
  }))
)
const roleNameMap = computed(() => {
  const map = new Map()
  roles.value.forEach((role) => {
    map.set(role.id, role.text || role.name || role.id)
  })
  return map
})

onMounted(async () => {
  try {
    const { items } = await getRolesApi(null, 1000, 0, { fullobject: false })
    roles.value = (items || []).map((role) => ({
      ...role,
      key: role.id,
      text: role.text || role.name,
    }))
  } catch (e) {
    roles.value = []
  }
})

// Table columns
const columns = [
  {
    title: 'Name',
    dataIndex: 'name',
    key: 'name',
  },
  {
    title: 'Email',
    dataIndex: 'email',
    key: 'email',
  },
  {
    title: 'Roles',
    dataIndex: 'roles',
    key: 'roles',
  },
  {
    title: 'Invite Token',
    dataIndex: 'uarToken',
    key: 'uarToken',
    width: 200,
  },
  {
    title: 'Actions',
    key: 'actions',
    width: 100,
    align: 'center',
  },
]

// Invited users - loaded from wizard state or empty initially
const invitedUsers = ref([])
const tableInvites = computed(() =>
  invitedUsers.value.map((invite) => {
    const roleNames = (invite.roleIds || []).map((id) => roleNameMap.value.get(id)).filter(Boolean)
    return {
      ...invite,
      roleNames,
    }
  })
)

const showEmailWarning = computed(() => props.isEmailSetupCompleted !== true)

// Methods
const sendInvite = async () => {
  if (sendingInvite.value) return

  if (formRef.value) {
    try {
      await formRef.value.validate()
    } catch (error) {
      return
    }
  }

  if (!inviteForm.roles.length) {
    return
  }

  // Check if email already exists in invited users
  const emailExists = invitedUsers.value.some(
    (user) => user.email?.toLowerCase() === inviteForm.email?.toLowerCase()
  )
  if (emailExists) {
    errorNotification({
      message: t('error'),
      description: t('email_already_invited', { email: inviteForm.email }),
      key: 'duplicate-email-error',
    })
    return
  }

  const payload = {
    name: inviteForm.name,
    email: inviteForm.email,
    roleIds: [...inviteForm.roles],
  }

  try {
    sendingInvite.value = true
    const response = await sendTechnicianInviteApi(payload)

    const inviteRecord = {
      id: response?.id || '',
      name: response?.name || inviteForm.name,
      email: response?.email || inviteForm.email,
      roleIds: Array.isArray(response?.roleIds) ? response.roleIds : [...inviteForm.roles],
      uarToken: response?.uarToken || '',
      cancelled: false,
    }

    invitedUsers.value.push(inviteRecord)

    // Notify parent about updated invites
    emit('technician-invites-updated', getInvitedUsers())

    // Reset form without showing validation states
    if (formRef.value?.reset) {
      formRef.value.reset()
    } else if (formRef.value?.resetField) {
      formRef.value.resetField('name')
      formRef.value.resetField('email')
      formRef.value.resetField('roles')
    }
    inviteForm.name = ''
    inviteForm.email = ''
    inviteForm.roles = []
  } catch (error) {
    errorNotification({
      message: t('error'),
      description: error?.response?.data?.userMessage || error?.message || t('error'),
      key: 'technician-invite-error',
    })
  } finally {
    sendingInvite.value = false
  }
}

const removeInvite = async (record) => {
  if (!record) return

  try {
    const response = await cancelTechnicianInviteApi({
      email: record.email,
      uarToken: record.uarToken,
    })

    const success = response?.success ?? true
    const message =
      response?.message ||
      (success ? t('technician_invite_cancelled_successfully') : t('failed_to_cancel_invite'))

    // Always update the cancelled flag in the local state
    const target = invitedUsers.value.find((user) => user.email === record.email)
    if (target) {
      target.cancelled = true
      emit('technician-invites-updated', getInvitedUsers())
    }

    if (success) {
      successNotification({
        message: t('success'),
        description: message,
        key: 'technician-invite-cancel-success',
      })
    } else {
      // Show error message but still update the cancelled flag
      errorNotification({
        message: t('error'),
        description: message,
        key: 'technician-invite-cancel-error',
      })
    }
  } catch (error) {
    const message = error?.response?.data?.message || error?.message || 'Failed to cancel invite'

    // Still update the cancelled flag even if API call fails
    const target = invitedUsers.value.find((user) => user.email === record.email)
    if (target) {
      target.cancelled = true
      emit('technician-invites-updated', getInvitedUsers())
    }

    errorNotification({
      message: t('error'),
      description: message,
      key: 'technician-invite-cancel-error',
    })
  }
}

// Expose method to get invited users data for wizard state
const getInvitedUsers = () => {
  return invitedUsers.value.map((user) => ({
    id: user.id || '',
    name: user.name || '',
    email: user.email || '',
    roleIds: Array.isArray(user.roleIds) ? [...user.roleIds] : [],
    uarToken: user.uarToken || '',
    cancelled: !!user.cancelled,
  }))
}

// Method to load invited users from wizard state
const loadInvitedUsers = (users) => {
  if (Array.isArray(users) && users.length > 0) {
    invitedUsers.value = users.map((user) => ({
      id: user.id || '',
      name: user.name || '',
      email: user.email || '',
      roleIds: Array.isArray(user.roleIds) ? [...user.roleIds] : [],
      uarToken: user.uarToken || '',
      cancelled: !!user.cancelled,
    }))
  }
}

defineExpose({
  getInvitedUsers,
  loadInvitedUsers,
})
</script>

<style lang="less" scoped>
// No custom styles - using Tailwind utility classes
</style>
