<!--
  Proposed Button for the new design system ("Suggested" mode).
  Not used by the product yet: it is the target API shown to the team.

  variant  primary | secondary | tertiary | link | ai   (default: secondary)
           ai: actions done by AI (Reply with AI): lilac fill and border, solid colours
  tone     default | danger | inherit                (default: default)
           inherit: tertiary only, takes the colour of what it sits on (close × in an alert)
  size     sm 28px | md 32px | lg 40px               (default: md)
  iconOnly square button; aria-label is required
  pressed  a toggle (quick filters): true = on, drawn in ink; false = off; unset = a normal button
  loading, disabled, block
  slots    default (label), #leading, #trailing (icons)

  Uses the product's own tokens only.
-->
<template>
  <component
    :is="href ? 'a' : 'button'"
    :href="href"
    :type="href ? undefined : type"
    class="ds-btn"
    :class="[`ds-btn--${variant}`, `ds-btn--${size}`, pressed === true && 'ds-btn--pressed', tone === 'danger' && 'ds-btn--danger', tone === 'inherit' && 'ds-btn--inherit', iconOnly && 'ds-btn--icon', block && 'ds-btn--block', loading && 'ds-btn--loading']"
    :disabled="href ? undefined : disabled || loading"
    :aria-disabled="disabled || loading || undefined"
    :aria-busy="loading || undefined"
    :aria-pressed="pressed === undefined ? undefined : pressed"
    :data-state="forceState"
  >
    <span v-if="loading" class="ds-btn__spinner" aria-hidden="true" />
    <span v-if="$slots.leading && !loading" class="ds-btn__icon"><slot name="leading" /></span>
    <span v-if="!iconOnly" class="ds-btn__label"><slot /></span>
    <span v-else class="ds-btn__icon"><slot /></span>
    <span v-if="$slots.trailing" class="ds-btn__icon"><slot name="trailing" /></span>
  </component>
</template>

<script setup>
defineOptions({ name: 'DsButton' })
defineProps({
  variant: { type: String, default: 'secondary', validator: (v) => ['primary', 'secondary', 'tertiary', 'link', 'ai'].includes(v) },
  tone: { type: String, default: 'default', validator: (v) => ['default', 'danger', 'inherit'].includes(v) },
  size: { type: String, default: 'md', validator: (v) => ['sm', 'md', 'lg'].includes(v) },
  iconOnly: { type: Boolean, default: false },
  loading: { type: Boolean, default: false },
  disabled: { type: Boolean, default: false },
  block: { type: Boolean, default: false },
  type: { type: String, default: 'button' },
  href: { type: String, default: undefined },
  pressed: { type: Boolean, default: undefined },
  /** Storybook only: draw a state (hover, focus, active) without interacting. */
  forceState: { type: String, default: undefined },
})
</script>

<style>
/* Re-based on the product's own button (design/buttons.less, variable.less):
   30px high, 0.8rem text, 4px corners, the same primary/default/transparent
   colours. Only the inconsistencies are removed (19 variants -> 4, 6 sizes -> 3). */
.ds-btn {
  --ds-h: 30px;
  --ds-px: 12px;
  --ds-fs: var(--ds-text-body);
  --ds-bg: transparent;
  --ds-fg: var(--page-text-color);
  --ds-bd: transparent;
  --ds-bg-hover: var(--ds-state-hover);
  --ds-fg-hover: var(--ds-fg);
  --ds-bd-hover: var(--ds-bd);
  --ds-shadow-hover: none;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 6px;
  box-sizing: border-box;
  height: var(--ds-h);
  padding: 0 var(--ds-px);
  /* Longhands: a var() with an `inherit` fallback inside the font shorthand is invalid and the
     whole line was dropped (buttons took their parent's size). Weight 400, as the product's buttons. */
  font-family: inherit;
  font-size: var(--ds-fs);
  font-weight: var(--ds-weight-regular);
  line-height: 1;
  color: var(--ds-fg);
  background: var(--ds-bg);
  border: 1px solid var(--ds-bd);
  border-radius: 4px;
  cursor: pointer;
  white-space: nowrap;
  text-decoration: none;
  transition: background-color 0.15s, color 0.15s, border-color 0.15s, box-shadow 0.15s;
  position: relative;
  vertical-align: middle;
}
.ds-btn:hover:not(:disabled),
.ds-btn[data-state='hover'] {
  background: var(--ds-bg-hover);
  color: var(--ds-fg-hover);
  border-color: var(--ds-bd-hover);
  box-shadow: var(--ds-shadow-hover);
}
.ds-btn:active:not(:disabled),
.ds-btn[data-state='active'] {
  filter: brightness(0.94);
}
.ds-btn:focus-visible,
.ds-btn[data-state='focus'] {
  outline: 2px solid var(--primary-button-bg, var(--primary));
  outline-offset: 2px;
}
.ds-btn:disabled,
.ds-btn[aria-disabled='true'] {
  cursor: not-allowed;
  background: var(--ds-disabled-bg);
  border-color: var(--ds-disabled-border);
  color: var(--ds-text-disabled);
  box-shadow: none;
}
.ds-btn--link:disabled,
.ds-btn--tertiary:disabled {
  background: transparent;
  border-color: transparent;
}

/* Sizes: small toolbars 26px (product .button-action-sm), default 30px (product @btn-height), large 36px */
.ds-btn--sm { --ds-h: 26px; --ds-px: 10px; --ds-fs: var(--ds-text-small); }
.ds-btn--md { --ds-h: 30px; --ds-px: 12px; --ds-fs: var(--ds-text-body); }
.ds-btn--lg { --ds-h: 36px; --ds-px: 16px; --ds-fs: var(--ds-text-base); }
.ds-btn--icon { width: var(--ds-h); padding: 0; }
.ds-btn--block { display: flex; width: 100%; }

