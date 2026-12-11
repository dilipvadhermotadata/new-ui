import{R as l}from"./iframe-B4WXaHM8.js";import"./preload-helper-C1FmrZbK.js";const p={title:"App components/Overlays/FlotoConfirmModal",tags:["autodocs"],parameters:{controls:{disable:!0},docs:{description:{component:"The yes/no confirmation dialog built on `MModal`, with `#icon` beside `#message`, used in 161 places."}}}},e={name:"All variants",render:()=>({setup:()=>{const n=l({}),t=l({});return{open:n,processing:t,confirm:o=>{t[o]=!0,setTimeout(()=>{t[o]=!1,n[o]=!1},1e3)}}},template:`
      <div>
        <sb-variants title="How it opens and closes" note="click to open; the default button wording is placeholder text here">
          <sb-cell label=":open + prevent-auto-close-on-confirm + :processing: Yes spins, No is hidden, the parent closes it">
            <m-button variant="default" @click="open.processing = true">Delete with processing</m-button>
            <floto-confirm-modal
              :open="open.processing"
              prevent-auto-close-on-confirm
              :processing="processing.processing"
              @cancel="open.processing = false"
              @confirm="confirm('processing')"
            >
              <template #icon><m-icon name="trash-alt" class="w-full text-secondary-red" size="2x" /></template>
              <template #message>Are you sure you want to delete this leave?</template>
            </floto-confirm-modal>
          </sb-cell>
          <sb-cell label="v-model: closes as soon as Yes is clicked, so :processing never shows">
            <m-button variant="default" @click="open.model = true">Delete with v-model</m-button>
            <floto-confirm-modal v-model="open.model" @confirm="open.model = false">
              <template #icon><m-icon name="trash-alt" class="w-full text-secondary-red" size="2x" /></template>
              <template #message>Are you sure you want to delete this task?</template>
            </floto-confirm-modal>
          </sb-cell>
          <sb-cell label="#trigger: renders next to the modal; opening is still done through state">
            <floto-confirm-modal v-model="open.trigger" no-icon-shadow @confirm="open.trigger = false">
              <template #trigger><m-button variant="default" @click="open.trigger = true">Open from #trigger</m-button></template>
              <template #icon><m-icon name="exclamation-circle" class="w-full text-secondary-orange justify-center flex" size="3x" /></template>
              <template #message>Are you sure you want to change this option?</template>
            </floto-confirm-modal>
          </sb-cell>
        </sb-variants>

        <sb-variants title="#icon" note="the size and colour are set by the caller; click to open">
          <sb-cell label="trash-alt, secondary-red, 2x: delete">
            <m-button variant="default" @click="open.remove = true">Delete</m-button>
            <floto-confirm-modal v-model="open.remove" @confirm="open.remove = false">
              <template #icon><m-icon name="trash-alt" class="w-full text-secondary-red" size="2x" /></template>
              <template #message>Are you sure you want to remove these form rules?</template>
            </floto-confirm-modal>
          </sb-cell>
          <sb-cell label="toggle-on, primary, 2x, centred: enable">
            <m-button variant="default" @click="open.enable = true">Enable</m-button>
            <floto-confirm-modal v-model="open.enable" @confirm="open.enable = false">
              <template #icon>
                <div class="flex w-full justify-center"><m-icon name="toggle-on" class="text-primary" size="2x" /></div>
              </template>
              <template #message><span>Are you sure you want to enable this form rule?</span></template>
            </floto-confirm-modal>
          </sb-cell>
          <sb-cell label="toggle-off, primary, 2x, centred: disable">
            <m-button variant="default" @click="open.disable = true">Disable</m-button>
            <floto-confirm-modal v-model="open.disable" @confirm="open.disable = false">
              <template #icon>
                <div class="flex w-full justify-center"><m-icon name="toggle-off" class="text-primary" size="2x" /></div>
              </template>
              <template #message><span>Are you sure you want to disable this form rule?</span></template>
            </floto-confirm-modal>
          </sb-cell>
          <sb-cell label="no-icon-shadow, check, secondary-green, 3x">
            <m-button variant="default" @click="open.resolve = true">Resolve</m-button>
            <floto-confirm-modal :open="open.resolve" no-icon-shadow @hide="open.resolve = false" @cancel="open.resolve = false" @confirm="open.resolve = false">
              <template #icon><m-icon name="check" class="w-full text-secondary-green" size="3x" /></template>
              <template #message>Are you sure you want to resolve this request?</template>
            </floto-confirm-modal>
          </sb-cell>
        </sb-variants>

        <sb-variants title="#actions" note="replaces the Yes and No buttons, and the body can be your own too; click to open">
          <sb-cell label="#actions: custom wording, hide Cancel while processing">
            <m-button variant="default" @click="open.custom = true">Custom buttons</m-button>
            <floto-confirm-modal :open="open.custom" prevent-auto-close-on-confirm :processing="processing.custom" @cancel="open.custom = false">
              <template #icon><m-icon name="trash-alt" class="w-full text-secondary-red" size="2x" /></template>
              <template #message>Clear the selected details for this user?</template>
              <template #actions>
                <m-button id="yes-btn" :loading="processing.custom" @click.stop="confirm('custom')">Clear</m-button>
                <m-button v-if="!processing.custom" id="no-btn" class="mx-1" variant="default" @click.stop="open.custom = false">Cancel</m-button>
              </template>
            </floto-confirm-modal>
          </sb-cell>
        </sb-variants>
      </div>`})},u=["AllVariants"];var s,a,r;e.parameters={...e.parameters,docs:{...(s=e.parameters)==null?void 0:s.docs,source:{originalSource:`{
  name: 'All variants',
  render: () => ({
    setup: () => {
      const open = reactive({});
      const processing = reactive({});
      // The common pattern: keep the modal open and spinning until the call returns
      const confirm = key => {
        processing[key] = true;
        setTimeout(() => {
          processing[key] = false;
          open[key] = false;
        }, 1000);
      };
      return {
        open,
        processing,
        confirm
      };
    },
    template: \`
      <div>
        <sb-variants title="How it opens and closes" note="click to open; the default button wording is placeholder text here">
          <sb-cell label=":open + prevent-auto-close-on-confirm + :processing: Yes spins, No is hidden, the parent closes it">
            <m-button variant="default" @click="open.processing = true">Delete with processing</m-button>
            <floto-confirm-modal
              :open="open.processing"
              prevent-auto-close-on-confirm
              :processing="processing.processing"
              @cancel="open.processing = false"
              @confirm="confirm('processing')"
            >
              <template #icon><m-icon name="trash-alt" class="w-full text-secondary-red" size="2x" /></template>
              <template #message>Are you sure you want to delete this leave?</template>
            </floto-confirm-modal>
          </sb-cell>
          <sb-cell label="v-model: closes as soon as Yes is clicked, so :processing never shows">
            <m-button variant="default" @click="open.model = true">Delete with v-model</m-button>
            <floto-confirm-modal v-model="open.model" @confirm="open.model = false">
              <template #icon><m-icon name="trash-alt" class="w-full text-secondary-red" size="2x" /></template>
              <template #message>Are you sure you want to delete this task?</template>
            </floto-confirm-modal>
          </sb-cell>
          <sb-cell label="#trigger: renders next to the modal; opening is still done through state">
            <floto-confirm-modal v-model="open.trigger" no-icon-shadow @confirm="open.trigger = false">
              <template #trigger><m-button variant="default" @click="open.trigger = true">Open from #trigger</m-button></template>
              <template #icon><m-icon name="exclamation-circle" class="w-full text-secondary-orange justify-center flex" size="3x" /></template>
              <template #message>Are you sure you want to change this option?</template>
            </floto-confirm-modal>
          </sb-cell>
        </sb-variants>

        <sb-variants title="#icon" note="the size and colour are set by the caller; click to open">
          <sb-cell label="trash-alt, secondary-red, 2x: delete">
            <m-button variant="default" @click="open.remove = true">Delete</m-button>
            <floto-confirm-modal v-model="open.remove" @confirm="open.remove = false">
              <template #icon><m-icon name="trash-alt" class="w-full text-secondary-red" size="2x" /></template>
              <template #message>Are you sure you want to remove these form rules?</template>
            </floto-confirm-modal>
          </sb-cell>
          <sb-cell label="toggle-on, primary, 2x, centred: enable">
            <m-button variant="default" @click="open.enable = true">Enable</m-button>
            <floto-confirm-modal v-model="open.enable" @confirm="open.enable = false">
              <template #icon>
                <div class="flex w-full justify-center"><m-icon name="toggle-on" class="text-primary" size="2x" /></div>
              </template>
              <template #message><span>Are you sure you want to enable this form rule?</span></template>
            </floto-confirm-modal>
          </sb-cell>
          <sb-cell label="toggle-off, primary, 2x, centred: disable">
            <m-button variant="default" @click="open.disable = true">Disable</m-button>
            <floto-confirm-modal v-model="open.disable" @confirm="open.disable = false">
              <template #icon>
                <div class="flex w-full justify-center"><m-icon name="toggle-off" class="text-primary" size="2x" /></div>
              </template>
              <template #message><span>Are you sure you want to disable this form rule?</span></template>
            </floto-confirm-modal>
          </sb-cell>
          <sb-cell label="no-icon-shadow, check, secondary-green, 3x">
            <m-button variant="default" @click="open.resolve = true">Resolve</m-button>
            <floto-confirm-modal :open="open.resolve" no-icon-shadow @hide="open.resolve = false" @cancel="open.resolve = false" @confirm="open.resolve = false">
              <template #icon><m-icon name="check" class="w-full text-secondary-green" size="3x" /></template>
              <template #message>Are you sure you want to resolve this request?</template>
            </floto-confirm-modal>
          </sb-cell>
        </sb-variants>

        <sb-variants title="#actions" note="replaces the Yes and No buttons, and the body can be your own too; click to open">
          <sb-cell label="#actions: custom wording, hide Cancel while processing">
            <m-button variant="default" @click="open.custom = true">Custom buttons</m-button>
            <floto-confirm-modal :open="open.custom" prevent-auto-close-on-confirm :processing="processing.custom" @cancel="open.custom = false">
              <template #icon><m-icon name="trash-alt" class="w-full text-secondary-red" size="2x" /></template>
              <template #message>Clear the selected details for this user?</template>
              <template #actions>
                <m-button id="yes-btn" :loading="processing.custom" @click.stop="confirm('custom')">Clear</m-button>
                <m-button v-if="!processing.custom" id="no-btn" class="mx-1" variant="default" @click.stop="open.custom = false">Cancel</m-button>
              </template>
            </floto-confirm-modal>
          </sb-cell>
        </sb-variants>
      </div>\`
  })
}`,...(r=(a=e.parameters)==null?void 0:a.docs)==null?void 0:r.source}}};export{e as AllVariants,u as __namedExportsOrder,p as default};
