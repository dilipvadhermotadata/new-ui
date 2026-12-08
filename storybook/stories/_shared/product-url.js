/**
 * Address of the live product, for "Where it is used in the product" links.
 * The product router uses history mode, so a screen is <base><route path>.
 * Override per browser with the input on any component page (saved in
 * localStorage 'sb.productBaseUrl').
 */
import { ref } from 'vue'

export const DEFAULT = 'http://localhost:3001'
const KEY = 'sb.productBaseUrl'

const read = () => {
  try { return localStorage.getItem(KEY) || DEFAULT } catch { return DEFAULT }
}

/** Reactive, so every open section re-renders when it changes. */
export const productBase = ref(read())

export function setProductBase(url) {
  const v = (url || '').trim().replace(/\/+$/, '')
  try { v && v !== DEFAULT ? localStorage.setItem(KEY, v) : localStorage.removeItem(KEY) } catch { /* private mode */ }
  productBase.value = v || DEFAULT
}

export const productUrl = (path) => (productBase.value ? productBase.value.replace(/\/+$/, '') + (path.startsWith('/') ? path : '/' + path) : null)
