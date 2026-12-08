<template>
  <div class="inline-flex">
    <MPopover
      ref="popoverRef"
      v-model:open="isPopoverOpen"
      :trigger="isPortalLogin ? 'manual' : 'click'"
      overlay-class-name="picker-overlay agent-team-picker-overlay !z-[1050]"
      :destroy-tooltip-on-hide="false"
    >
      <template #trigger="{ toggle }">
        <MButton
          variant="transparent"
          class="!px-2.5 !text-[var(--neutral-regular)] hover:!bg-[var(--neutral-lightest)] hover:!text-[var(--primary)] !flex !items-center"
          :class="{
            '!text-primary !bg-[var(--primary-lighter)]': selectedItem,
          }"
          @click="isPortalLogin ? null : toggle()"
        >
          <MIcon :name="selectedType === 'team' ? 'users' : 'robot'" class="text-sm" />
          <span v-if="selectedItem" class="text-sm max-w-[150px] overflow-hidden whitespace-nowrap">
            {{ selectedItem.name }}
          </span>
        </MButton>
      </template>
      <template #content="{ hide }">
        <div class="w-[260px] p-1">
          <!-- <div
            class="flex items-center gap-2 px-3 py-2 bg-[var(--neutral-lightest)] rounded-lg mb-2"
          >
            <MIcon
              name="search"
              size="md"
              class="text-[var(--neutral-light)] flex-shrink-0"
            />
            <FlotoFormItem
              v-model:value="searchQuery"
              :placeholder="tc('search_team_or_agent')"
              :bordered="false"
              size="small"
              class="flex-1 !bg-transparent"
            />
          </div> -->
          <FlotoFormItem
            ref="searchBox"
            v-model:value="searchQuery"
            :placeholder="tc('search_team_or_agent')"
            size="small"
          >
            <template #prefix>
              <MIcon name="search" />
            </template>
          </FlotoFormItem>
          <FlotoScrollView class="max-h-[350px] -mt-5">
            <div v-if="filteredTeams.length > 0" class="mb-2">
              <div class="text-[11px] font-normal px-2 py-1">
                {{ tc('team', 2) }}
              </div>
              <div
                v-for="team in displayedTeams"
                :key="team.uuid"
                class="flex items-center gap-2.5 px-2.5 py-1 rounded-lg cursor-pointer transition-colors duration-150 hover:bg-[var(--neutral-lightest)]"
                :class="{
                  'bg-primary-faded': isSelected(team, 'team'),
                }"
                @click="selectItem(team, 'team', hide)"
              >
                <div
                  class="w-6 h-6 rounded-lg flex items-center justify-center bg-primary-faded text-primary"
                >
                  <img
                    loading="lazy"
                    v-if="shouldShowImage(team)"
                    :src="getAvatarUrl(team)"
                    alt=""
                    class="w-full h-full object-cover rounded-lg"
                    @error="handleImageError(team.uuid || team.id)"
                  />
                  <MIcon v-else name="users" size="sm" />
                </div>
                <div class="flex-1 min-w-0">
                  <div class="text-[13px] font-medium text-[var(--page-text-color)]">
                    {{ team.name }}
                  </div>
                </div>
                <MIcon
                  v-if="isSelected(team, 'team')"
                  name="check"
                  class="text-sm text-primary flex-shrink-0"
                />
              </div>
            </div>
            <MDivider />
            <div v-if="filteredAgents.length > 0" class="mb-2">
              <div class="text-[11px] font-normal px-2 py-1">
                {{ tc('agent', 2) }}
              </div>
              <div
                v-for="agent in displayedAgents"
                :key="agent.uuid"
                class="flex items-center gap-2.5 px-2.5 py-1 rounded-lg cursor-pointer transition-colors duration-150 hover:bg-[var(--neutral-lightest)]"
                :class="{
                  'bg-primary-faded': isSelected(agent, 'agent'),
                }"
                @click="selectItem(agent, 'agent', hide)"
              >
                <div
                  class="w-6 h-6 rounded-lg flex items-center justify-center bg-[var(--ai-color-primary-light)] text-[var(--ai-color-primary)]"
                >
                  <img
                    loading="lazy"
                    v-if="shouldShowImage(agent)"
                    :src="getAvatarUrl(agent)"
                    alt=""
                    class="w-full h-full object-cover rounded-lg"
                    @error="handleImageError(agent.uuid || agent.id)"
                  />
                  <MIcon v-else name="robot" size="sm" />
                </div>
                <div class="flex-1 min-w-0">
                  <div class="text-sm font-medium text-[var(--page-text-color)]">
                    {{ agent.name }}
                  </div>
                </div>
                <MIcon
                  v-if="isSelected(agent, 'agent')"
                  name="check"
                  class="text-sm text-primary flex-shrink-0"
                />
              </div>
            </div>
          </FlotoScrollView>
          <MDivider class="!mt-1 !mb-1.5" />
          <div
            v-if="hasMoreItems"
            class="flex items-center gap-2 px-1 py-2 mt-1 cursor-pointer text-[var(--neutral-regular)] text-[13px] transition-all duration-150 hover:text-primary hover:bg-[var(--neutral-lightest)] hover:rounded-lg"
            @click="openExploreModal(hide)"
          >
            <MIcon name="th-large" size="sm" />
            <span>{{ tc('explore_more_agents_and_teams') }}</span>
          </div>
        </div>
      </template>
    </MPopover>
    <MModal
      v-model:open="isModalOpen"
      :width="720"
      centered
      closable
      overlay-class-name="agent-team-explore-modal"
      :mask-closable="true"
      @hide="isModalOpen = false"
      @cancel="isModalOpen = false"
    >
      <template #title>
        <MTab v-model:activeKey="modalActiveTab" class="picker-tabs w-fit !mb-0">
          <MTabPane key="team">
            <template #tab>
              <div class="flex items-center font-normal">
                <MIcon name="users" />
                {{ tc('team', 2) }}
              </div>
            </template>
          </MTabPane>
          <MTabPane key="agent">
            <template #tab>
              <div class="flex items-center font-normal">
                <MIcon name="agent" />
                {{ tc('agent', 2) }}
              </div>
            </template>
          </MTabPane>
        </MTab>
      </template>
      <div class="grid grid-cols-3 gap-3 max-h-[400px] overflow-y-auto">
        <!-- Empty state when no items available -->
        <div
          v-if="modalItems.length === 0"
          class="col-span-3 flex flex-col items-center justify-center py-4 text-center"
        >
          <MIcon
            :name="modalActiveTab === 'team' ? 'users' : 'robot'"
            class="text-4xl text-[var(--neutral-light)] mb-3"
          />
          <div class="text-[var(--neutral-regular)] text-sm">
            {{ modalActiveTab === 'team' ? tc('no_teams_available') : tc('no_agents_available') }}
          </div>
        </div>
        <div
          v-for="item in modalItems"
          :key="item.uuid"
          class="flex flex-col gap-2 px-3 py-4 border border-[var(--border-color)] shadow-xs rounded-xl cursor-pointer transition-all duration-200 relative hover:border-primary hover:bg-[var(--primary-lighter)]"
          :class="{
            '!border-primary !bg-[var(--primary-lighter)]': isSelected(item, modalActiveTab),
          }"
          @click="selectFromModal(item)"
        >
          <!-- Star/Favourite Icon -->
          <div
            class="absolute top-2 right-2 z-10"
            @click.stop="handleFavourite(item, modalActiveTab)"
          >
            <MIcon
              name="star"
              :type="isFavourite(item, modalActiveTab) ? 'fas' : 'fal'"
              class="text-sm cursor-pointer transition-colors"
              :class="
                isFavourite(item, modalActiveTab)
                  ? '!text-secondary-yellow'
                  : '!text-neutral-light hover:!text-secondary-yellow'
              "
            />
          </div>
          <div
            class="w-12 h-12 rounded-xl flex items-center justify-center bg-[var(--neutral-lightest)] text-[var(--neutral-regular)]"
          >
            <img
              loading="lazy"
              v-if="shouldShowImage(item)"
              :src="getAvatarUrl(item)"
              alt=""
              class="w-full h-full object-cover rounded-xl"
              @error="handleImageError(item.uuid || item.id)"
            />
            <MIcon v-else :name="modalActiveTab === 'team' ? 'users' : 'robot'" class="text-2xl" />
          </div>
          <div class="text-sm font-semibold text-[var(--page-text-color)]">
            {{ item.name }}
          </div>
          <MIcon
            v-if="isSelected(item, modalActiveTab)"
            name="check-circle"
            size="md"
            class="absolute bottom-2 right-2 text-primary"
          />
        </div>
      </div>
      <template #footer><span /></template>
    </MModal>
  </div>
