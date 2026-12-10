import{r as w,az as L,R as Y}from"./iframe-B4WXaHM8.js";import"./preload-helper-C1FmrZbK.js";const{fn:K,expect:a,userEvent:n,waitFor:G,within:t}=__STORYBOOK_MODULE_TEST__,V={title:"Feedback/Drawer",component:L,tags:["autodocs"],parameters:{docs:{description:{component:'A panel that slides in from an edge of the screen over the page, for details or a longer form that the user opens from a list or a button. It has a title, a body, an optional footer and an `#extra` area in the header.\n\nIt does not sit in the middle of the page and does not hold a single question. A centred dialog with Ok and Cancel is MModal; a short hint or card next to an element is MTooltip or MPopover; a message inside the page is MAlert.\n\nAlways pass `:open` and close it on `@close`, as the product does. `MDrawer` does not open by itself: the `open` function from `#trigger` and the built-in "Open Drawer" button have no effect. The body has no padding, so add your own.\n\n**Behaviour**\n- It opens when you set `:open` to true. The panel is rendered into the page body.\n- Clicking the close icon emits `close` once.\n- Clicking the dark backdrop closes it and emits `close` once.\n- Your own buttons (for example Cancel in the footer) close it by setting your `open` value to false.\n\n**Rules**\n- Keep `open` in your page state, set it to false in `@close`, and also set it to false from your own buttons.\n- Choose `placement` by purpose: `right` (the default) for details and forms; `width` applies to left and right, `height` to top and bottom.\n- Put the title in the `#title` slot, actions in `#footer`, and header controls in `#extra`.\n- Add your own padding inside the body, for example a `p-4` wrapper.'}}},argTypes:{placement:{control:"inline-radio",options:["right","left","top","bottom"],description:"Edge of the screen the panel slides in from. Default: right."},open:{description:"Whether the drawer is shown. You must control it and set it to false on close; it does not open or close by itself."},defaultOpen:{description:"Declared, but the panel is only drawn from open, so this does not open it. Use open. Default: false."},closable:{description:"Shows the close icon in the header; clicking it emits close. Default: true."},width:{description:'Width of a left or right drawer, a number of pixels or a CSS size such as "600px". Default: 45%.'},height:{description:"Height of a top or bottom drawer, a number of pixels or a CSS size. Default: 180."},push:{description:"Lets a drawer opened over this one push this one aside; an object sets the distance. Default: false."}},args:{placement:"right",closable:!0,width:"45%",height:240,onClose:K()},render:e=>({setup:()=>({args:e,open:w(!1)}),template:`
      <m-drawer v-bind="args" :open="open" @close="open = false">
        <template #trigger><m-button @click="open = true">Open drawer</m-button></template>
        <template #title><h4 class="mb-0">Request details</h4></template>
        <div class="p-4">Drawer body content.</div>
        <template #footer>
          <m-button variant="default" @click="open = false">Cancel</m-button>
        </template>
      </m-drawer>`})},l={},s={name:"All variants",parameters:{controls:{disable:!0}},render:()=>({setup:()=>({placements:["right","left","top","bottom"],widths:["500px","600px","30%","50%"],open:Y({})}),template:`
      <div>
        <sb-variants title="placement" note="click to open">
          <sb-cell v-for="p in placements" :key="p" :label="p">
            <m-drawer :open="open[p]" :placement="p" width="45%" :height="240" @close="open[p] = false">
              <template #trigger><m-button variant="default" @click="open[p] = true">{{ p }}</m-button></template>
              <template #title><h4 class="mb-0">Request details</h4></template>
              <div class="p-4">Opens from the {{ p }}.</div>
            </m-drawer>
          </sb-cell>
        </sb-variants>
        <sb-variants title="Description under the title" note="click to open. FlotoDrawer has more ways: see App components/Overlays/FlotoDrawer">
          <sb-cell label="#title with h5 + p">
            <m-drawer :open="open.desc" width="600px" @close="open.desc = false">
              <template #trigger><m-button variant="default" @click="open.desc = true">Add articles</m-button></template>
              <template #title>
                <div class="flex flex-col">
                  <h5 class="mb-0 font-medium">Add articles</h5>
                  <p class="text-neutral-light font-normal text-sm mb-0">Select articles from the knowledge base</p>
                </div>
              </template>
              <div class="p-4">Drawer body.</div>
            </m-drawer>
          </sb-cell>
        </sb-variants>
        <sb-variants title="width" note="values used in the product; click to open">
          <sb-cell v-for="w in widths" :key="w" :label="w">
            <m-drawer :open="open[w]" :width="w" @close="open[w] = false">
              <template #trigger><m-button variant="default" @click="open[w] = true">{{ w }}</m-button></template>
              <template #title><h4 class="mb-0">{{ w }} wide</h4></template>
              <div class="p-4">Drawer body.</div>
            </m-drawer>
          </sb-cell>
        </sb-variants>
        <sb-variants title="Options" note="click to open">
          <sb-cell label=":closable=false">
            <m-drawer :open="open.plain" :closable="false" width="45%" @close="open.plain = false">
              <template #trigger><m-button variant="default" @click="open.plain = true">Not closable</m-button></template>
              <template #title><h4 class="mb-0">No close icon</h4></template>
              <div class="p-4">Click the mask to close.</div>
            </m-drawer>
          </sb-cell>
          <sb-cell label="#footer">
            <m-drawer :open="open.footer" width="45%" @close="open.footer = false">
              <template #trigger><m-button variant="default" @click="open.footer = true">With footer</m-button></template>
              <template #title><h4 class="mb-0">With footer</h4></template>
              <div class="p-4">Drawer body.</div>
              <template #footer><m-button variant="default" @click="open.footer = false">Cancel</m-button></template>
            </m-drawer>
          </sb-cell>
          <sb-cell label="#extra">
            <m-drawer :open="open.extra" width="45%" @close="open.extra = false">
              <template #trigger><m-button variant="default" @click="open.extra = true">With extra</m-button></template>
              <template #title><h4 class="mb-0">With extra</h4></template>
              <template #extra><m-button size="small">Save</m-button></template>
              <div class="p-4">Drawer body.</div>
            </m-drawer>
          </sb-cell>
          <sb-cell label=":title ×2 prop">
            <m-drawer :open="open.titled" title="Create folder" width="45%" @close="open.titled = false">
              <template #trigger><m-button variant="default" @click="open.titled = true">Title prop</m-button></template>
              <div class="p-4">Drawer body.</div>
            </m-drawer>
          </sb-cell>
        </sb-variants>
        <sb-variants title="Binding" note="ant's close emits update:open and update:visible, so these work too; both pass through to ant. Click to open">
          <sb-cell label="v-model:open">
            <m-drawer v-model:open="open.bound" width="45%">
              <template #trigger><m-button variant="default" @click="open.bound = true">v-model:open</m-button></template>
              <template #title><h4 class="mb-0">v-model:open</h4></template>
              <div class="p-4">Drawer body.</div>
            </m-drawer>
          </sb-cell>
          <sb-cell label="v-model:visible ×4">
            <m-drawer v-model:visible="open.legacy" width="45%">
              <template #trigger><m-button variant="default" @click="open.legacy = true">v-model:visible</m-button></template>
              <template #title><h4 class="mb-0">v-model:visible</h4></template>
              <div class="p-4">Drawer body.</div>
            </m-drawer>
          </sb-cell>
        </sb-variants>
      </div>`})},r={args:{placement:"left"}},i={args:{placement:"bottom"}},o=()=>document.querySelector(".ant-drawer-open .ant-drawer-content"),u=()=>G(()=>a(o()).not.toBeNull()),h=()=>G(()=>a(document.querySelector(".ant-drawer-open")).toBeNull(),{timeout:3e3}),b=(e="")=>({parameters:{controls:{disable:!0}},render:()=>({setup:()=>({open:w(!1),closes:w(0)}),template:`
      <div>
        <m-drawer ${e} :open="open" @close="open = false; closes++">
          <template #trigger><m-button @click="open = true">Open drawer</m-button></template>
          <template #title><h4 class="mb-0">Request details</h4></template>
          <div class="p-4">Drawer body content.</div>
          <template #footer><m-button variant="default" @click="open = false">Cancel</m-button></template>
        </m-drawer>
        <p><small>closes: <b data-testid="closes">{{ closes }}</b></small></p>
      </div>`})}),p={name:"Opens when open is set",...b(),play:async({canvasElement:e})=>{await a(o()).toBeNull(),await n.click(t(e).getByRole("button",{name:"Open drawer"})),await u(),await a(t(o()).getByText("Request details")).toBeInTheDocument(),await a(t(o()).getByText("Drawer body content.")).toBeInTheDocument()}},c={name:"Close icon emits close once",...b(),play:async({canvasElement:e})=>{await n.click(t(e).getByRole("button",{name:"Open drawer"})),await u(),await n.click(document.querySelector(".ant-drawer-close")),await h(),await a(t(e).getByTestId("closes")).toHaveTextContent("1")}},d={name:"Footer button closes it",...b(),play:async({canvasElement:e})=>{await n.click(t(e).getByRole("button",{name:"Open drawer"})),await u(),await n.click(t(o()).getByRole("button",{name:"Cancel"})),await h()}},m={name:"Clicking the backdrop closes it",...b(),play:async({canvasElement:e})=>{await n.click(t(e).getByRole("button",{name:"Open drawer"})),await u(),await n.click(document.querySelector(".ant-drawer-mask")),await h(),await a(t(e).getByTestId("closes")).toHaveTextContent("1")}},j=["Right","AllVariants","Left","Bottom","OpensWhenOpenIsSet","CloseIconEmitsCloseOnce","FooterButtonCloses","BackdropClickCloses"];var v,f,g;l.parameters={...l.parameters,docs:{...(v=l.parameters)==null?void 0:v.docs,source:{originalSource:"{}",...(g=(f=l.parameters)==null?void 0:f.docs)==null?void 0:g.source}}};var y,k,x;s.parameters={...s.parameters,docs:{...(y=s.parameters)==null?void 0:y.docs,source:{originalSource:`{
  name: 'All variants',
  parameters: {
    controls: {
      disable: true
    }
  },
  render: () => ({
    setup: () => ({
      placements: ['right', 'left', 'top', 'bottom'],
      widths: ['500px', '600px', '30%', '50%'],
      open: reactive({})
    }),
    template: \`
      <div>
        <sb-variants title="placement" note="click to open">
          <sb-cell v-for="p in placements" :key="p" :label="p">
            <m-drawer :open="open[p]" :placement="p" width="45%" :height="240" @close="open[p] = false">
              <template #trigger><m-button variant="default" @click="open[p] = true">{{ p }}</m-button></template>
              <template #title><h4 class="mb-0">Request details</h4></template>
              <div class="p-4">Opens from the {{ p }}.</div>
            </m-drawer>
          </sb-cell>
        </sb-variants>
        <sb-variants title="Description under the title" note="click to open. FlotoDrawer has more ways: see App components/Overlays/FlotoDrawer">
          <sb-cell label="#title with h5 + p">
            <m-drawer :open="open.desc" width="600px" @close="open.desc = false">
              <template #trigger><m-button variant="default" @click="open.desc = true">Add articles</m-button></template>
              <template #title>
                <div class="flex flex-col">
                  <h5 class="mb-0 font-medium">Add articles</h5>
                  <p class="text-neutral-light font-normal text-sm mb-0">Select articles from the knowledge base</p>
                </div>
              </template>
              <div class="p-4">Drawer body.</div>
            </m-drawer>
          </sb-cell>
        </sb-variants>
        <sb-variants title="width" note="values used in the product; click to open">
          <sb-cell v-for="w in widths" :key="w" :label="w">
            <m-drawer :open="open[w]" :width="w" @close="open[w] = false">
              <template #trigger><m-button variant="default" @click="open[w] = true">{{ w }}</m-button></template>
              <template #title><h4 class="mb-0">{{ w }} wide</h4></template>
              <div class="p-4">Drawer body.</div>
            </m-drawer>
          </sb-cell>
        </sb-variants>
        <sb-variants title="Options" note="click to open">
          <sb-cell label=":closable=false">
            <m-drawer :open="open.plain" :closable="false" width="45%" @close="open.plain = false">
              <template #trigger><m-button variant="default" @click="open.plain = true">Not closable</m-button></template>
              <template #title><h4 class="mb-0">No close icon</h4></template>
              <div class="p-4">Click the mask to close.</div>
            </m-drawer>
          </sb-cell>
          <sb-cell label="#footer">
            <m-drawer :open="open.footer" width="45%" @close="open.footer = false">
              <template #trigger><m-button variant="default" @click="open.footer = true">With footer</m-button></template>
              <template #title><h4 class="mb-0">With footer</h4></template>
              <div class="p-4">Drawer body.</div>
              <template #footer><m-button variant="default" @click="open.footer = false">Cancel</m-button></template>
            </m-drawer>
          </sb-cell>
          <sb-cell label="#extra">
            <m-drawer :open="open.extra" width="45%" @close="open.extra = false">
              <template #trigger><m-button variant="default" @click="open.extra = true">With extra</m-button></template>
              <template #title><h4 class="mb-0">With extra</h4></template>
              <template #extra><m-button size="small">Save</m-button></template>
              <div class="p-4">Drawer body.</div>
            </m-drawer>
          </sb-cell>
          <sb-cell label=":title ×2 prop">
            <m-drawer :open="open.titled" title="Create folder" width="45%" @close="open.titled = false">
              <template #trigger><m-button variant="default" @click="open.titled = true">Title prop</m-button></template>
              <div class="p-4">Drawer body.</div>
            </m-drawer>
          </sb-cell>
        </sb-variants>
        <sb-variants title="Binding" note="ant's close emits update:open and update:visible, so these work too; both pass through to ant. Click to open">
          <sb-cell label="v-model:open">
            <m-drawer v-model:open="open.bound" width="45%">
              <template #trigger><m-button variant="default" @click="open.bound = true">v-model:open</m-button></template>
              <template #title><h4 class="mb-0">v-model:open</h4></template>
              <div class="p-4">Drawer body.</div>
            </m-drawer>
          </sb-cell>
          <sb-cell label="v-model:visible ×4">
            <m-drawer v-model:visible="open.legacy" width="45%">
              <template #trigger><m-button variant="default" @click="open.legacy = true">v-model:visible</m-button></template>
              <template #title><h4 class="mb-0">v-model:visible</h4></template>
              <div class="p-4">Drawer body.</div>
            </m-drawer>
          </sb-cell>
        </sb-variants>
      </div>\`
  })
}`,...(x=(k=s.parameters)==null?void 0:k.docs)==null?void 0:x.source}}};var D,C,S;r.parameters={...r.parameters,docs:{...(D=r.parameters)==null?void 0:D.docs,source:{originalSource:`{
  args: {
    placement: 'left'
  }
}`,...(S=(C=r.parameters)==null?void 0:C.docs)==null?void 0:S.source}}};var B,O,T;i.parameters={...i.parameters,docs:{...(B=i.parameters)==null?void 0:B.docs,source:{originalSource:`{
  args: {
    placement: 'bottom'
  }
}`,...(T=(O=i.parameters)==null?void 0:O.docs)==null?void 0:T.source}}};var E,R,A;p.parameters={...p.parameters,docs:{...(E=p.parameters)==null?void 0:E.docs,source:{originalSource:`{
  name: 'Opens when open is set',
  ...drawerStory(),
  play: async ({
    canvasElement
  }) => {
    await expect(panel()).toBeNull();
    await userEvent.click(within(canvasElement).getByRole('button', {
      name: 'Open drawer'
    }));
    await panelShown();
    await expect(within(panel()).getByText('Request details')).toBeInTheDocument();
    await expect(within(panel()).getByText('Drawer body content.')).toBeInTheDocument();
  }
}`,...(A=(R=p.parameters)==null?void 0:R.docs)==null?void 0:A.source}}};var I,q,W;c.parameters={...c.parameters,docs:{...(I=c.parameters)==null?void 0:I.docs,source:{originalSource:`{
  name: 'Close icon emits close once',
  ...drawerStory(),
  play: async ({
    canvasElement
  }) => {
    await userEvent.click(within(canvasElement).getByRole('button', {
      name: 'Open drawer'
    }));
    await panelShown();
    await userEvent.click(document.querySelector('.ant-drawer-close'));
    await panelGone();
    await expect(within(canvasElement).getByTestId('closes')).toHaveTextContent('1');
  }
}`,...(W=(q=c.parameters)==null?void 0:q.docs)==null?void 0:W.source}}};var _,F,N;d.parameters={...d.parameters,docs:{...(_=d.parameters)==null?void 0:_.docs,source:{originalSource:`{
  name: 'Footer button closes it',
  ...drawerStory(),
  play: async ({
    canvasElement
  }) => {
    await userEvent.click(within(canvasElement).getByRole('button', {
      name: 'Open drawer'
    }));
    await panelShown();
    await userEvent.click(within(panel()).getByRole('button', {
      name: 'Cancel'
    }));
    await panelGone();
  }
}`,...(N=(F=d.parameters)==null?void 0:F.docs)==null?void 0:N.source}}};var M,z,H;m.parameters={...m.parameters,docs:{...(M=m.parameters)==null?void 0:M.docs,source:{originalSource:`{
  name: 'Clicking the backdrop closes it',
  ...drawerStory(),
  play: async ({
    canvasElement
  }) => {
    await userEvent.click(within(canvasElement).getByRole('button', {
      name: 'Open drawer'
    }));
    await panelShown();
    await userEvent.click(document.querySelector('.ant-drawer-mask'));
    await panelGone();
    await expect(within(canvasElement).getByTestId('closes')).toHaveTextContent('1');
  }
}`,...(H=(z=m.parameters)==null?void 0:z.docs)==null?void 0:H.source}}};export{s as AllVariants,m as BackdropClickCloses,i as Bottom,c as CloseIconEmitsCloseOnce,d as FooterButtonCloses,r as Left,p as OpensWhenOpenIsSet,l as Right,j as __namedExportsOrder,V as default};
