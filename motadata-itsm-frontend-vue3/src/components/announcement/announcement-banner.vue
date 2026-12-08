<template>
  <Transition name="placeholder">
    <MRow v-if="allAnnouncements.length" class="flex-1" :gutter="0">
      <MCol :size="12" class="px-3 pt-1 announcement-container rounded relative">
        <MRow>
          <MCol>
            <h4 class="mb-2 text-primary-alt font-semibold">
              {{ t('announcement', 2) }}
            </h4>
          </MCol>
        </MRow>
        <MRow class="flex-no-wrap">
          <MCol class="flex flex-col min-w-0">
            <MRow class="flex-1 min-w-0" :class="{ 'flex-col': vertical }">
              <MCol
                v-for="(announcement, index) in allAnnouncements"
                :key="announcement.id"
                class="flex-1 min-w-0 mb-2"
                :class="{
                  'border-right': index !== 2 && allAnnouncements.length > 1 && !vertical,
                }"
              >
                <FlotoAnchorLink
                  :aria-label="announcement.name"
                  @click="viewAnnouncement(announcement)"
                >
                  <h5 class="mb-0 font-semibold text-ellipsis">
                    {{ announcement.name }}
                  </h5>
                </FlotoAnchorLink>
                <small class="text-ellipsis block text-color">
                  {{ t('by') }}: {{ (announcement.owner || {}).name }} &nbsp;
                  {{ formatDateTime(announcement.updatedAt) }}
                </small>
              </MCol>
            </MRow>
            <MRow v-if="announcements.length > allAnnouncements.length" class="my-2">
              <MCol>
                <FlotoLink :to="viewAllLink" as-button outline>
                  {{ t('view_all') }}
                </FlotoLink>
              </MCol>
            </MRow>
          </MCol>
          <MCol class="relative"> </MCol>
        </MRow>
        <div
          class="absolute"
          style="bottom: 0; height: 100%; max-height: 100px"
          :style="
            isRtl
              ? chatEnabled && vertical
                ? { left: '83px' }
                : { left: '0', right: 'unset' }
              : chatEnabled && vertical
                ? { right: '83px' }
                : { right: '0', left: 'unset' }
          "
        >
          <Banner class="h-full" />
        </div>
      </MCol>
      <FlotoDrawer
        :open="Boolean(currentAnnouncement)"
        :scrolled-content="false"
        @hide="currentAnnouncement = null"
      >
        <template v-if="currentAnnouncement" #title>
          <div class="flex items-center">
            <MIcon name="bullhorn" size="lg" class="mr-2" />
            {{ t('announcement') }}
          </div>
        </template>
        <AnnouncementView v-if="currentAnnouncement" :announcement="currentAnnouncement" />
        <template v-if="currentAnnouncement" #actions="{ hide }">
          <MButton variant="default" @click="hide">{{ t('close') }}</MButton>
        </template>
      </FlotoDrawer>
    </MRow>
  </Transition>
</template>

<script setup>
import { ref, computed } from 'vue'
import { useI18n } from '@/composables/useI18n'
import { useTechnicianComputed } from '@/state/technician/helpers'
import { useAuthComputed } from '@/state/auth/helpers'
import { usePreferenceComputed } from '@/state/preference/helpers'
import { formatDateTime } from '@/utils/date'
import Banner from './banner.svg'
import AnnouncementView from './announcement-view.vue'

const props = defineProps({
  announcements: { type: Array, required: true },
  viewAllLink: { type: Object, required: true },
  vertical: { type: Boolean, default: false },
})

const { t } = useI18n()
const { technician } = useTechnicianComputed()
const { isRtl } = useAuthComputed()
const { chatEnabled } = usePreferenceComputed()

const currentAnnouncement = ref(null)

const allAnnouncements = computed(() => {
  return props.announcements.slice(0, 3).map((a) => ({ ...a, owner: owner(a.createdBy) }))
})

const owner = (id) => {
  if (id === -93102) {
    return {
      name: t('system'),
    }
  }
  return technician.value(id)
}

const viewAnnouncement = (a) => {
  currentAnnouncement.value = a
}
</script>

<style scoped>
.announcement-container {
  background: var(--page-background-color);
  border: 1px solid var(--border-color);
}

.text-color {
  color: var(--neutral-regular);
}
</style>
