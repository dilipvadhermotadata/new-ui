<template>
  <MTooltip>
    <template #trigger>
      <FlotoDot
        class="!mx-1"
        :bg="loggedInTechnicianDetails.length ? colors.success : colors['neutral-light']"
      />
      <span v-if="showInfo">{{ userName }}</span>
    </template>
    <div v-if="loggedInTechnicianDetails.length && showInfo" class="text-center">
      <div>{{ tc('logged_in') }}</div>
      <div style="max-height: 100px; overflow: auto">
        <div v-for="item in loggedInTechnicianDetails" :key="item.date">
          <div>
            <small :class="item.loginUser ? 'text-success' : ''">
              {{
                t('session_details', {
                  browser: item.browserName,
                  ip: item.ipAddress,
                })
              }}
              ({{ datetime(item.date, 'DD/MM/YYYY hh:mm A') }})
            </small>
          </div>
        </div>
      </div>
    </div>
    <div v-else-if="showInfo">{{ tc('logged_out') }}</div>
  </MTooltip>
</template>

<script setup>
import { computed } from 'vue'
import { colors } from '@utils/color'
import { useAuthComputed } from '@state/auth/helpers'
import { useI18n } from '@/composables/useI18n'
import datetime from '@/filters/datetime'

defineOptions({
  name: 'TechnicianAvailabiltyStatus',
})

// Props
const props = defineProps({
  userName: { type: String, default: '' },
  userId: { type: Number, required: true },
  loggedInTechnicians: { type: Object, required: true },
  showInfo: { type: Boolean, default: true },
})

// Composables
const authComputed = useAuthComputed()
const { t, tc } = useI18n()

// Computed properties
const loggedInTechnicianDetails = computed(() => {
  const allSessions = []
  Object.keys(props.loggedInTechnicians).forEach((id) => {
    if (props.userId === parseInt(id) && (props.loggedInTechnicians[id] || []).length) {
      props.loggedInTechnicians[id].forEach((user) => {
        allSessions.push(user)
      })
    }
  })
  return allSessions
})
</script>
