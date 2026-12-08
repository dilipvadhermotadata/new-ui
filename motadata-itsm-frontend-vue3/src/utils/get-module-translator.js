import i18n from '../i18n'

export function getModuleTranslator(moduleName) {
  return function __t(key, ...args) {
    return i18n.global.t(`${moduleName ? `${moduleName}.` : ''}${key}`, ...args)
  }
}

export function getRootTranslator() {
  return getModuleTranslator()
}

export function getModulePluaralTranslator(moduleName) {
  return function __tc(key, count, ...args) {
    // Vue I18n v9+ uses the "plural" option in t()
    const options = args[0] && typeof args[0] === 'object' ? { ...args[0], count } : { count }
    return i18n.global.t(`${moduleName ? `${moduleName}.` : ''}${key}`, options)
  }
}

// Use i18n.global.t with the "plural" option for pluralization
export function getRootPluaralTranslator() {
  return function __tc(key, count, ...args) {
    // Vue I18n v9+ uses the "plural" option in t()
    const options = args[0] && typeof args[0] === 'object' ? { ...args[0], count } : { count }
    return i18n.global.t(key, options)
  }
}