/* Variants: the product's primary, default and transparent buttons */
.ds-btn--primary {
  --ds-bg: var(--primary-button-bg);
  --ds-fg: var(--primary-button-text);
  --ds-bd: var(--primary-button-bg);
  --ds-bg-hover: var(--ds-brand-hover);
  --ds-fg-hover: var(--primary-button-hover-text);
  --ds-bd-hover: var(--ds-brand-hover);
  --ds-shadow-hover: 0 0 8px -2px var(--primary-button-bg);
}
.ds-btn--secondary {
  --ds-bg: var(--default-button-bg);
  --ds-fg: var(--default-button-text);
  --ds-bd: var(--ds-control-border);
  --ds-bg-hover: var(--ds-state-hover); /* the one hover colour (tokens.css: STATE COLOURS) */
  --ds-fg-hover: var(--default-button-hover-text);
  --ds-bd-hover: var(--ds-control-border-hover);
}
.ds-btn--tertiary {
  --ds-fg: var(--button-transparent-text);
  --ds-bg-hover: var(--ds-state-hover);
  --ds-fg-hover: var(--page-text-color);
}
.ds-btn--link {
  /* Text colour, not blue (design decision 2026-12-10): a link button reads as a quiet action; dotted underline, solid on hover. */
  --ds-fg: var(--page-text-color);
  --ds-bg-hover: transparent;
  height: auto;
  padding: 0;
  border: 0;
  /* At rest: light grey round dots (shows it can be clicked, stays quiet).
     Hover / focus: a solid line in the text colour. Colour + style + weight all change, so the two read apart. */
  text-decoration: underline dotted var(--ds-link-dot, var(--neutral-light)); /* --ds-link-dot: set by a parent on a tint (Alert) */
  text-decoration-thickness: 2px;
  text-underline-offset: 4px;
}
.ds-btn--link:hover:not(:disabled),
.ds-btn--link:focus-visible,
.ds-btn--link[data-state='hover'] { text-decoration: underline solid currentColor; text-decoration-thickness: 1.5px; }
.ds-btn--link:disabled { text-decoration: none; }

/* Danger tone: the product's error button colours */
.ds-btn--primary.ds-btn--danger {
  --ds-bg: var(--error-button-bg);
  --ds-fg: var(--error-button-text);
  --ds-bd: var(--error-button-bg);
  --ds-bg-hover: var(--error-button-hover-bg);
  --ds-fg-hover: var(--error-button-hover-text);
  --ds-bd-hover: var(--error-button-hover-bg);
  --ds-shadow-hover: 0 0 8px -2px var(--error-button-bg);
}
/* Secondary danger = a light red button (Delete in a confirm dialog): solid light red fill,
   light red border, dark red text (4.6:1 on the fill); hover a step stronger. Solid colours only. */
.ds-btn--secondary.ds-btn--danger {
  --ds-bg: color-mix(in srgb, var(--secondary-red) 6%, var(--page-background-color));
  --ds-fg: var(--secondary-red-dark);
  --ds-bd: var(--ds-danger-border);
  --ds-bg-hover: var(--ds-danger-tint);
  --ds-fg-hover: var(--secondary-red-dark);
  --ds-bd-hover: var(--secondary-red-dark);
}
.ds-btn--tertiary.ds-btn--danger {
  --ds-fg: var(--secondary-red);
  --ds-bg-hover: var(--red-50);
  --ds-fg-hover: var(--secondary-red-dark);
}
.ds-btn--link.ds-btn--danger { --ds-fg: var(--secondary-red); }
/* Inherit tone: the colour of the surface it sits on, a tint of it on hover (never a grey box on a coloured banner) */
.ds-btn--tertiary.ds-btn--inherit {
  --ds-fg: currentColor;
  --ds-fg-hover: currentColor;
  --ds-bg-hover: var(--ds-inherit-hover, var(--ds-neutral-tint)); /* solid tint set by the surface (Alert) */
}

/* Pressed toggle: ink fill, page-colour text (approved prototype: selected = ink) */
.ds-btn--pressed {
  --ds-bg: var(--ds-selected);
  --ds-fg: var(--ds-selected-text);
  --ds-bd: var(--ds-selected);
  --ds-bg-hover: var(--ds-brand-hover);
  --ds-fg-hover: var(--ds-selected-text);
  --ds-bd-hover: var(--ds-brand-hover);
}
/* AI: lilac, solid tints only */
.ds-btn--ai {
  --ds-bg: var(--ds-ai-tint);
  --ds-fg: var(--ds-ai-text);
  --ds-bd: var(--ds-ai-border-strong);
  --ds-bg-hover: var(--ds-ai-fill);
  --ds-fg-hover: var(--ds-ai-text);
  --ds-bd-hover: var(--ds-ai);
}
.ds-btn--ai .ds-btn__icon { color: var(--ds-ai); }

/* Dashed edge (product variant="dashed"): secondary colours, dashed 1px border */
.ds-btn--secondary.ds-btn--dashed { border-style: dashed; }

/* Loading */
.ds-btn--loading { cursor: progress; }
.ds-btn__spinner {
  width: 14px;
  height: 14px;
  border-radius: 50%;
  border: 2px solid currentColor;
  border-right-color: transparent;
  animation: ds-spin 0.7s linear infinite;
}
@keyframes ds-spin { to { transform: rotate(360deg); } }
@media (prefers-reduced-motion: reduce) { .ds-btn__spinner { animation-duration: 2s; } }
.ds-btn__icon { display: inline-flex; align-items: center; }
</style>
