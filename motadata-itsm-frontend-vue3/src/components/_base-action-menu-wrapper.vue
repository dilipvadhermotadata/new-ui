<template>
  <div ref="menuContainer" role="menu">
    <slot></slot>
  </div>
</template>

<script setup>
import { ref, nextTick, onUnmounted } from 'vue'
import { findFirstFocusableElement } from '@utils/focus'
import { keyEvents } from '@utils/keyevents'

defineOptions({
  name: 'FlotoActionMenuWrapper',
})

// Constants
const DROPDOWN_ACTIVE_MENU_ITEM_CLASS = 'ant-dropdown-menu-item-selected'
const ACTION_MENU_ID = 'action-menu-child'

// Refs
const menuContainer = ref(null)
const menuItems = ref([])
const menu = ref(null)

// Methods
const updateMenuItems = (menuContainerRef) => {
  setTimeout(() => {
    nextTick(() => {
      if (!menuContainerRef) return

      const menuContainerEl = menuContainerRef.$el || menuContainerRef

      // Ensure we have a valid DOM element with querySelectorAll method
      if (!menuContainerEl || typeof menuContainerEl.querySelectorAll !== 'function') {
        return
      }

      menu.value = menuContainerEl

      menuItems.value = Array.from(menuContainerEl.querySelectorAll('[role="menuitem"]'))

      if (menuItems.value.length > 0) {
        // Initialize first menu item as active
        menuItems.value[0].setAttribute('tabindex', '0')
        menuItems.value[0].classList.add(DROPDOWN_ACTIVE_MENU_ITEM_CLASS)
        menuItems.value[0].focus()
        menuContainerEl.addEventListener('keydown', handleKeydown)
      }
    })
  }, 200)
}

const handleKeydown = (event) => {
  if (!menuItems.value.length) return

  const currentIndex = menuItems.value.findIndex(
    (item) => item === document.activeElement || item.contains(document.activeElement)
  )

  if (event.key === keyEvents.ARROW_DOWN) {
    event.preventDefault()
    // Navigate to next item, wrap to first if at end
    const nextIndex = currentIndex < menuItems.value.length - 1 ? currentIndex + 1 : 0
    focusMenuItem(nextIndex)
  } else if (event.key === keyEvents.ARROW_UP) {
    event.preventDefault()
    // Navigate to previous item, wrap to last if at beginning
    const prevIndex = currentIndex > 0 ? currentIndex - 1 : menuItems.value.length - 1
    focusMenuItem(prevIndex)
  } else if (event.key === keyEvents.ENTER || event.key === keyEvents.SPACE) {
    event.preventDefault()
    const activeMenuItem = menu.value.querySelector(`.${DROPDOWN_ACTIVE_MENU_ITEM_CLASS}`)

    if (activeMenuItem) {
      const clickableElement = findFirstFocusableElement(activeMenuItem)

      if (clickableElement) {
        clickableElement.click()
      } else {
        const childMenuItem = activeMenuItem.querySelector(`#${ACTION_MENU_ID}`)
        if (childMenuItem) {
          childMenuItem.setAttribute('role', 'button')
          childMenuItem.click()
        }
      }
    }
  } else if (event.key === keyEvents.ESCAPE) {
    event.preventDefault()
    // Close the dropdown by triggering the close event
    const dropdown = menuContainer.value?.closest('[role="menu"]')?.parentElement
    if (dropdown) {
      const closeEvent = new Event('close')
      dropdown.dispatchEvent(closeEvent)
    }
  } else if (event.key === 'Home') {
    event.preventDefault()
    // Jump to first item
    focusMenuItem(0)
  } else if (event.key === 'End') {
    event.preventDefault()
    // Jump to last item
    focusMenuItem(menuItems.value.length - 1)
  }
}

const focusMenuItem = (index) => {
  if (index >= 0 && index < menuItems.value.length) {
    // Remove previous focus and tabindex
    menuItems.value.forEach((item) => {
      item.removeAttribute('tabindex')
      item.classList.remove(DROPDOWN_ACTIVE_MENU_ITEM_CLASS)
    })

    // Set focus to new item
    const targetItem = menuItems.value[index]
    targetItem.setAttribute('tabindex', '0')
    targetItem.classList.add(DROPDOWN_ACTIVE_MENU_ITEM_CLASS)

    // Focus and scroll into view
    targetItem.focus()
    targetItem.scrollIntoView({
      behavior: 'smooth',
      block: 'nearest',
    })
  }
}

// Cleanup on unmount
onUnmounted(() => {
  if (menu.value && typeof menu.value.removeEventListener === 'function') {
    menu.value.removeEventListener('keydown', handleKeydown)
  }
})

// Expose methods for external access (maintaining compatibility)
defineExpose({
  updateMenuItems,
  handleKeydown,
})
</script>
