<template>
  <FlotoAnchorLink :aria-label="`${t('create_type', { type: tc(type) })}`" @click="trigger">
    <slot>
      <span id="add-vendor-link"> {{ t('create_type', { type: tc(type) }) }} </span>
    </slot>
    <FlotoDrawer ref="drawer" :open="isDrawerOpen" width="75%" @hide="cancelAction">
      <template #title> {{ t('create_type', { type: tc(type) }) }} </template>
      <UserForm
        ref="formRef"
        :default-value="defaultUser"
        :processing="processing"
        :type="type"
        :excluded="['mfa_enrolled']"
        @submit="handleSubmit"
      />
      <template #actions="{ hide }">
        <MButton
          id="add-update-btn"
          type="submit"
          :loading="processing"
          class="mx-1"
          @click="submitForm"
        >
          {{ tc('create') }}
        </MButton>
        <MButton id="canel-btn" variant="default" class="mx-1" @click="hide">
          {{ tc('cancel') }}
        </MButton>
      </template>
    </FlotoDrawer>
  </FlotoAnchorLink>
</template>

<script setup>
import { ref, computed } from 'vue'
import Bus from '@utils/emitter'
import CloneDeep from 'lodash/cloneDeep'
import { useOrganizationComputed } from '@/state/organization/helpers'
import UserForm from '@/modules/users/components/user-form.vue'
import { createUserApi } from '@modules/users/users-api'
import { useI18n } from '@/composables/useI18n'

defineOptions({
  name: 'UserCreateDrawer',
})

const props = defineProps({
  name: { type: String, default: '' },
})

const { t, tc } = useI18n()
const { organization, defaultTimeZone } = useOrganizationComputed()

// Constants
const type = 'requester'
const defaultData = { address: {} }

// Reactive state
const isDrawerOpen = ref(false)
const formData = ref({})
const processing = ref(false)

// Template refs
const drawer = ref(null)
const formRef = ref(null)

// Computed
const defaultUser = computed(() => ({
  name: props.name,
  allowToLogin: true,
  timezone: defaultTimeZone.value,
  userType: 'requester',
  allowDelegateApproval: true,
  dateTimeFormat: organization.value.dateTimeFormat,
  dateFormat: organization.value?.dateFormat,
  timeFormat: organization.value?.timeFormat,
}))

// Methods
function trigger() {
  setTimeout(() => {
    isDrawerOpen.value = true
    setTimeout(() => {
      if (formRef.value) {
        formRef.value.generateProfilePic()
      }
    }, 300)
  }, 400)
  formData.value = CloneDeep(defaultData)
}

function cancelAction() {
  isDrawerOpen.value = false
}

function submitForm() {
  formRef.value.submit()
}

function handleSubmit(user) {
  processing.value = true
  return createUserApi(type, user)
    .then((data) => {
      Bus.emit('app:form:reqeusteremail:user:create', data)
      isDrawerOpen.value = false
    })
    .finally(() => (processing.value = false))
}
</script>
