/**
 * Vanilla-JS NodeView for the emailHistory atom node.
 *
 * Renders a subtle "loading" indicator at the boundary between the composing
 * area and the not-yet-injected history. An IntersectionObserver fires
 * `onBecomeVisible()` whenever this element scrolls into view (with a 400px
 * pre-load margin), triggering the next batch injection from rich-editor.vue.
 *
 * The background requestIdleCallback loop in rich-editor.vue provides a
 * parallel injection path — whichever fires first wins the next batch.
 *
 * When all blocks have been injected, rich-editor.vue deletes this node from
 * the ProseMirror document, which calls destroy() and disconnects the observer.
 */
export function createEmailHistoryNodeView({ onBecomeVisible }) {
  return () => {
    const dom = document.createElement('div')
    dom.className = 'email-history-loading-indicator'
    dom.contentEditable = 'false'
    dom.textContent = '· · ·'

    // Expand the viewport's bottom edge by 20px so the observer fires before
    // the user's scroll actually reaches the sentinel — the next batch starts
    // loading while there is still a small buffer of visible content above.
    // rootMargin order: top right bottom left — we only expand the bottom.
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) onBecomeVisible()
      },
      { rootMargin: '0px 0px 20px 0px' }
    )
    observer.observe(dom)

    return {
      dom,
      ignoreMutation: () => true,
      stopEvent: () => false,
      update(updatedNode) {
        return updatedNode.type.name === 'emailHistory'
      },
      destroy() {
        observer.disconnect()
      },
    }
  }
}
