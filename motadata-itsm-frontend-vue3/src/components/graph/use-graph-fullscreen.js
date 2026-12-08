import { ref } from 'vue'

/**
 * Fullscreen state for a graph canvas, paired with a <Teleport to="body"> —
 * the app header sits in a higher stacking context, so the canvas has to leave
 * this subtree rather than out-bid it on z-index.
 *
 * `onSettled` runs after two frames: one is not enough for the teleported node
 * to be laid out, and fitView measures a stale box if it fires earlier.
 */
export function useGraphFullscreen(onSettled) {
  const isFullscreen = ref(false)

  const toggleFullscreen = () => {
    isFullscreen.value = !isFullscreen.value
    if (onSettled) requestAnimationFrame(() => requestAnimationFrame(() => onSettled()))
  }

  return { isFullscreen, toggleFullscreen }
}
