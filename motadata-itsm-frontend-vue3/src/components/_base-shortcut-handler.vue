<template>
  <slot />
  <!-- One popover for the whole app; scopes ask for it over the emitter. -->
  <ShortcutsPopover :app-bindings="appHelpBindings" />
</template>

<script setup>
import { ref, computed, watch, onBeforeUnmount } from 'vue'
import { useRouter } from 'vue-router'
import Mousetrap from 'mousetrap'
import emitter from '@utils/emitter' // Using default export
import { SHORTCUT_MAP } from '@utils/shortcuts-map'
import { shortcutManager } from '@/composables/keyboard/shortcut-manager'
import { isTicketDetailActive } from '@/composables/keyboard/useDetailShortcuts.js'
import ShortcutsPopover from '@components/keyboard/shortcuts-popover.vue'

// Import Pinia stores
import { useLicenseStore } from '@state/license/licenseStore'
import { usePreferenceStore } from '@state/preference/preferenceStore'
import { useAuthStore } from '@state/auth/authStore'
import { useSupportPortalConfigStore } from '@state/support-portal-config/supportPortalConfigStore'
import { useModulesStore } from '@state/modulesStore'

defineOptions({
  name: 'FlotoShortcutHandler',
})

const props = defineProps({
  isPortal: { type: Boolean, default: false },
})

const router = useRouter()

const licenseStore = useLicenseStore()
const preferenceStore = usePreferenceStore()
const authStore = useAuthStore()
const supportPortalConfigStore = useSupportPortalConfigStore()
const modulesStore = useModulesStore()

const boundShortcuts = ref([])

const availableModulesInLicense = computed(() => licenseStore.availableModules)
const myAllowedModules = computed(() => preferenceStore.myAllowedModules)
const shortcutEnabled = computed(() => preferenceStore.shortcutEnabled)

// One preference gates both engines: Mousetrap and the scoped shortcuts.
watch(shortcutEnabled, (v) => shortcutManager.setEnabled(v), { immediate: true })
const loggedIn = computed(() => authStore.loggedIn)
const allowRequesterToAccessKB = computed(() => supportPortalConfigStore.allowRequesterToAccessKB)
const allowRequesterToAccessServiceRequest = computed(
  () => supportPortalConfigStore.allowRequesterToAccessServiceRequest
)
const allowRequesterToAccessMyApprovals = computed(
  () => supportPortalConfigStore.allowRequesterToAccessMyApprovals
)

// Derived from the permission-filtered list Mousetrap binds, so the popovers
// can never advertise a shortcut this user does not have.
const appHelpBindings = computed(() =>
  boundShortcuts.value.flatMap((s) =>
    (Array.isArray(s.key) ? s.key : [s.key]).map((combo) => ({
      keys: combo,
      // Sometimes a function (group-dependent text); strings translate late.
      label: () => (typeof s.description === 'function' ? s.description() : s.description),
      section: s.groups?.includes('navigate') ? 'shortcut_navigation' : 'shortcut_actions',
      // Carried so the detail popover can show only the keys that act there.
      groups: s.groups,
    }))
  )
)

Mousetrap.prototype.stopCallback = function (e, element, combo) {
  // if popover is open and has container class "ignore-mousetrap" then stop
  // @TODO get dynamic ant prefix
  if (document.querySelector('.ant-popover-content .ignore-mousetrap')) {
    return true
  }
  // if the element has the class "mousetrap" then no need to stop
  if (
    (' ' + element.className + ' ').indexOf(' mousetrap ') > -1 ||
    element.closest('.mousetrap')
  ) {
    return false
  }

  // stop for input, select, and textarea
  return (
    element.tagName === 'INPUT' ||
    element.tagName === 'SELECT' ||
    element.tagName === 'TEXTAREA' ||
    (element.contentEditable && element.contentEditable === 'true')
  )
}

// Methods
const bindAvailableShortcuts = () => {
  unbindAllShortcuts()
  if (!shortcutEnabled.value) {
    return
  }
  if (!loggedIn.value) {
    return
  }

  const bindableShortcuts = SHORTCUT_MAP().filter((x) => {
    if (!x.supportedModules) {
      return true
    }
    return x.supportedModules(
      availableModulesInLicense.value,
      myAllowedModules.value,
      props.isPortal,
      {
        allowRequesterToAccessKB: allowRequesterToAccessKB.value,
        allowRequesterToAccessServiceRequest: allowRequesterToAccessServiceRequest.value,
        allowRequesterToAccessMyApprovals: allowRequesterToAccessMyApprovals.value,
      }
    )
  })

  boundShortcuts.value = bindableShortcuts
  boundShortcuts.value.forEach((s) => {
    Mousetrap.bind(s.key, (...args) => {
      const event = args[0]
      // Mousetrap binds these app-wide, but other modules listen for the same
      // commands — asset's archive/scenario items would fire on `del`/`o`.
      if (s.groups?.includes('detail-page') && !isTicketDetailActive()) {
        return
      }
      // mitt (Vue 3 event bus) only supports a single payload argument, unlike Vue 2's
      // event bus (new Vue()) which supported multiple arguments via $emit/$on.
      // We wrap all data into a single object { event, preCommand, command } so that
      // listeners can access the keyboard event and command info from one payload.
      // `target` is mirrored on: listeners written for Vue 2's raw-event
      // payload read `e.target.nodeName` and throw without it.
      if (s.preCommand) {
        emitter.emit(s.preCommand, {
          event,
          target: event?.target,
          preCommand: s.preCommand,
          command: s.command,
        })
      }
      setTimeout(() => {
        emitter.emit(s.command, { event, target: event?.target, command: s.command })
      }, s.preCommandGap || 0)
    })
  })

  bindAppLevelShortcuts()
}

const bindAppLevelShortcuts = () => {
  // bind shortcuts which are for route navigations
  boundShortcuts.value
    .filter((s) => s.routeArgs)
    .forEach((shortcut) => {
      // Extract keyboard event from mitt's single object payload (see emit above)
      emitter.on(shortcut.command, (payload) => {
        const e = payload?.event || payload
        if (e?.preventDefault) e.preventDefault()
        if (e?.stopPropagation) e.stopPropagation()
        const route =
          typeof shortcut.routeArgs === 'function'
            ? shortcut.routeArgs(props.isPortal)
            : shortcut.routeArgs
        router.push(modulesStore.getModuleRoute(...route))
      })
    })
}

const unbindAllShortcuts = () => {
  boundShortcuts.value
    .filter((s) => s.routeArgs)
    .forEach((shortcut) => {
      emitter.off(shortcut.command)
    })
  Mousetrap.reset()
}

// Watchers
watch(
  availableModulesInLicense,
  () => {
    bindAvailableShortcuts()
  },
  { immediate: true }
)

watch(
  myAllowedModules,
  () => {
    bindAvailableShortcuts()
  },
  { immediate: true }
)

watch(shortcutEnabled, (newValue) => {
  if (newValue === false) {
    unbindAllShortcuts()
  } else {
    bindAppLevelShortcuts()
  }
})

watch(loggedIn, (newValue) => {
  if (newValue === false) {
    unbindAllShortcuts()
  }
})

// Lifecycle
onBeforeUnmount(() => {
  unbindAllShortcuts()
})
</script>
