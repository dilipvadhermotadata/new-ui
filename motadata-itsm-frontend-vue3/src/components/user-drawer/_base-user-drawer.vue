<template>
  <FlotoAnchorLink
    :class="{
      'cursor-text':
        disabled ||
        mainUser.systemUser ||
        userId === systemUserId ||
        user.id === systemUserId ||
        userId === guestUserId ||
        isAnonymizedUser,
      ...triggerClass,
    }"
    :style="
      disabled ||
      mainUser.systemUser ||
      userId === systemUserId ||
      user.id === systemUserId ||
      userId === guestUserId ||
      isAnonymizedUser
        ? { color: 'inherit' }
        : {}
    "
    @click="open"
  >
    <slot v-bind="{ open, close, mainUser }">
      <span class="flex items-center">
        <FlotoUserAvatar
          v-if="showAvatar && hasUser"
          :size="avatarSize"
          :avatar="(mainUser || {}).avatar"
          :style="{
            minWidth: `${avatarSize === 'small' ? 20 : size === 'medium' ? 30 : 20}px`,
          }"
        />
        <span class="mx-1">
          {{ mainUser.name || mainUser.email || mainUser.userLogOnName || defaultText }}
        </span>
      </span>
    </slot>
    <FlotoDrawer width="50%" :open="isOpen" :scrolled-content="false" @hide="close">
      <template #trigger>
        <span />
      </template>
      <template #title>
        {{ mainUser.name || mainUser.email || mainUser.userLogOnName }}
      </template>
      <FlotoContentLoader :loading="loading" class="h-100">
        <FlotoFixedView>
          <div v-if="!loading" class="h-100 flex flex-col">
            <div class="flex flex-col">
              <div class="flex items-center">
                <div>
                  <FlotoUserAvatar :size="70" :avatar="fullUser.avatar" />
                </div>
                <div class="ml-4">
                  <h3 class="mb-0">
                    {{ fullUser.nameWithArchive }}
                  </h3>
                  <small v-if="fullUser.email">
                    <a :href="`mailto:${fullUser.email}`">{{ fullUser.email }}</a>
                  </small>
                  <small v-else>
                    {{ fullUser.userLogOnName }}
                  </small>
                  &nbsp;(
                  <template v-if="fullUser.userType === 'requester'">
                    <small>
                      {{ fullUser.verified ? t('verified') : t('unverified') }}
                      {{ tc('requester') }}
                    </small>
                  </template>
                  <template v-else>
                    <small>{{ tc('technician') }}</small>
                  </template>
                  )
                  <MTag
                    v-if="fullUser.vip"
                    size="large"
                    variant="orange"
                    :closable="false"
                    class="ml-2"
                  >
                    {{ t('vip') }}
                  </MTag>
                </div>
              </div>
              <MTab v-model:activeKey="currentTab" class="!mt-2">
                <MTabPane key="profile" :tab="t('profile')" />
                <MTabPane
                  v-if="hasRequestModule"
                  key="recent_requests"
                  :tab="`${tc('recent_request', 2)}`"
                />
                <MTabPane v-if="hasAssetModule" key="assets" :tab="t('assets')" />
                <MTabPane v-if="hasCmdbModule" key="ci" :tab="t('ci')" />
              </MTab>
            </div>
            <div class="flex-1 min-h-0 overflow-hidden">
              <FlotoScrollView class="h-full">
                <UserProfile v-if="currentTab === 'profile'" :user="fullUser" />
                <UserAssets
                  v-if="currentTab === 'assets'"
                  :key="currentTab"
                  :module-name="constants.ASSET"
                  :user="fullUser"
                />
                <UserAssets
                  v-if="currentTab === 'ci'"
                  :key="currentTab"
                  :module-name="constants.CMDB"
                  :user="fullUser"
                />
                <RecentRequests v-if="currentTab === 'recent_requests'" :user="fullUser" />
              </FlotoScrollView>
            </div>
          </div>
        </FlotoFixedView>
      </FlotoContentLoader>
    </FlotoDrawer>
  </FlotoAnchorLink>
</template>

