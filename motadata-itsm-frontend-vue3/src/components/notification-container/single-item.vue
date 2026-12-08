<template>
  <div class="flex flex-1 items-center notification-drawer" @click="$emit('open', item)">
    <MRow :style="{ flex: 1, alignItems: 'center' }">
      <MCol :size="12">
        <div class="flex flex-grow justify-between items-start min-w-0">
          <!-- Unread dot always shows; the read ring only on row hover, keeping its space -->
          <HoverableAction :disabled="!item.read" class="flex items-center !mt-2 !mr-2">
            <MTooltip placement="right">
              <template v-slot:trigger>
                <MIcon
                  name="circle"
                  :type="item.read ? 'fal' : 'fas'"
                  class="!ml-2 !mt-1 cursor-pointer"
                  :class="item.read ? 'text-neutral-light' : 'text-primary'"
                  size="xs"
                  @click.stop="$emit('markAsRead', item)"
                ></MIcon>
              </template>
              <span>{{ item.read ? t('mark_as_unread') : t('mark_as_read') }}</span>
            </MTooltip>
          </HoverableAction>
          <FlotoUserAvatar
            show-tooltip
            :size="20"
            style="min-width: 20px"
            class="!mt-2 !mr-2 !mb-0"
            :user-id="item.performerType === 'user' ? item.performerId : 0"
          />
          <div class="flex flex-col flex-1 min-w-0">
            <div
              class="flex items-center !mr-1 !mt-1 cursor-pointer"
              :class="item.read ? 'font-normal' : 'font-semibold'"
            >
              <NotificationTitle :text="item.title" :links="item.links" />
            </div>
            <div class="flex justify-between text-neutral-light !font-normal">
              <div class="md-text-xs">
                {{ datetime(item.createdTime) }} ({{ formatTimeAgo(item.createdTime) }})
              </div>
              <div
                v-if="!isPortalLogin && ((item.metadata || {}).objectData || {}).statusId"
                :style="{ marginRight: '-16px' }"
              >
                <FlotoStatusPicker
                  :disabled="true"
                  :model-value="((item.metadata || {}).objectData || {}).statusId"
                  :module-name="getModuleName"
                  as-tag
                />
              </div>
            </div>
          </div>
          <HoverableAction v-if="!disabled" @click.stop>
            <template v-slot="{ stickAction, unstickAction }">
              <FlotoDeleteBtn
                :message="
                  t('confirm_remove_item', {
                    item: `${t(type)}`,
                  })
                "
                @trigger="stickAction"
                @cancel="unstickAction"
                @confirm="$emit('remove', item)"
              >
                <MIcon name="times" class="cursor-pointer text-neutral-light"></MIcon>
              </FlotoDeleteBtn>
            </template>
          </HoverableAction>
        </div>
      </MCol>
    </MRow>
  </div>
</template>

<script setup>
import { computed } from 'vue'
import { useI18n } from '@/composables/useI18n'
import constants from '@/constants'

// Import Pinia stores
import { useAuthStore } from '@state/auth/authStore'

// Import components
import HoverableAction from '@components/hoverable-action.vue'
import NotificationTitle from './notification-title.vue'
import datetime from '@/filters/datetime'

defineOptions({
  name: 'Item',
})

// Props
const props = defineProps({
  item: { type: Object, required: true },
  type: { type: String, default: 'item' },
  disabled: { type: Boolean, default: false },
})

// Emits
const emit = defineEmits(['markAsRead', 'remove', 'open'])

// i18n
const { t } = useI18n()

// Stores
const authStore = useAuthStore()

// Computed properties from stores
const isPortalLogin = computed(() => authStore.isPortalLogin)

// Computed properties
const getModuleName = computed(() => {
  if (
    [
      constants.ASSET_HARDWARE,
      constants.ASSET_SOFTWARE,
      constants.ASSET_NON_IT,
      constants.ASSET_CONSUMABLE,
    ].indexOf(props.item.refModel) >= 0
  ) {
    return constants.ASSET
  }
  return props.item.refModel
})

const formatTimeAgo = (date) => {
  // This would need to be replaced with your actual timeago formatting logic
  // or a library like timeago.js
  const now = new Date()
  const past = new Date(date)
  const diffInSeconds = Math.floor((now - past) / 1000)

  if (diffInSeconds < 60) return 'just now'
  if (diffInSeconds < 3600) return `${Math.floor(diffInSeconds / 60)}m ago`
  if (diffInSeconds < 86400) return `${Math.floor(diffInSeconds / 3600)}h ago`
  return `${Math.floor(diffInSeconds / 86400)}d ago`
}
</script>
