import{E as z,r as u}from"./iframe-B4WXaHM8.js";import"./preload-helper-C1FmrZbK.js";const{fn:H,expect:n,userEvent:o,waitFor:N,within:t}=__STORYBOOK_MODULE_TEST__,F={title:"Navigation/Dropdown",component:z,tags:["autodocs"],parameters:{docs:{description:{component:"A button that opens a menu of choices, so the user can pick one action or value. Give it `options` for a plain list, or fill the `#menu-content` or `#menu` slot for your own items.\n\nIt does not hold free-form content such as text or forms (that is MPopover), does not explain an element (that is MTooltip), and does not ask to confirm an action (that is MConfirmBtn).\n\n**Behaviour**\n- Clicking the trigger opens the menu; clicking the trigger again closes it. Click is the default trigger.\n- The menu is rendered into the page body, not next to the trigger.\n- Picking an item emits `change` with the chosen option and closes the menu.\n- `show` and `hide` are emitted when the menu opens and closes.\n\n**Rules**\n- Use it for a short list of related actions or values. Use a select input for choosing the value of a form field.\n- Each option is a string or an object `{ key, text }`. Give object options a unique `key`.\n- Do the work in `@change`; the dropdown keeps no selection of its own. Pass `value` (a key or an array of keys) to highlight the current choice.\n- Replace the trigger with the `#trigger` slot when it must look like a link, an icon or a table cell instead of a button."}}},argTypes:{variant:{description:"Button variant of the default trigger. Default: primary."},triggerText:{description:"Label of the default trigger button. Default: Dropdown Menu."},placement:{control:"select",options:["bottomLeft","bottom","bottomRight","topLeft","top","topRight"],description:"Where the menu opens relative to the trigger. Default: bottomLeft."},trigger:{control:"check",options:["click","hover","contextmenu"],description:"Array of actions that open the menu. Default: [click]."},options:{description:"Items of the menu: strings, or objects with key and text. A picked item is sent in the change event. Default: empty."},getPopupContainer:{description:"Function that returns the element the menu is rendered into. Default: document.body."}},args:{triggerText:"Actions",variant:"primary",trigger:["click"],placement:"bottomLeft",options:[{key:"edit",text:"Edit"},{key:"duplicate",text:"Duplicate"},{key:"archive",text:"Archive"}],onChange:H()},render:e=>({setup:()=>({args:e}),template:'<m-dropdown v-bind="args" />'})},a={},r={name:"All variants",parameters:{controls:{disable:!0}},render:()=>({setup:()=>({placements:["bottomLeft","bottom","bottomRight","topLeft","top","topRight"],triggers:["click","hover","contextmenu"],options:[{key:"edit",text:"Edit"},{key:"duplicate",text:"Duplicate"},{key:"archive",text:"Archive"}],isOpen:u(!1),picked:u("none")}),template:`
      <div style="padding: 120px 0">
        <sb-variants title="placement" note="click to open">
          <sb-cell v-for="p in placements" :key="p" :label="p">
            <m-dropdown :placement="p" :options="options" :trigger="['click']" :trigger-text="p" />
          </sb-cell>
        </sb-variants>
        <sb-variants title="trigger">
          <sb-cell v-for="t in triggers" :key="t" :label="t">
            <m-dropdown :options="options" :trigger="[t]" :trigger-text="t" />
          </sb-cell>
        </sb-variants>
        <sb-variants title="Custom trigger" note="the overflow menu pattern used in the product">
          <sb-cell label="icon button, bottomRight">
            <m-dropdown placement="bottomRight" :options="options">
              <template #trigger><m-button shape="circle" variant="neutral-lighter"><m-icon name="ellipsis-v" /></m-button></template>
            </m-dropdown>
          </sb-cell>
          <sb-cell label="disabled">
            <m-dropdown disabled :options="options" trigger-text="Disabled" />
          </sb-cell>
          <sb-cell :label="'v-model:open ×8: ' + isOpen">
            <m-dropdown v-model:open="isOpen" :options="options" trigger-text="Controlled" />
          </sb-cell>
          <sb-cell :label="'#menu-item ×2 + @change: ' + picked">
            <m-dropdown :options="options" trigger-text="Custom rows" @change="picked = $event.key">
              <template #menu-item="{ item, selectItem }"><a href="javascript:;" @click="selectItem(item)"><m-icon name="check" size="sm" class="mr-1" />{{ item.text }}</a></template>
            </m-dropdown>
          </sb-cell>
        </sb-variants>
        <sb-variants title="No visible effect" note="used in the product, but not MDropdown props, and nothing reads them">
          <sb-cell label="model-value ×4"><m-dropdown :options="options" model-value="edit" trigger-text="model-value" /></sb-cell>
          <sb-cell label="is-action-menu ×4"><m-dropdown :options="options" is-action-menu trigger-text="is-action-menu" /></sb-cell>
        </sb-variants>
      </div>`})},l={args:{trigger:["hover"]}},c={render:e=>({setup:()=>({args:e}),template:`
      <m-dropdown v-bind="args">
        <template #trigger>
          <m-button variant="default"><m-icon name="cog" size="sm" /> Settings</m-button>
        </template>
        <template #menu>
          <m-menu>
            <m-menu-item key="profile">Profile</m-menu-item>
            <m-menu-item key="prefs">Preferences</m-menu-item>
            <m-menu-divider />
            <m-menu-item key="logout">Log out</m-menu-item>
          </m-menu>
        </template>
      </m-dropdown>`})},j=[{key:"assign",text:"Assign to me"},{key:"close",text:"Close"},{key:"delete",text:"Delete"}],i=()=>[...document.querySelectorAll(".ant-dropdown:not(.ant-dropdown-hidden)")].find(e=>e.style.display!=="none")||null,g=()=>N(()=>n(i()).not.toBeNull()),G=()=>N(()=>n(i()).toBeNull(),{timeout:3e3}),h=()=>({parameters:{controls:{disable:!0}},render:()=>({setup:()=>({items:j,chosen:u("nothing")}),template:'<div><m-dropdown trigger-text="Actions" :options="items" @change="(o) => (chosen = o.key)" /><p><small>chosen: <b data-testid="chosen">{{ chosen }}</b></small></p></div>'})}),m={name:"Click opens the menu",...h(),play:async({canvasElement:e})=>{await n(i()).toBeNull(),await o.click(t(e).getByRole("button",{name:/Actions/})),await g();for(const s of j)await n(t(i()).getByText(s.text)).toBeInTheDocument()}},p={name:"Picking an item emits change and closes",...h(),play:async({canvasElement:e})=>{await o.click(t(e).getByRole("button",{name:/Actions/})),await g(),await o.click(t(i()).getByText("Close")),await n(t(e).getByTestId("chosen")).toHaveTextContent("close"),await G()}},d={name:"Clicking the trigger again closes the menu",...h(),play:async({canvasElement:e})=>{const s=t(e).getByRole("button",{name:/Actions/});await o.click(s),await g(),await o.click(s),await G()}},V=["Options","AllVariants","Hover","CustomMenu","ClickOpensTheMenu","PickingAnItemEmitsChangeAndCloses","ClickingAgainClosesTheMenu"];var b,v,w;a.parameters={...a.parameters,docs:{...(b=a.parameters)==null?void 0:b.docs,source:{originalSource:"{}",...(w=(v=a.parameters)==null?void 0:v.docs)==null?void 0:w.source}}};var k,f,y;r.parameters={...r.parameters,docs:{...(k=r.parameters)==null?void 0:k.docs,source:{originalSource:`{
  name: 'All variants',
  parameters: {
    controls: {
      disable: true
    }
  },
  render: () => ({
    setup: () => ({
      placements: ['bottomLeft', 'bottom', 'bottomRight', 'topLeft', 'top', 'topRight'],
      triggers: ['click', 'hover', 'contextmenu'],
      options: [{
        key: 'edit',
        text: 'Edit'
      }, {
        key: 'duplicate',
        text: 'Duplicate'
      }, {
        key: 'archive',
        text: 'Archive'
      }],
      isOpen: ref(false),
      picked: ref('none')
    }),
    template: \`
      <div style="padding: 120px 0">
        <sb-variants title="placement" note="click to open">
          <sb-cell v-for="p in placements" :key="p" :label="p">
            <m-dropdown :placement="p" :options="options" :trigger="['click']" :trigger-text="p" />
          </sb-cell>
        </sb-variants>
        <sb-variants title="trigger">
          <sb-cell v-for="t in triggers" :key="t" :label="t">
            <m-dropdown :options="options" :trigger="[t]" :trigger-text="t" />
          </sb-cell>
        </sb-variants>
        <sb-variants title="Custom trigger" note="the overflow menu pattern used in the product">
          <sb-cell label="icon button, bottomRight">
            <m-dropdown placement="bottomRight" :options="options">
              <template #trigger><m-button shape="circle" variant="neutral-lighter"><m-icon name="ellipsis-v" /></m-button></template>
            </m-dropdown>
          </sb-cell>
          <sb-cell label="disabled">
            <m-dropdown disabled :options="options" trigger-text="Disabled" />
          </sb-cell>
          <sb-cell :label="'v-model:open ×8: ' + isOpen">
            <m-dropdown v-model:open="isOpen" :options="options" trigger-text="Controlled" />
          </sb-cell>
          <sb-cell :label="'#menu-item ×2 + @change: ' + picked">
            <m-dropdown :options="options" trigger-text="Custom rows" @change="picked = $event.key">
              <template #menu-item="{ item, selectItem }"><a href="javascript:;" @click="selectItem(item)"><m-icon name="check" size="sm" class="mr-1" />{{ item.text }}</a></template>
            </m-dropdown>
          </sb-cell>
        </sb-variants>
        <sb-variants title="No visible effect" note="used in the product, but not MDropdown props, and nothing reads them">
          <sb-cell label="model-value ×4"><m-dropdown :options="options" model-value="edit" trigger-text="model-value" /></sb-cell>
          <sb-cell label="is-action-menu ×4"><m-dropdown :options="options" is-action-menu trigger-text="is-action-menu" /></sb-cell>
        </sb-variants>
      </div>\`
  })
}`,...(y=(f=r.parameters)==null?void 0:f.docs)==null?void 0:y.source}}};var x,C,A;l.parameters={...l.parameters,docs:{...(x=l.parameters)==null?void 0:x.docs,source:{originalSource:`{
  args: {
    trigger: ['hover']
  }
}`,...(A=(C=l.parameters)==null?void 0:C.docs)==null?void 0:A.source}}};var D,B,E;c.parameters={...c.parameters,docs:{...(D=c.parameters)==null?void 0:D.docs,source:{originalSource:`{
  render: args => ({
    setup: () => ({
      args
    }),
    template: \`
      <m-dropdown v-bind="args">
        <template #trigger>
          <m-button variant="default"><m-icon name="cog" size="sm" /> Settings</m-button>
        </template>
        <template #menu>
          <m-menu>
            <m-menu-item key="profile">Profile</m-menu-item>
            <m-menu-item key="prefs">Preferences</m-menu-item>
            <m-menu-divider />
            <m-menu-item key="logout">Log out</m-menu-item>
          </m-menu>
        </template>
      </m-dropdown>\`
  })
}`,...(E=(B=c.parameters)==null?void 0:B.docs)==null?void 0:E.source}}};var T,R,S;m.parameters={...m.parameters,docs:{...(T=m.parameters)==null?void 0:T.docs,source:{originalSource:`{
  name: 'Click opens the menu',
  ...actions(),
  play: async ({
    canvasElement
  }) => {
    await expect(menu()).toBeNull();
    await userEvent.click(within(canvasElement).getByRole('button', {
      name: /Actions/
    }));
    await menuShown();
    for (const item of items) await expect(within(menu()).getByText(item.text)).toBeInTheDocument();
  }
}`,...(S=(R=m.parameters)==null?void 0:R.docs)==null?void 0:S.source}}};var O,M,I;p.parameters={...p.parameters,docs:{...(O=p.parameters)==null?void 0:O.docs,source:{originalSource:`{
  name: 'Picking an item emits change and closes',
  ...actions(),
  play: async ({
    canvasElement
  }) => {
    await userEvent.click(within(canvasElement).getByRole('button', {
      name: /Actions/
    }));
    await menuShown();
    await userEvent.click(within(menu()).getByText('Close'));
    await expect(within(canvasElement).getByTestId('chosen')).toHaveTextContent('close');
    await menuGone();
  }
}`,...(I=(M=p.parameters)==null?void 0:M.docs)==null?void 0:I.source}}};var L,P,_;d.parameters={...d.parameters,docs:{...(L=d.parameters)==null?void 0:L.docs,source:{originalSource:`{
  name: 'Clicking the trigger again closes the menu',
  ...actions(),
  play: async ({
    canvasElement
  }) => {
    const trigger = within(canvasElement).getByRole('button', {
      name: /Actions/
    });
    await userEvent.click(trigger);
    await menuShown();
    await userEvent.click(trigger);
    await menuGone();
  }
}`,...(_=(P=d.parameters)==null?void 0:P.docs)==null?void 0:_.source}}};export{r as AllVariants,m as ClickOpensTheMenu,d as ClickingAgainClosesTheMenu,c as CustomMenu,l as Hover,a as Options,p as PickingAnItemEmitsChangeAndCloses,V as __namedExportsOrder,F as default};
