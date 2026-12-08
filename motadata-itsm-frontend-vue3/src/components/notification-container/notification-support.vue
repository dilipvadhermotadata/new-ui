<template>
  <FlotoDrawer :open="isOpen" :scrolled-content="false" @hide="isOpen = false">
    <template v-slot:trigger>
      <a @click="handleOpen">
        <MBadge :count="count">
          <MButton
            id="notification-btn"
            class="text-neutral-light admin-page-link"
            variant="transparent"
            :aria-label="t('notifications')"
          >
            <template #icon>
              <MIcon name="bell" size="lg" />
            </template>
          </MButton>
        </MBadge>
      </a>
    </template>

    <template v-slot:title>
      <span class="text-neutral">{{ t('notifications') }} </span>
    </template>
    <template v-slot:afterTitle>
      <div class="flex justify-end">
        <div class="flex justify-between items-center px-2">
          <div v-if="notificationItems.length">
            <div>
              <a class="text-right mb-1 md-text-xs px-1 font-normal" @click="markAllAsRead">
                {{ t('mark_all_as_read') }}
              </a>
              <span class="mx-1 border-right"></span>
              <a class="text-right mb-1 md-text-xs px-1 font-normal" @click="clearAllNotification">
                {{ t('clear_all') }}
              </a>
            </div>
          </div>
        </div>
        <div class="flex justify-end !mr-4">
          <NotificationSetting />
        </div>
      </div>
    </template>
    <MRow class="h-100">
      <MCol class="flex flex-col h-100" style="padding: 0 !important">
        <MTab v-model:activeKey="activeTab" class="!px-3">
          <MTabPane key="unread" :tab="t('unread')" />
          <MTabPane key="all" :tab="t('all')" />
        </MTab>
        <FlotoScrollView>
          <div class="!mr-2 !flex-col !flex">
            <MRow :gutter="0" class="!flex-1 !text-left">
              <MCol class="flex flex-col">
                <FlotoCrudContainer
                  ref="crudContainer"
                  :key="activeTab"
                  :fetch-fn="getNotifications"
                  :per-page="20"
                  :scrollable="false"
                  :update-fn="updateNotifications"
                  :delete-fn="deleteNotifications"
                  :paging="false"
                >
                  <template v-slot:list-items="{ items, update, remove, removeItem }">
                    <div
                      v-for="item in items"
                      :key="item.id"
                      class="hierarchy-item !flex !items-center"
                    >
                      <div
                        class="notification-item-container !flex !flex-1 !items-center !min-w-0 !mr-0 with-bg"
                      >
                        <Item
                          :item="item"
                          type="notification"
                          @remove="remove(item)"
                          @markAsRead="markAsRead(item, update, removeItem)"
                          @open="markAsReadOnOpen(item, update, removeItem)"
                        />
                      </div>
                    </div>
                  </template>
                </FlotoCrudContainer>
              </MCol>
            </MRow>
          </div>
        </FlotoScrollView>
      </MCol>
    </MRow>
    <template v-slot:actions="{ hide }">
      <MButton variant="default" @click="hide">
        {{ t('close') }}
      </MButton>
    </template>
  </FlotoDrawer>
</template>

<script setup>
import { computed, ref } from 'vue'
import { useI18n } from '@/composables/useI18n'
import NotificationSetting from './notification-setting.vue'
import {
  getNotificationsApi,
  removeNotificationsApi,
  markAsReadNotificationsApi,
  markAllAsReadNotificationsApi,
  clearAllNotificationsApi,
} from './notification-support-api'
import Item from './single-item.vue'

defineOptions({
  name: 'NotificationSupport',
})

// Props
const props = defineProps({
  count: { type: Number, default: 0 },
})

// Emits
const emit = defineEmits(['onUpdateCount'])

// i18n
const { t } = useI18n()

// Reactive data
const isOpen = ref(false)
const notificationItems = ref([])
const crudContainer = ref(null)
const activeTab = ref('unread')
// The list asks for the next page by page number; items deleted (any tab) or read off the Unread
// tab have left the server's list, so the next request has to start that many rows earlier.
let leftServerList = 0

const isUnreadTab = computed(() => activeTab.value === 'unread')

// Methods
const handleOpen = () => {
  isOpen.value = true
  emit('onUpdateCount')
}

const getNotifications = (pageSize, offset) => {
  if (!offset) {
    leftServerList = 0
  }
  const start = offset - leftServerList
  const request = isUnreadTab.value
    ? getNotificationsApi(pageSize, start, false)
    : getNotificationsApi(pageSize, start)
  return request.then((res) => {
    notificationItems.value = res.items
    return res
  })
}

const deleteNotifications = (item) => {
  return removeNotificationsApi(item).then((res) => {
    leftServerList += 1
    return res
  })
}

// The dot toggles read state; everything in Unread is unread, so there it reads and leaves the list
const markAsRead = (item, updateFn, removeItem) => {
  return updateFn(item).then(() => {
    if (isUnreadTab.value) {
      leftServerList += 1
      removeItem(item)
    }
  })
}

const markAsReadOnOpen = (item, updateFn, removeItem) => {
  return item.read ? Promise.resolve() : markAsRead(item, updateFn, removeItem)
}

const updateNotifications = (item) => {
  return markAsReadNotificationsApi(item)
}

const markAllAsRead = () => {
  return markAllAsReadNotificationsApi().then(() => refresh())
}

const clearAllNotification = () => {
  return clearAllNotificationsApi().then(() => refresh())
}

const refresh = () => {
  if (crudContainer.value) {
    crudContainer.value.refresh()
  }
}
</script>

<style lang="less" scoped>
.hierarchy-item {
  padding: 0 !important;

  .notification-item-container {
    min-height: 40px;
    padding: 0.5rem 0.75rem;
    margin-right: 0;
    font-weight: 400;
    border-bottom: 1px solid var(--border-color);

    &:hover {
      background-color: var(--neutral-lightest);
      cursor: pointer;
    }
  }
}
</style>
