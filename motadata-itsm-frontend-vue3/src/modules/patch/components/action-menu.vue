<template>
  <FlotoActionMenuWrapper ref="actionMenuWrapperRef">
    <MDropdown v-if="!disabled" ref="dropdownMenuRef" @show="handleShow">
      <template v-slot:trigger>
        <MButton id="action-btn" variant="neutral-lighter" :shadow="false" shape="circle">
          <MIcon name="ellipsis-v" size="lg" />
        </MButton>
      </template>
      <template v-slot:menu>
        <MMenu ref="menuContainerRef" class="action-menu p-1-5" :selectable="false">
          <MMenuItem
            v-if="
              (patch.approvalStatus === 'approved' &&
                patch.source !== 'manual' &&
                patch.missingSystems > 0) ||
              (patch.source === 'manual' &&
                patch.approvalStatus === 'approved' &&
                patch.status === 'published')
            "
            id="deploy-action-item"
          >
            <DeployAction :patch-id="patch.id" @trigger="hide" />
          </MMenuItem>
          <MMenuItem
            v-if="patch.downloadStatus !== 'success' && patch.source !== 'manual'"
            id="download-action-item"
          >
            <Download
              has-update
              :resource-ids="[patch.id]"
              :module-name="moduleName"
              @trigger="hide"
              @done="handlePatchDownload"
            />
          </MMenuItem>
        </MMenu>
      </template>
    </MDropdown>
  </FlotoActionMenuWrapper>
</template>

<script setup>
import { ref } from 'vue'
import Download from './action-menu-items/download.vue'
import DeployAction from './action-menu-items/deploy-action.vue'

defineOptions({ name: 'ActionMenu' })

// Props
const props = defineProps({
  moduleName: { type: String, required: true },
  patch: { type: Object, required: true },
  disabled: { type: Boolean, default: false },
  updateApi: { type: Function, default: undefined },
})

// Emits
const emit = defineEmits(['archive', 'refresh'])

// Refs
const actionMenuWrapperRef = ref(null)
const dropdownMenuRef = ref(null)
const menuContainerRef = ref(null)

// Methods
const hide = () => {
  dropdownMenuRef.value?.hide()
}

const handleArchive = () => {
  emit('archive')
}

const handleShow = () => {
  actionMenuWrapperRef.value?.updateMenuItems()
}

const handlePatchDownload = () => {
  emit('refresh')
}
</script>
