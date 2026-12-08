import { onBeforeUnmount } from 'vue'
import { expect, waitFor } from 'storybook/test'
import FlotoThemeComponent from '@components/_base-theme-component.vue'
import { useBrandingStore } from '@state/branding/brandingStore'
import {
  transformColorPaletteForClient,
  defaultColorPalette,
} from '@modules/organization/views/theme/utils'
import { autoVariants } from '../../_shared/AutoVariants'

const STYLE_ID = 'custom-theme-style-tag'

/** Branded palette in the client shape the branding API stores (`general@@light_theme@@--primary`). */
const brandPalette = (primary, primaryAlt) => ({
  ...transformColorPaletteForClient(defaultColorPalette),
  'general@@light_theme@@--primary': primary,
  'general@@light_theme@@--primary-alt': primaryAlt,
})

/**
 * Applies the tenant's **brand colour palette** (Admin → Organization → Theme)
 * to the whole app: it writes a `<style id="custom-theme-style-tag">` at the end
 * of `<head>` with the `--primary`, `--primary-alt`, button and link variables
 * for light and dark themes (derived hover/contrast colours included), keeps
 * that tag last so it wins the cascade, and updates `<meta name="theme-color">`.
 * `?colorpalette=` in the route previews an unsaved palette.
 *
 * Mounted once per portal layout (`technician-portal`, `support-portal`); this
 * demo sets the branding store and removes the style tag when it unmounts.
 */
const meta = {
  title: 'App Components/Utilities/Theme Component',
  component: FlotoThemeComponent,
  argTypes: {
    portal: { control: 'inline-radio', options: ['technician-portal', 'support-portal'], description: 'Which portal palette to apply. Required.' },
    default: { control: false, description: 'The portal layout.', table: { category: 'Slots' } },
  },
  args: { portal: 'technician-portal' },
  render: (args, { parameters }) => ({
    components: { FlotoThemeComponent },
    setup() {
      const branding = useBrandingStore()
      const previous = branding.branding
      branding.$patch({
        branding: { ...(previous || {}), themeColorPalette: parameters.palette || undefined },
      })
      onBeforeUnmount(() => {
        branding.$patch({ branding: previous })
        document.getElementById(STYLE_ID)?.remove()
      })
      return { args }
    },
    template: `
      <FlotoThemeComponent v-bind="args">
        <div class="sb-frame" style="width:560px">
          <div class="flex items-center gap-3 mb-3">
            <MButton>Create Incident</MButton>
            <MButton outline>Export</MButton>
            <a href="#" @click.prevent>View SLA policy</a>
          </div>
          <div class="flex gap-2">
            <div class="w-16 h-10 rounded" style="background:var(--primary)" title="--primary"></div>
            <div class="w-16 h-10 rounded" style="background:var(--primary-alt)" title="--primary-alt"></div>
          </div>
          <small class="text-neutral-light">Swatches: <code>--primary</code>, <code>--primary-alt</code></small>
        </div>
      </FlotoThemeComponent>`,
  }),
}
export default meta

/** No saved palette: the default ServiceOps palette is applied. */
export const DefaultPalette = {
  play: async () => {
    await waitFor(() => expect(document.getElementById(STYLE_ID)?.textContent).toContain('--primary'))
  },
}

/** A tenant brand palette (teal) re-colours primary buttons, links and nav. */
export const BrandPalette = {
  parameters: { palette: { 'technician-portal': brandPalette('#0f766e', '#134e4a') } },
  play: async () => {
    await waitFor(() => expect(document.getElementById(STYLE_ID)?.textContent).toContain('#0f766e'))
  },
}

/** Brand colour too close to body text: links keep the default blue (WCAG 1.4.1). */
export const LowContrastPrimary = {
  parameters: { palette: { 'technician-portal': brandPalette('#1c2333', '#101622') } },
}

/** Every variant this component offers, with how often the product uses each one. */
export const AllVariants = autoVariants(meta, 'FlotoThemeComponent')
