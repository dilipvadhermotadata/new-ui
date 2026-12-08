import {
  getRootTranslator,
  getRootPluaralTranslator,
  getModuleTranslator,
} from '@utils/get-module-translator'
import config from '../config'

// Root-scope translators. Eagerly created at import; safe to call at render time.
export const __rootTc = getRootPluaralTranslator()
export const __rootT = getRootTranslator()
export const __mt = getModuleTranslator(config.translationKey)
