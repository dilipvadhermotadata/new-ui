<template>
  <div class="flex flex-col flex-1 min-w-0 h-full">
    <div class="box-header flex justify-between items-center min-w-0">
      <div class="box-title flex pb-1">{{ t('announcement', 2) }}</div>
      <div class="box-action">
        <FlotoLink
          v-if="announcements && announcements.length > (allAnnouncements?.length || 0)"
          :to="viewAllLink"
        >
          <MIcon name="view-more" size="lg" class="text-light" />
        </FlotoLink>
        <MIcon v-else name="announcement" size="lg" class="text-light" />
      </div>
    </div>
    <MDivider class="!mt-1 !my-4 !lightest" />
    <MRow class="flex-no-wrap flex-col min-w-0">
      <MCol
        v-for="(announcement, index) in allAnnouncements"
        :key="announcement.id"
        :size="12"
        class="mb-4 flex flex-col announcement-item"
      >
        <div class="flex min-w-0">
          <div class="time-box">
            <div class="month">{{ Moment(announcement.updatedAt).format('MMM') }}</div>
            <div class="date">{{ Moment(announcement.updatedAt).format('DD') }}</div>
          </div>
          <div class="flex flex-1 flex-col min-w-0 mx-2">
            <a class="item-name text-ellipsis min-w-0" @click="viewAnnouncement(announcement)">
              <span class="text-ellipsis">
                {{ announcement.name }}
              </span>
            </a>
            <small
              v-if="(announcement.owner || {}).name"
              class="item-creater text-ellipsis flex items-center"
            >
              <FlotoUserAvatar :size="20" :user-id="(announcement.owner || {}).id" />
              <span class="text-neutral ml-1">
                {{ (announcement.owner || {}).name }}
              </span>
            </small>
          </div>
        </div>
      </MCol>
    </MRow>
    <FlotoDrawer
      :open="Boolean(currentAnnouncement)"
      :scrolled-content="false"
      @hide="currentAnnouncement = null"
    >
      <template v-if="currentAnnouncement" v-slot:title>
        <div class="flex items-center">
          <MIcon name="bullhorn" size="lg" class="me-2" />
          {{ t('announcement') }}
        </div>
      </template>
      <AnnouncementView v-if="currentAnnouncement" :announcement="currentAnnouncement" />
      <template v-if="currentAnnouncement" v-slot:actions="{ hide }">
        <MButton variant="default" @click="hide">{{ t('close') }}</MButton>
      </template>
    </FlotoDrawer>
  </div>
</template>

<script setup>
import { ref, computed, onMounted } from 'vue'
import Moment from 'moment'
import AnnouncementView from '@components/announcement/announcement-view.vue'
import { useTechnicianComputed, useTechnicianMethods } from '@state/technician/helpers'
import { useAuthComputed } from '@state/auth/helpers'
import { usePreferenceComputed } from '@state/preference/helpers'
import { useI18n } from '@/composables/useI18n'

defineOptions({
  name: 'AnnouncementCard',
})

// Props
const props = defineProps({
  announcements: { type: Array, required: true, default: () => [] },
  viewAllLink: { type: Object, required: true },
})

// Composables
const { t } = useI18n()
const { user, loggedIn } = useAuthComputed()
const { technician } = useTechnicianComputed()
const { theme } = usePreferenceComputed()
const { fetchTechnicians } = useTechnicianMethods()

// Reactive data
const currentAnnouncement = ref(null)

// Computed properties
const allAnnouncements = computed(() => {
  if (!props.announcements || !Array.isArray(props.announcements)) {
    return []
  }
  return props.announcements.slice(0, 4).map((a) => ({ ...a, owner: owner(a.createdBy) }))
})

// Methods
const owner = (id) => {
  if (id === -93102) {
    return {
      name: t('system'),
    }
  }
  // technician is a getter that returns a function
  return technician.value(id) || {}
}

const viewAnnouncement = (a) => {
  currentAnnouncement.value = a
}

// Lifecycle
onMounted(() => {
  if (loggedIn.value) fetchTechnicians()
})
</script>

<style lang="less" scoped>
.box-header {
  & .box-title {
    font-size: 0.898rem !important;
    font-weight: 500 !important;
    color: var(--primary-alt) !important;
  }

  & .box-action {
    color: var(--primary) !important;
  }
}

.announcement-item {
  padding-bottom: 0.75rem !important;
  border-bottom: 1px solid var(--neutral-lightest) !important;
}

.item-name {
  // font-weight: 500;
  color: var(--text-color) !important;
}

.item-creater {
  color: var(--primary) !important;
}

.time-box {
  display: flex;
  flex-direction: column;
  align-self: center;
  border-radius: 0.25rem;
  align-items: center;
  justify-content: center;
  padding: 0.5rem;

  width: 41px;
  height: 41px;
  color: var(--primary-alt);
  border: 1px solid var(--primary-alt);

  & .month {
    font-size: 10px;
    line-height: 15px;
  }

  & .date {
    font-size: 16px;
    font-weight: 500;
    line-height: 16px;
  }
}
</style>
