<script setup>
import { ref, computed, onMounted, provide } from 'vue'
import { useAuthComputed, useAuthMethods } from '@state/auth/helpers'
import { getActiveTechniciansApi } from '@modules/users/users-api'

defineOptions({ name: 'ActiveTechniciansProvider' })

// Props
const props = defineProps({
  disabled: { type: Boolean, default: false },
})

// Store composables
const { isPortalLogin } = useAuthComputed()

// Reactive data
const activeTechnicians = ref({})

// Provide context
const activeTechniciansContext = computed(() => ({
  activeTechnicians: activeTechnicians.value,
}))

provide('activeTechniciansContext', activeTechniciansContext)

// Methods
const getActiveTechnicians = async () => {
  try {
    const data = await getActiveTechniciansApi()
    activeTechnicians.value = data
  } catch (error) {
    console.error('Error fetching active technicians:', error)
  }
}

// Lifecycle
onMounted(() => {
  if (!isPortalLogin.value && !props.disabled) {
    getActiveTechnicians()
  }
})
</script>

<template>
  <slot />
</template>
