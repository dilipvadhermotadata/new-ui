<template>
  <!-- Nothing to show with no viewers: the inner row carries an unconditional
       `mr-2`, so rendering the empty shell left an 8px gap in whatever action
       bar hosts this — visible as stray space before the next button. -->
  <div
    v-if="resolvedUsers.length"
    class="flex flex-col relative"
    data-testid="current-watching-users"
  >
    <div class="flex mr-2">
      <div v-for="(user, index) in countUsers" :key="user.id">
        <FlotoUserAvatar
          :avatar="user.avatar"
          class="-ml-3 shadow-md rounded-full"
          :style="{ zIndex: user.length + 2 - index }"
          show-tooltip
          :default-text="user.name"
          size="medium"
        />
      </div>

      <FlotoDropdownPicker
        v-if="resolvedUsers.length > 4"
        :options="resolvedUsers"
        :style="{ zIndex: '7' }"
      >
        <template v-slot:trigger="{ toggle }">
          <div
            :closable="false"
            class="flex -ml-3 w-8 h-8 bg-primary rounded-full text-white shadow-md justify-center"
            @click="toggle"
          >
            <MTooltip>
              <template v-slot:trigger>
                <div class="flex text-md self-center cursor-pointer">
                  +{{ resolvedUsers.slice(4).length }}
                </div>
              </template>
              {{ t('Technicans currently viewing') }}
            </MTooltip>
          </div>
        </template>

        <template v-slot:menu-item="{ item }">
          <div class="flex max-w-[350px]">
            <FlotoAvatarName :avatar="item.avatar" :name="item.name" :use-icon="true" />
          </div>
        </template>
      </FlotoDropdownPicker>
    </div>
  </div>
</template>

<script setup>
import { useI18n } from '@/composables/useI18n'
import { useTechnicianComputed } from '@/state/technician'
import { computed } from 'vue'

defineOptions({ name: 'CurrentWatchingUsers' })
const { t, tc } = useI18n()

const props = defineProps({
  userIds: {
    type: Array,
    default: () => [],
  },
})

const { technicianOptions } = useTechnicianComputed()

const resolvedUsers = computed(() => {
  const userIds = props.userIds.map((i) => +i)
  return technicianOptions.value.filter((i) => userIds.includes(i.id))
})

const countUsers = computed(() => {
  return resolvedUsers.value.slice(0, 4)
})
</script>