</template>

<script setup>
import { ref, computed, onMounted } from 'vue'
import { useI18n } from '@/composables/useI18n'
import { buildSecureImageUrl } from '@/modules/ai-management/ai-management-api'
import Constants from '@/constants'
import { usePreferenceComputed, usePreferenceMethods } from '@/state/preference/helpers'
import { useNotifications } from '@/composables/useNotifications'
import { useAuthComputed } from '@/state/auth'
import { useAiChat } from '../composables/useAiChat'

// Helper to get avatar URL with authentication
const getAvatarUrl = (item) => {
  if (!item) return null

  // Try iconAttachment first (preferred)
  if (item.iconAttachment?.refFileName) {
    return buildSecureImageUrl(item.iconAttachment.refFileName)
  }

  // Fallback to avatar if it's a valid URL
  if (item.avatar && typeof item.avatar === 'string') {
    if (item.avatar.includes('download') || item.avatar.startsWith('http')) {
      return item.avatar
    }
  }

  return null
}

defineOptions({ name: 'AgentTeamPicker' })

const props = defineProps({
  modelValue: { type: String, default: null },
  selectedType: { type: String, default: null },
  maxDisplayItems: { type: Number, default: 2 },
})

const { isPortalLogin } = useAuthComputed()
const aiChat = useAiChat()

