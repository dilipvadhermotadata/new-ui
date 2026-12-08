// OS-aware uninstall action configuration (TFS-42940 / PSR).
//
// The backend collapses every linux/unix flavour into a single UNIX bucket for
// uninstall actions, so the UI exposes three platforms only: Windows, Linux
// (UNIX) and macOS (MAC). The platform value sent to the server is the lowercase
// enum name — windows | unix | mac — matching PlatformUninstallAction.platform.
//
// Script types and file extensions below mirror UninstallScriptType on the
// server. Command text is otherwise free-form — the server is the source of
// truth for command validation.

export const OS_PLATFORM_TABS = [
  { key: 'windows', labelKey: 'windows' },
  { key: 'unix', labelKey: 'linux' },
  { key: 'mac', labelKey: 'macos' },
]

export const OS_UNINSTALL_CONFIG = {
  windows: {
    commandPlaceholder: 'msiexec /x {GUID} /qn\n"C:\\Program Files\\App\\uninstall.exe" /S',
    scriptTypes: ['ps1', 'bat', 'vbs', 'reg'],
    fileExtensions: ['ps1', 'bat', 'vbs', 'reg'],
  },
  unix: {
    commandPlaceholder: 'apt remove package -y',
    scriptTypes: ['sh'],
    fileExtensions: ['sh'],
  },
  mac: {
    commandPlaceholder: 'rm -rf "/Applications/Application.app"',
    scriptTypes: ['sh'],
    fileExtensions: ['sh'],
  },
}

const SCRIPT_TYPE_LABEL_KEY = {
  ps1: 'powershell_ps1',
  bat: 'batch_bat',
  vbs: 'vbscript_vbs',
  reg: 'reg_registry',
  sh: 'shell_script_sh',
}

// Maps an uploaded file extension to its script type for the given OS.
export function scriptTypeForExtension(osKey, ext) {
  const config = OS_UNINSTALL_CONFIG[osKey]
  if (!config) {
    return null
  }
  const normalized = String(ext || '').toLowerCase()
  return config.scriptTypes.includes(normalized) ? normalized : null
}

export function scriptTypeOptionsForOs(osKey, translate) {
  const config = OS_UNINSTALL_CONFIG[osKey]
  if (!config) {
    return []
  }
  return config.scriptTypes.map((value) => ({
    value,
    label: translate(SCRIPT_TYPE_LABEL_KEY[value] || value),
  }))
}

export function fileExtensionsForOs(osKey) {
  return OS_UNINSTALL_CONFIG[osKey]?.fileExtensions || []
}

const OS_KEYS = OS_PLATFORM_TABS.map((tab) => tab.key)

// Aliases for the platform string coming off the server. The backend enum is
// windows | unix | mac, but other producers (discovery agents, imports, older
// records) may send a different casing or a linux-family name. Everything below
// resolves to one of the three canonical tab keys so an entry is never silently
// dropped — the failure mode where Windows mapped but the second OS did not.
const PLATFORM_ALIASES = {
  windows: 'windows',
  win: 'windows',
  unix: 'unix',
  linux: 'unix',
  mac: 'mac',
  macos: 'mac',
  osx: 'mac',
  darwin: 'mac',
}

// Resolves any incoming platform value to a canonical OS key, or null when it
// cannot be mapped to one of windows | unix | mac.
export function normalizePlatformKey(platform) {
  const value = String(platform || '')
    .trim()
    .toLowerCase()
  if (!value) {
    return null
  }
  if (OS_KEYS.includes(value)) {
    return value
  }
  return PLATFORM_ALIASES[value] || null
}

export function emptyPlatformAction() {
  return {
    actionType: 'pre_uninstall_command',
    silentUninstallCommand: '',
    scriptType: null,
    uninstallScript: '',
    uploadedScriptName: '',
  }
}

export function defaultPlatformActionMap() {
  return OS_KEYS.reduce((map, key) => {
    map[key] = emptyPlatformAction()
    return map
  }, {})
}

// Builds the per-tab editing map from the server platformActions array. When the
// array is empty (legacy rule/policy saved before this feature) the legacy flat
// fields seed the Windows tab so the record still opens and can be re-saved.
export function platformActionsToMap(platformActions, legacy) {
  const map = defaultPlatformActionMap()
  if (Array.isArray(platformActions) && platformActions.length) {
    platformActions.forEach((action) => {
      const key = normalizePlatformKey(action && action.platform)
      if (!key) {
        return
      }
      map[key] = {
        actionType: action.actionType || 'pre_uninstall_command',
        silentUninstallCommand: action.silentUninstallCommand || '',
        scriptType: action.scriptType || null,
        uninstallScript: action.uninstallScript || '',
        uploadedScriptName: '',
      }
    })
    return map
  }
  if (legacy && (legacy.silentUninstallCommand || legacy.uninstallScript)) {
    map.windows = {
      actionType:
        legacy.actionType ||
        (legacy.uninstallScript ? 'script_uninstall_command' : 'pre_uninstall_command'),
      silentUninstallCommand: legacy.silentUninstallCommand || '',
      scriptType: legacy.scriptType || null,
      uninstallScript: legacy.uninstallScript || '',
      uploadedScriptName: '',
    }
  }
  return map
}

function isActionConfigured(action) {
  if (!action) {
    return false
  }
  return action.actionType === 'script_uninstall_command'
    ? Boolean((action.uninstallScript || '').trim())
    : Boolean((action.silentUninstallCommand || '').trim())
}

// Emits one platformActions entry per configured platform. A platform with no
// command and no script is skipped so it is never sent to the server.
export function mapToPlatformActions(map) {
  if (!map) {
    return []
  }
  return OS_KEYS.filter((key) => isActionConfigured(map[key])).map((key) => {
    const action = map[key]
    const isScript = action.actionType === 'script_uninstall_command'
    return {
      platform: key,
      actionType: action.actionType,
      silentUninstallCommand: isScript ? null : action.silentUninstallCommand || null,
      scriptType: isScript ? action.scriptType || null : null,
      uninstallScript: isScript ? action.uninstallScript || null : null,
    }
  })
}

// True when at least one platform tab has a command or a script.
export function hasAnyPlatformAction(map) {
  return OS_KEYS.some((key) => isActionConfigured(map && map[key]))
}