<script setup>
import { computed, ref, watch } from 'vue'
import { useI18n } from '@/composables/useI18n'
import { useLicenseComputed } from '@/state/license'
import { useTechnicianComputed } from '@/state/technician'
import { usePreferenceComputed } from '@/state/preference'
import { getGlobalUserApi } from '@/modules/users/users-api'
import constants from '@/constants'
import UserProfile from './user-profile.vue'
import UserAssets from './user-assets.vue'
import RecentRequests from './recent-requests.vue'

defineOptions({ name: 'FlotoUserDrawer' })

const props = defineProps({
  disabled: { type: Boolean, default: false },
  user: {
    type: Object,
    default: () => ({}),
  },
  triggerClass: {
    type: Object,
    default: () => ({}),
  },
  userId: { type: Number, default: undefined },
  immediateApiCall: { type: Boolean, default: true },
  syncDataWithTrigger: { type: Boolean, default: true },
  showAvatar: { type: Boolean, default: false },
  size: {
    type: [String, Number],
    default: 'medium',
  },
  defaultText: { type: String, default: undefined },
})

const systemUserId = -93102
const guestUserId = -93103
const isOpen = ref(false)
const loading = ref(true)
const currentTab = ref('profile')
const fullUser = ref({ ...props.user })

const { technician } = useTechnicianComputed()
const { t, tc } = useI18n()
const { availableModules } = useLicenseComputed()
const { myAllowedModules } = usePreferenceComputed()

const avatarSize = computed(() => {
  if (props.size && /^\d+$/.test(props.size)) {
    return props.size
  }
  if (props.size === 'large') {
    return 30
  }
  return 20
})

const mainUser = computed(() => fullUser.value)

// An unset user field must not render the generic placeholder avatar; keying
// off the ids rather than the resolved user keeps it from flickering in.
const hasUser = computed(() =>
  Boolean(props.userId || props.user?.id || fullUser.value?.id || fullUser.value?.name)
)

const hasAssetModule = computed(() => {
  return (
    availableModules.value.indexOf(constants.ASSET) >= 0 &&
    myAllowedModules.value.indexOf(constants.ASSET) >= 0
  )
})

const hasCmdbModule = computed(() => {
  return (
    availableModules.value.indexOf(constants.CMDB) >= 0 &&
    myAllowedModules.value.indexOf(constants.CMDB) >= 0
  )
})

const hasRequestModule = computed(() => {
  return availableModules.value.indexOf(constants.REQUEST) >= 0
})

const isAnonymizedUser = computed(
  () => mainUser.value?.name?.includes(`(${tc('anonymized')})`) ?? false
)

// Watch user prop (matches Vue 2 watch with immediate + deep)
watch(
  () => props.user,
  (newUser) => {
    if (props.syncDataWithTrigger) {
      fullUser.value = {
        ...fullUser.value,
        ...newUser,
      }
    }
  },
  { deep: true, immediate: true }
)

// Resolve user immediately during setup (equivalent to Vue 2 created())
if (
  (props.userId && props.immediateApiCall) ||
  props.userId === systemUserId ||
  props.userId === guestUserId
) {
  let user = {}
  if (props.userId === systemUserId) {
    user = { name: 'System' }
  } else if (props.userId === guestUserId) {
    user = { name: 'Guest User' }
  } else {
    user = technician.value(props.userId)
  }
  if ((user && user.id) || props.userId === systemUserId || props.userId === guestUserId) {
    fullUser.value = user
    loading.value = false
  } else {
    getGlobalUserApi(props.userId, { archived: true }).then((user) => {
      fullUser.value = user
      loading.value = false
    })
  }
}

const open = () => {
  if (props.disabled) return
  if (fullUser.value.systemUser) return
  if (
    props.userId === systemUserId ||
    props.userId === guestUserId ||
    props.user.id === systemUserId
  )
    return
  if (isAnonymizedUser.value) return
  isOpen.value = true
  loading.value = true
  getProfile()
}

const close = () => {
  isOpen.value = false
}

const getProfile = () => {
  const userId = props.immediateApiCall ? mainUser.value.id : props.userId
  return getGlobalUserApi(userId, { archived: true })
    .then((user) => {
      fullUser.value = props.syncDataWithTrigger ? user : { ...user, name: props.user.name }
      loading.value = false
    })
    .catch(() => {
      isOpen.value = false
    })
}
</script>
