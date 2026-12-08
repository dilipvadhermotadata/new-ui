<template>
  <FlotoAnchorLink :aria-label="displayTitle" @click="triggerAction">
    <MIcon name="cube" class="action-menu-icon" />
    <span class="ml-2 action-menu-text"> {{ displayTitle }} </span>
    <FlotoConfirmModal
      :open="showModal"
      prevent-auto-close-on-confirm
      @cancel="showModal = false"
      @confirm="handleConfirmAction"
    >
      <template v-slot:icon>
        <MIcon name="exclamation-triangle" class="w-full text-secondary-yellow" size="2x" />
      </template>
      <template v-slot:message>
        {{ t('confirm_deploy_patch') }}
      </template>
    </FlotoConfirmModal>
  </FlotoAnchorLink>
</template>

<script setup>
import { ref, computed } from 'vue'
import { useI18n } from '@/composables/useI18n'
import { useRouter } from 'vue-router'
import { useModulesStore } from '@state/modulesStore'
import Constants from '@constants'

defineOptions({ name: 'DeployAction' })

// Props
const props = defineProps({
  takeConfirmation: { type: Boolean, default: false },
  title: {
    type: String,
    default: undefined,
  },
  action: { type: String, default: 'install' },
  patchId: {
    type: [String, Number],
    default: undefined,
  },
  patchIds: {
    type: Array,
    default: undefined,
  },
  endpointId: {
    type: [String, Number],
    default: undefined,
  },
  endpointIds: {
    type: Array,
    default: undefined,
  },
})

// Emits
const emit = defineEmits(['done', 'trigger'])

// Composables
const { t } = useI18n()
const tc = (key, count) => t(key, count)
const router = useRouter()
const modulesStore = useModulesStore()

// State
const showModal = ref(false)

// Computed
const displayTitle = computed(() => {
  return props.title || `${t('deploy_patch')}`
})

// Methods
const handleConfirmAction = () => {
  emit('done')
  showModal.value = false

  const stateData = {
    patchId: props.patchId,
    patchIds: props.patchIds ? JSON.parse(JSON.stringify(props.patchIds)) : undefined,
    endPointId: props.endpointId,
    endPointIds: props.endpointIds ? JSON.parse(JSON.stringify(props.endpointIds)) : undefined,
    action: props.action,
  }

  const routeLocation = modulesStore.getModuleRoute('remote-deployment', 'create', {
    params: {
      configType: Constants.PATCH_REMOTE_DEPLOYMENT,
    },
    state: stateData,
  })

  return router.push(routeLocation)
}

const triggerAction = () => {
  if (props.action === 'install') {
    setTimeout(() => {
      showModal.value = true
    }, 400)
  } else {
    handleConfirmAction()
  }
  emit('trigger')
}
</script>