const emit = defineEmits(['update:modelValue', 'update:selectedType', 'change'])
const { tc, t } = useI18n()

// Preference integration
const { favouriteItems } = usePreferenceComputed()
const { updateModulePreference } = usePreferenceMethods()
const { errorNotification } = useNotifications()

const popoverRef = ref(null)
const isPopoverOpen = ref(false)
const isModalOpen = ref(false)
const modalActiveTab = ref('team')
const searchQuery = ref('')
// Agent/team lists come from the shared provider cache (loaded once across the chat tree)
const agents = computed(() => aiChat.agents?.value || [])
const teams = computed(() => aiChat.teams?.value || [])
const failedImages = ref(new Set()) // Track failed image loads

// Handle image load error - hide image and show icon fallback
const handleImageError = (itemId) => {
  failedImages.value.add(itemId)
}

// Check if image should be shown (has URL and hasn't failed)
const shouldShowImage = (item) => {
  if (!item) return false
  const url = getAvatarUrl(item)
  if (!url) return false
  return !failedImages.value.has(item.uuid || item.id)
}

// Get favourite agent/team IDs from preferences
const favouriteAgentIds = computed(() => {
  return favouriteItems.value(Constants.AI_AGENT) || []
})

const favouriteTeamIds = computed(() => {
  return favouriteItems.value(Constants.AI_TEAM) || []
})

onMounted(async () => {
  // Load agent/team lists via the shared provider cache (no refetch if already loaded)
  await aiChat.ensureComponents?.()

  // Auto-select starred agent/team if nothing is selected
  if (!props.modelValue) {
    // Prefer starred agent, then starred team, then first agent, then first team
    const starredAgentId = favouriteAgentIds.value[0]
    const starredTeamId = favouriteTeamIds.value[0]

    const starredAgent = starredAgentId ? agents.value.find((a) => a.id === starredAgentId) : null
    const starredTeam = starredTeamId ? teams.value.find((t) => t.id === starredTeamId) : null

    if (isPortalLogin.value) {
      if (teams.value.length > 0) {
        const firstTeam = teams.value[0]
        emit('update:modelValue', firstTeam.uuid)
        emit('update:selectedType', 'team')
        emit('change', { uuid: firstTeam.uuid, type: 'team', item: firstTeam })
      }
    } else if (starredTeam) {
      emit('update:modelValue', starredTeam.uuid)
      emit('update:selectedType', 'team')
      emit('change', {
        uuid: starredTeam.uuid,
        type: 'team',
        item: starredTeam,
      })
    } else if (starredAgent) {
      emit('update:modelValue', starredAgent.uuid)
      emit('update:selectedType', 'agent')
      emit('change', {
        uuid: starredAgent.uuid,
        type: 'agent',
        item: starredAgent,
      })
    } else if (teams.value.length > 0) {
      const firstTeam = teams.value[0]
      emit('update:modelValue', firstTeam.uuid)
      emit('update:selectedType', 'team')
      emit('change', { uuid: firstTeam.uuid, type: 'team', item: firstTeam })
    } else if (agents.value.length > 0) {
      const firstAgent = agents.value[0]
      emit('update:modelValue', firstAgent.uuid)
      emit('update:selectedType', 'agent')
      emit('change', {
        uuid: firstAgent.uuid,
        type: 'agent',
        item: firstAgent,
      })
    }
  }
})

