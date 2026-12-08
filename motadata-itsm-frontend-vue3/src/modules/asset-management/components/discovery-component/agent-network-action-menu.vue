<template>
  <FlotoActionMenuWrapper ref="actionMenuWrapper">
    <MDropdown ref="dropdownMenu" @show="handleShow">
      <template v-slot:trigger>
        <MButton
          id="action-btn"
          variant="transparent"
          class="text-neutral"
          :shadow="false"
          shape="circle"
        >
          <MIcon name="ellipsis-v" size="lg" />
        </MButton>
      </template>
      <template v-slot:menu>
        <MMenu ref="menuContainerRef" class="action-menu p-1-5">
          <MMenuItem id="update-action-item">
            <UpdateAction
              :item="item"
              :module-name="moduleName"
              :update-fn="handleUpdateItems"
              @trigger="hide"
            />
          </MMenuItem>
          <MMenuItem id="delete-action-item">
            <DeleteAction
              :module-name="moduleName"
              :handle-delete-items="handleDeleteItems"
              @trigger="hide"
            />
          </MMenuItem>
        </MMenu>
      </template>
    </MDropdown>
  </FlotoActionMenuWrapper>
</template>

<script setup>
import { ref, getCurrentInstance } from 'vue'
import DeleteAction from './action-menu-items/delete.vue'
import UpdateAction from './action-menu-items/update.vue'

defineOptions({ name: 'AgentNetworkActionMenu' })

const props = defineProps({
  moduleName: { type: String, required: true },
  resourceId: { type: Number, required: true },
  deleteFn: { type: Function, default: undefined },
  updateFn: { type: Function, default: undefined },
  item: { type: Object, required: true },
})

const emit = defineEmits(['refresh', 'bulk-update-error'])

const actionMenuWrapper = ref(null)
const dropdownMenu = ref(null)
const menuContainerRef = ref(null)

const hide = () => {
  dropdownMenu.value?.hide()
}

const handleDeleteItems = () => {
  return props.deleteFn(props.resourceId)
}

const handleShow = () => {
  const instance = getCurrentInstance()
  actionMenuWrapper.value?.updateMenuItems(instance?.proxy)
}

const handleUpdateItems = () => {
  return props.updateFn(props.item)
}

const handleFailedResponse = (data) => {
  const items = data.failed
    .map((f) => {
      const i = data.items.find((x) => x.id === f.id)
      if (i) {
        return {
          ...f,
          subject: i.displayName,
          name: i.name,
        }
      }
      return undefined
    })
    .filter(Boolean)
  emit('bulk-update-error', items)
}
</script>
