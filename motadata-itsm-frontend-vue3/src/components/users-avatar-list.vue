<template>
  <div>
    <template v-for="user in fullUsers.slice(0, maxUsers)" :key="user.id">
      <MTooltip>
        <template #trigger>
          <span>
            <FlotoUserAvatar size="small" :user-id="user.id" class="mr-2" />
          </span>
        </template>
        {{ user.name }}
      </MTooltip>
    </template>
    <FlotoUserAvatar v-if="users.length > maxUsers" class="mr-2" size="small" icon="">
      <span class="text-neutral">{{ users.slice(maxUsers).length }}+</span>
    </FlotoUserAvatar>
  </div>
</template>

<script setup>
import { ref, onMounted, watch } from 'vue'
import { useTechnicianComputed } from '@state/technician/helpers'
import { getUsersApi } from '@modules/users/users-api'
import { buildRelationalQualificationStructure } from '@data/qualification'
import { useI18n } from '@/composables/useI18n'

defineOptions({
  name: 'UsersAvatarList',
})

// Props
const props = defineProps({
  users: { type: Array, required: true },
  maxUsers: { type: Number, default: 4 },
})

// Composables
const { technicianOptions } = useTechnicianComputed()
const { tc } = useI18n()

// Reactive data
const fullUsers = ref([])

// Methods
const getUser = async (id) => {
  const user = technicianOptions.value.find((t) => t.id === id) || {}
  if (Object.keys(user).length) {
    fullUsers.value.push(user)
  } else {
    const search = {
      quals: [buildRelationalQualificationStructure('id', 'in', [id], 'long', 'db')],
    }
    const filter = {
      cxoUser: true,
    }

    try {
      const data = await getUsersApi('requester', filter, search, undefined, undefined, {
        archived: true,
        cxoUser: true,
      })

      const item = (data || {}).items[0]
      fullUsers.value.push({
        id: (item || {}).id,
        name:
          (item || {}).cxoUser && (item || {}).removed
            ? `${(item || {}).name} (${tc('archived')})`
            : (item || {}).text,
      })
    } catch (error) {
      console.error('Error fetching user:', error)
    }
  }
}

const loadUsers = () => {
  fullUsers.value = []
  props.users.forEach((userId) => {
    getUser(userId)
  })
}

// Lifecycle
onMounted(() => {
  loadUsers()
})

// Watch for changes in users prop
watch(
  () => props.users,
  () => {
    loadUsers()
  },
  { deep: true }
)
</script>