const filteredAgents = computed(() => {
  if (!searchQuery.value) return agents.value
  const q = searchQuery.value.toLowerCase()
  return agents.value.filter(
    (a) => a.name?.toLowerCase().includes(q) || a.description?.toLowerCase().includes(q)
  )
})

const filteredTeams = computed(() => {
  if (!searchQuery.value) return teams.value
  const q = searchQuery.value.toLowerCase()
  return teams.value.filter(
    (t) => t.name?.toLowerCase().includes(q) || t.description?.toLowerCase().includes(q)
  )
})

const displayedAgents = computed(() => {
  // If searching, show up to 5 filtered results
  if (searchQuery.value) return filteredAgents.value.slice(0, 5)

  // Otherwise, show all favorited ones (up to 5)
  if (favouriteAgentIds.value.length > 0) {
    return agents.value.filter((a) => favouriteAgentIds.value.includes(a.id))
  }
  // Fallback to first one if no favorites
  return filteredAgents.value.slice(0, 1)
})

const displayedTeams = computed(() => {
  // If searching, show up to 5 filtered results
  if (searchQuery.value) return filteredTeams.value.slice(0, 5)

  // Otherwise, show all favorited ones (up to 5)
  if (favouriteTeamIds.value.length > 0) {
    return teams.value.filter((t) => favouriteTeamIds.value.includes(t.id))
  }
  // Fallback to first one if no favorites
  return filteredTeams.value.slice(0, 1)
})

const hasMoreItems = computed(
  () => filteredAgents.value.length > 1 || filteredTeams.value.length > 1
)
const modalItems = computed(() => (modalActiveTab.value === 'team' ? teams.value : agents.value))
const selectedItem = computed(() => {
  if (!props.modelValue || !props.selectedType) return null
  const list = props.selectedType === 'team' ? teams.value : agents.value
  return list.find((item) => item.uuid === props.modelValue)
})

const isSelected = (item, type) => props.modelValue === item.uuid && props.selectedType === type

// Check if item is favourite
const isFavourite = (item, type) => {
  if (type === 'agent') {
    return favouriteAgentIds.value.includes(item.id)
  }
  return favouriteTeamIds.value.includes(item.id)
}

// Handle favourite toggle
const handleFavourite = async (item, type) => {
  const moduleName = type === 'agent' ? Constants.AI_AGENT : Constants.AI_TEAM
  const currentFavouriteIds = type === 'agent' ? favouriteAgentIds.value : favouriteTeamIds.value

  let newFavouriteIds = [...currentFavouriteIds]
  const index = newFavouriteIds.indexOf(item.id)

  if (index > -1) {
    // Remove if already favorited
    newFavouriteIds.splice(index, 1)
  } else {
    // Add if not favorited and limit to 5
    if (newFavouriteIds.length >= 5) {
      errorNotification({
        message: t('max_actions_message'),
        description: t('max_actions_description', {
          count: 5,
        }),
      })
      return
    }
    newFavouriteIds.push(item.id)
  }

  await updateModulePreference({
    moduleName,
    favouriteItems: newFavouriteIds,
  })
}

const handleToggle = () => {
  isPopoverOpen.value = !isPopoverOpen.value
}

const handleHide = () => {
  isPopoverOpen.value = false
}

const selectItem = (item, type, hideFn) => {
  if (props.modelValue === item.uuid && props.selectedType === type) {
    if (hideFn) hideFn()
    else handleHide()
    return
  }

  emit('update:modelValue', item.uuid)
  emit('update:selectedType', type)
  emit('change', { uuid: item.uuid, type, item })
  handleHide()
  if (hideFn) hideFn()
}

const selectFromModal = (item) => {
  selectItem(item, modalActiveTab.value)
  isModalOpen.value = false
}
const openExploreModal = (hideFn) => {
  handleHide()
  if (hideFn && typeof hideFn === 'function') hideFn()
  // Lists come from the shared provider cache (already loaded on mount)
  aiChat.ensureComponents?.()
  setTimeout(() => {
    isModalOpen.value = true
  }, 150)
}
</script>

<style scoped>
.picker-tabs :deep(.ant-tabs-nav-operations) {
  display: none !important;
}

.picker-tabs :deep(.ant-tabs-nav-wrap) {
  overflow: visible !important;
}
</style>
