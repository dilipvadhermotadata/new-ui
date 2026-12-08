import{_ as vt,r as pt}from"./iframe-B4WXaHM8.js";import"./preload-helper-C1FmrZbK.js";const{fn:ht,expect:n,userEvent:a,within:s}=__STORYBOOK_MODULE_TEST__,k=["primary","default","dashed","link","text","success","error","warning","info","neutral","neutral-light","neutral-lighter","neutral-lightest","transparent","outline","primary-alt"],yt={title:"General/Button",component:vt,tags:["autodocs"],parameters:{docs:{description:{component:'\nMButton is the clickable control that starts an action: save, cancel, create, export. The label goes in the default slot and an optional icon in the `icon` slot. It wraps Ant Design Vue\'s Button, adds the product\'s colour variants, and forwards any other attribute (`id`, `class`, `style`, `@click`) to it.\n\nIt does not navigate between pages by itself; use a router link for that. It does not toggle a setting (MSwitch) or open and close a dialog; the dialog component does that, and the button only triggers it.\n\n**Behaviour**\n\n- A click fires `click` once.\n- Enter and Space on the focused button each fire `click`.\n- A disabled button does not fire `click`.\n- A loading button shows a spinner and does not fire `click`.\n- With `type="submit"` inside a form, clicking submits the form once.\n- With `block` the button stretches to the full width of its row.\n\n**Rules**\n\n- One main action per area uses `variant="primary"` (the default). Secondary actions such as Cancel use `variant="default"`, as Cancel buttons do in the product.\n- Set `:loading` while an action runs (save, create, delete) so it cannot be fired twice.\n- Buttons that submit a form use `type="submit"`. The default type is `button`, which never submits.\n- Icon-only buttons use `shape="circle"` with an MIcon in the default slot, usually `variant="transparent"` or `neutral-lighter`.\n- Pick colour with `variant`. Names Ant knows (`primary`, `default`, `dashed`, `link`, `text`) map straight to Ant; any other name (`success`, `error`, `warning`, `info`, `neutral`, ...) renders as a primary button with the class `button-<name>`. Sizes are `small`, `default` and `large` only; other values such as `xs` have no effect.\n'}}},argTypes:{variant:{control:"select",options:k,description:"Colour and weight. `primary`, `default`, `dashed`, `link`, `text` map to Ant types; any other name renders as primary with a `button-<name>` class. Default `primary`."},type:{control:"inline-radio",options:["button","submit","reset"],description:"The HTML button type. Use `submit` to submit the form around it. Default `button`."},size:{control:"inline-radio",options:["small","default","large"],description:"Height of the button. Default `default`."},shape:{control:"select",options:[void 0,"circle","round"],description:"`circle` for icon-only buttons, `round` for pill ends. Unset gives the 4px corners."},block:{description:"Stretches the button to the full width of its container. Default off."},danger:{description:"Uses the danger (red) colour from Ant. Default off."},outline:{description:"Draws the button as an outline with a transparent fill (Ant `ghost`). Default off."},loading:{description:"Shows a spinner and blocks clicks. Accepts a boolean or Ant's `{ delay }` object. Default off."},disabled:{description:"Blocks clicks and greys the button out. Default off."},shadow:{description:"Adds the product's button shadow. Turn off for flat or icon buttons. Default on."},rounded:{description:"Gives the button the product's rounded corners. Default on."}},args:{variant:"primary",size:"default",outline:!1,loading:!1,disabled:!1,block:!1,shadow:!0,rounded:!0,onClick:ht()},render:t=>({setup:()=>({args:t}),template:'<m-button v-bind="args">Button</m-button>'})},r={},x=t=>({backgroundColor:`color-mix(in srgb, var(${t}) 20%, transparent)`,color:`var(${t})`,borderColor:"transparent"}),i={name:"All variants",parameters:{controls:{disable:!0}},render:()=>({setup:()=>({variants:k,outlineVariants:k.filter(t=>!["default","dashed"].includes(t)),main:["primary","default","neutral-lighter","transparent","error"],approve:x("--secondary-green"),decline:x("--secondary-red")}),template:`
      <div>
        <sb-variants title="variant">
          <sb-cell v-for="v in variants" :key="v" :label="v"><m-button :variant="v">Button</m-button></sb-cell>
        </sb-variants>
        <sb-variants title="variant + outline">
          <sb-cell v-for="v in outlineVariants" :key="v" :label="v"><m-button :variant="v" outline>Button</m-button></sb-cell>
        </sb-variants>
        <sb-variants title="size">
          <sb-cell v-for="s in ['small', 'default', 'large']" :key="s" :label="s"><m-button :size="s">Button</m-button></sb-cell>
        </sb-variants>
        <sb-variants title="shape">
          <sb-cell label="default (4px)"><m-button>Button</m-button></sb-cell>
          <sb-cell label="round"><m-button shape="round">Button</m-button></sb-cell>
          <sb-cell label="circle"><m-button shape="circle"><m-icon name="plus" /></m-button></sb-cell>
        </sb-variants>
        <sb-variants title="Icon-only, circle" note="the most common pattern in the product">
          <sb-cell v-for="v in main" :key="v" :label="v"><m-button :variant="v" shape="circle"><m-icon name="pencil" /></m-button></sb-cell>
          <sb-cell v-for="s in ['small', 'large']" :key="s" :label="'neutral-lighter ' + s"><m-button variant="neutral-lighter" shape="circle" :size="s"><m-icon name="pencil" /></m-button></sb-cell>
        </sb-variants>
        <sb-variants title="With icon">
          <sb-cell label="#icon slot"><m-button><template #icon><m-icon name="plus" size="sm" /></template>Create</m-button></sb-cell>
          <sb-cell label="icon in text"><m-button variant="default"><m-icon name="download" class="mr-1" />Export</m-button></sb-cell>
        </sb-variants>
        <sb-variants title="States">
          <template v-for="v in main" :key="v">
            <sb-cell :label="v + ' disabled'"><m-button :variant="v" disabled>Button</m-button></sb-cell>
            <sb-cell :label="v + ' loading'"><m-button :variant="v" loading>Button</m-button></sb-cell>
          </template>
        </sb-variants>
        <sb-variants title="Product styles" note="class on MButton, with how many templates use it">
          <sb-cell label="small-icon-button ×271"><m-button variant="transparent" class="small-icon-button"><m-icon name="pencil" /></m-button></sb-cell>
          <sb-cell label="icon-button ×12"><m-button variant="transparent" :shadow="false" class="icon-button"><m-icon name="sync" /></m-button></sb-cell>
          <sb-cell label="sidebar-v2-shell-icon-btn ×18"><m-button variant="transparent" :shadow="false" class="sidebar-v2-shell-icon-btn"><m-icon name="filter" /></m-button></sb-cell>
          <sb-cell label="lg-icon-button ×2"><m-button variant="default" class="!border-none lg-icon-button"><m-icon name="plus" /></m-button></sb-cell>
          <sb-cell label="sort-button ×3"><m-button variant="default" :shadow="false" class="sort-button !flex justify-center items-center rounded"><m-icon name="search" /></m-button></sb-cell>
          <sb-cell label="button-success + tint, circle ×3"><m-button shape="circle" variant="default" class="button-success" :style="approve"><m-icon name="check" size="sm" /></m-button></sb-cell>
          <sb-cell label="button-error + tint, circle ×5"><m-button shape="circle" variant="default" class="button-error" :style="decline"><m-icon name="times" size="sm" /></m-button></sb-cell>
          <sb-cell label="button-success + tint, with text"><m-button class="button-success" :style="approve"><m-icon name="check" /> Approve</m-button></sb-cell>
          <sb-cell label="button-error + tint, with text"><m-button class="button-error" :style="decline"><m-icon name="times" /> Reject</m-button></sb-cell>
          <sb-cell label="button-neutral-lighter ×21"><m-button variant="default" class="button-neutral-lighter rounded p-0"><m-icon name="trash-alt" /></m-button></sb-cell>
          <sb-cell label="button-primary ×8"><m-button variant="neutral" shape="circle" class="button-primary"><m-icon name="pencil" /></m-button></sb-cell>
          <sb-cell label="button-warning ×5"><m-button shape="circle" class="button-warning"><m-icon name="clock" /></m-button></sb-cell>
          <sb-cell label="delete-icon-button ×2"><m-button variant="default" class="delete-icon-button rounded"><m-icon name="trash-alt" /></m-button></sb-cell>
          <sb-cell label="admin-page-link ×7"><m-button variant="transparent" class="text-neutral-light admin-page-link"><m-icon name="cog" /></m-button></sb-cell>
          <sb-cell label="btn-unstyled ×3"><m-button variant="transparent" shape="circle" class="btn-unstyled"><m-icon name="pencil" /></m-button></sb-cell>
          <sb-cell label="md-text-base ×19"><m-button class="md-text-base">Button</m-button></sb-cell>
          <sb-cell label="variant=card-action ×4" width="220px"><m-button variant="card-action" :shadow="false"><m-icon name="history" />View history</m-button></sb-cell>
          <sb-cell label="auth-submit-btn ×14, inside .auth-card" width="220px"><div class="auth-card" style="padding: 0; box-shadow: none; background: transparent"><m-button class="rounded auth-submit-btn font-semibold md-text-base" block>Sign in</m-button></div></sb-cell>
          <sb-cell label="auth-outline-btn ×2, inside .auth-card" width="220px"><div class="auth-card" style="padding: 0; box-shadow: none; background: transparent"><m-button variant="default" class="auth-outline-btn" block>Copy</m-button></div></sb-cell>
        </sb-variants>
        <sb-variants title="No visible effect" note="used in the product, but they change nothing: no CSS exists for shape=square, and ant only knows the sizes small and large">
          <sb-cell label="shape=square ×10"><m-button variant="default" shape="square"><m-icon name="pencil" /></m-button></sb-cell>
          <sb-cell label="size=xs ×2"><m-button size="xs">Button</m-button></sb-cell>
          <sb-cell label="size=lg ×2"><m-button size="lg">Button</m-button></sb-cell>
        </sb-variants>
        <sb-variants title="Flags">
          <sb-cell label="danger"><m-button danger>Button</m-button></sb-cell>
          <sb-cell label=":rounded=false"><m-button :rounded="false">Button</m-button></sb-cell>
          <sb-cell label=":shadow=false"><m-button :shadow="false">Button</m-button></sb-cell>
        </sb-variants>
        <sb-variants title="block" column>
          <m-button block>Full width</m-button>
        </sb-variants>
      </div>`})},l={render:t=>({setup:()=>({args:t,variants:k}),template:`
      <div style="display: flex; flex-wrap: wrap; gap: 8px">
        <m-button v-for="v in variants" :key="v" v-bind="args" :variant="v">{{ v }}</m-button>
      </div>`})},c={...l,args:{outline:!0}},b={render:t=>({setup:()=>({args:t}),template:`
      <div style="display: flex; align-items: center; gap: 8px">
        <m-button v-bind="args" size="small">Small</m-button>
        <m-button v-bind="args" size="default">Default</m-button>
        <m-button v-bind="args" size="large">Large</m-button>
      </div>`})},u={render:t=>({setup:()=>({args:t}),template:`
      <m-button v-bind="args">
        <template #icon><m-icon name="plus" size="sm" /></template>
        Create
      </m-button>`})},m={args:{loading:!0}},d={args:{disabled:!0}},p={args:{block:!0}},o=(t="",e="Save")=>({parameters:{controls:{disable:!0}},render:()=>({setup:()=>({clicks:pt(0)}),template:`<div><m-button ${t} @click="clicks++">${e}</m-button><p><small>clicks: <b data-testid="clicks">{{ clicks }}</b></small></p></div>`})}),v={name:"Click fires once",...o(),play:async({canvasElement:t})=>{const e=s(t);await a.click(e.getByRole("button",{name:"Save"})),await n(e.getByTestId("clicks")).toHaveTextContent("1")}},h={name:"Disabled does not fire",...o("disabled"),play:async({canvasElement:t})=>{const e=s(t);await n(e.getByRole("button",{name:"Save"})).toBeDisabled(),await a.click(e.getByRole("button",{name:"Save"})),await n(e.getByTestId("clicks")).toHaveTextContent("0")}},g={name:"Loading does not fire",...o("loading"),play:async({canvasElement:t})=>{const e=s(t);await n(t.querySelector(".ant-btn-loading-icon")).not.toBeNull(),await a.click(e.getByRole("button",{name:/Save/})),await n(e.getByTestId("clicks")).toHaveTextContent("0")}},f={name:"Keyboard: Enter and Space fire it",...o(),play:async({canvasElement:t})=>{const e=s(t);e.getByRole("button",{name:"Save"}).focus(),await a.keyboard("{Enter}"),await a.keyboard(" "),await n(e.getByTestId("clicks")).toHaveTextContent("2")}},y={name:"Submit type submits the form",parameters:{controls:{disable:!0}},render:()=>({setup:()=>({sent:pt(0)}),template:'<form @submit.prevent="sent++"><m-button type="submit">Send</m-button><p><small>submitted: <b data-testid="sent">{{ sent }}</b></small></p></form>'}),play:async({canvasElement:t})=>{const e=s(t);await a.click(e.getByRole("button",{name:"Send"})),await n(e.getByTestId("sent")).toHaveTextContent("1")}},w={name:"Block fills its row",...o("block"),play:async({canvasElement:t})=>{const e=s(t).getByRole("button",{name:"Save"});await n(e.getBoundingClientRect().width).toBeGreaterThan(e.parentElement.getBoundingClientRect().width-2)}},wt=["Playground","AllVariants","Variants","Outline","Sizes","WithIcon","Loading","Disabled","Block","ClickFiresOnce","DisabledDoesNotFire","LoadingDoesNotFire","KeyboardEnterAndSpaceFire","SubmitsItsForm","BlockFillsItsRow"];var B,S,D;r.parameters={...r.parameters,docs:{...(B=r.parameters)==null?void 0:B.docs,source:{originalSource:"{}",...(D=(S=r.parameters)==null?void 0:S.docs)==null?void 0:D.source}}};var T,z,C;i.parameters={...i.parameters,docs:{...(T=i.parameters)==null?void 0:T.docs,source:{originalSource:`{
  name: 'All variants',
  parameters: {
    controls: {
      disable: true
    }
  },
  render: () => ({
    setup: () => ({
      variants: VARIANTS,
      // default and dashed are left out: with outline their text is invisible on a light page
      outlineVariants: VARIANTS.filter(v => !['default', 'dashed'].includes(v)),
      main: ['primary', 'default', 'neutral-lighter', 'transparent', 'error'],
      // The app puts this inline style on every approve / decline button (getTagStyleFromColor in
      // its utils/color.js): a 20% tint of the colour behind text in the colour itself. The classes
      // alone give a solid fill with same-coloured text, which is unreadable.
      approve: tint('--secondary-green'),
      decline: tint('--secondary-red')
    }),
    template: \`
      <div>
        <sb-variants title="variant">
          <sb-cell v-for="v in variants" :key="v" :label="v"><m-button :variant="v">Button</m-button></sb-cell>
        </sb-variants>
        <sb-variants title="variant + outline">
          <sb-cell v-for="v in outlineVariants" :key="v" :label="v"><m-button :variant="v" outline>Button</m-button></sb-cell>
        </sb-variants>
        <sb-variants title="size">
          <sb-cell v-for="s in ['small', 'default', 'large']" :key="s" :label="s"><m-button :size="s">Button</m-button></sb-cell>
        </sb-variants>
        <sb-variants title="shape">
          <sb-cell label="default (4px)"><m-button>Button</m-button></sb-cell>
          <sb-cell label="round"><m-button shape="round">Button</m-button></sb-cell>
          <sb-cell label="circle"><m-button shape="circle"><m-icon name="plus" /></m-button></sb-cell>
        </sb-variants>
        <sb-variants title="Icon-only, circle" note="the most common pattern in the product">
          <sb-cell v-for="v in main" :key="v" :label="v"><m-button :variant="v" shape="circle"><m-icon name="pencil" /></m-button></sb-cell>
          <sb-cell v-for="s in ['small', 'large']" :key="s" :label="'neutral-lighter ' + s"><m-button variant="neutral-lighter" shape="circle" :size="s"><m-icon name="pencil" /></m-button></sb-cell>
        </sb-variants>
        <sb-variants title="With icon">
          <sb-cell label="#icon slot"><m-button><template #icon><m-icon name="plus" size="sm" /></template>Create</m-button></sb-cell>
          <sb-cell label="icon in text"><m-button variant="default"><m-icon name="download" class="mr-1" />Export</m-button></sb-cell>
        </sb-variants>
        <sb-variants title="States">
          <template v-for="v in main" :key="v">
            <sb-cell :label="v + ' disabled'"><m-button :variant="v" disabled>Button</m-button></sb-cell>
            <sb-cell :label="v + ' loading'"><m-button :variant="v" loading>Button</m-button></sb-cell>
          </template>
        </sb-variants>
        <sb-variants title="Product styles" note="class on MButton, with how many templates use it">
          <sb-cell label="small-icon-button ×271"><m-button variant="transparent" class="small-icon-button"><m-icon name="pencil" /></m-button></sb-cell>
          <sb-cell label="icon-button ×12"><m-button variant="transparent" :shadow="false" class="icon-button"><m-icon name="sync" /></m-button></sb-cell>
          <sb-cell label="sidebar-v2-shell-icon-btn ×18"><m-button variant="transparent" :shadow="false" class="sidebar-v2-shell-icon-btn"><m-icon name="filter" /></m-button></sb-cell>
          <sb-cell label="lg-icon-button ×2"><m-button variant="default" class="!border-none lg-icon-button"><m-icon name="plus" /></m-button></sb-cell>
          <sb-cell label="sort-button ×3"><m-button variant="default" :shadow="false" class="sort-button !flex justify-center items-center rounded"><m-icon name="search" /></m-button></sb-cell>
          <sb-cell label="button-success + tint, circle ×3"><m-button shape="circle" variant="default" class="button-success" :style="approve"><m-icon name="check" size="sm" /></m-button></sb-cell>
          <sb-cell label="button-error + tint, circle ×5"><m-button shape="circle" variant="default" class="button-error" :style="decline"><m-icon name="times" size="sm" /></m-button></sb-cell>
          <sb-cell label="button-success + tint, with text"><m-button class="button-success" :style="approve"><m-icon name="check" /> Approve</m-button></sb-cell>
          <sb-cell label="button-error + tint, with text"><m-button class="button-error" :style="decline"><m-icon name="times" /> Reject</m-button></sb-cell>
          <sb-cell label="button-neutral-lighter ×21"><m-button variant="default" class="button-neutral-lighter rounded p-0"><m-icon name="trash-alt" /></m-button></sb-cell>
          <sb-cell label="button-primary ×8"><m-button variant="neutral" shape="circle" class="button-primary"><m-icon name="pencil" /></m-button></sb-cell>
          <sb-cell label="button-warning ×5"><m-button shape="circle" class="button-warning"><m-icon name="clock" /></m-button></sb-cell>
          <sb-cell label="delete-icon-button ×2"><m-button variant="default" class="delete-icon-button rounded"><m-icon name="trash-alt" /></m-button></sb-cell>
          <sb-cell label="admin-page-link ×7"><m-button variant="transparent" class="text-neutral-light admin-page-link"><m-icon name="cog" /></m-button></sb-cell>
          <sb-cell label="btn-unstyled ×3"><m-button variant="transparent" shape="circle" class="btn-unstyled"><m-icon name="pencil" /></m-button></sb-cell>
          <sb-cell label="md-text-base ×19"><m-button class="md-text-base">Button</m-button></sb-cell>
          <sb-cell label="variant=card-action ×4" width="220px"><m-button variant="card-action" :shadow="false"><m-icon name="history" />View history</m-button></sb-cell>
          <sb-cell label="auth-submit-btn ×14, inside .auth-card" width="220px"><div class="auth-card" style="padding: 0; box-shadow: none; background: transparent"><m-button class="rounded auth-submit-btn font-semibold md-text-base" block>Sign in</m-button></div></sb-cell>
          <sb-cell label="auth-outline-btn ×2, inside .auth-card" width="220px"><div class="auth-card" style="padding: 0; box-shadow: none; background: transparent"><m-button variant="default" class="auth-outline-btn" block>Copy</m-button></div></sb-cell>
        </sb-variants>
        <sb-variants title="No visible effect" note="used in the product, but they change nothing: no CSS exists for shape=square, and ant only knows the sizes small and large">
          <sb-cell label="shape=square ×10"><m-button variant="default" shape="square"><m-icon name="pencil" /></m-button></sb-cell>
          <sb-cell label="size=xs ×2"><m-button size="xs">Button</m-button></sb-cell>
          <sb-cell label="size=lg ×2"><m-button size="lg">Button</m-button></sb-cell>
        </sb-variants>
        <sb-variants title="Flags">
          <sb-cell label="danger"><m-button danger>Button</m-button></sb-cell>
          <sb-cell label=":rounded=false"><m-button :rounded="false">Button</m-button></sb-cell>
          <sb-cell label=":shadow=false"><m-button :shadow="false">Button</m-button></sb-cell>
        </sb-variants>
        <sb-variants title="block" column>
          <m-button block>Full width</m-button>
        </sb-variants>
      </div>\`
  })
}`,...(C=(z=i.parameters)==null?void 0:z.docs)==null?void 0:C.source}}};var E,A,R;l.parameters={...l.parameters,docs:{...(E=l.parameters)==null?void 0:E.docs,source:{originalSource:`{
  render: args => ({
    setup: () => ({
      args,
      variants: VARIANTS
    }),
    template: \`
      <div style="display: flex; flex-wrap: wrap; gap: 8px">
        <m-button v-for="v in variants" :key="v" v-bind="args" :variant="v">{{ v }}</m-button>
      </div>\`
  })
}`,...(R=(A=l.parameters)==null?void 0:A.docs)==null?void 0:R.source}}};var I,F,V;c.parameters={...c.parameters,docs:{...(I=c.parameters)==null?void 0:I.docs,source:{originalSource:`{
  ...Variants,
  args: {
    outline: true
  }
}`,...(V=(F=c.parameters)==null?void 0:F.docs)==null?void 0:V.source}}};var N,H,_;b.parameters={...b.parameters,docs:{...(N=b.parameters)==null?void 0:N.docs,source:{originalSource:`{
  render: args => ({
    setup: () => ({
      args
    }),
    template: \`
      <div style="display: flex; align-items: center; gap: 8px">
        <m-button v-bind="args" size="small">Small</m-button>
        <m-button v-bind="args" size="default">Default</m-button>
        <m-button v-bind="args" size="large">Large</m-button>
      </div>\`
  })
}`,...(_=(H=b.parameters)==null?void 0:H.docs)==null?void 0:_.source}}};var L,O,q;u.parameters={...u.parameters,docs:{...(L=u.parameters)==null?void 0:L.docs,source:{originalSource:`{
  render: args => ({
    setup: () => ({
      args
    }),
    template: \`
      <m-button v-bind="args">
        <template #icon><m-icon name="plus" size="sm" /></template>
        Create
      </m-button>\`
  })
}`,...(q=(O=u.parameters)==null?void 0:O.docs)==null?void 0:q.source}}};var M,j,W;m.parameters={...m.parameters,docs:{...(M=m.parameters)==null?void 0:M.docs,source:{originalSource:`{
  args: {
    loading: true
  }
}`,...(W=(j=m.parameters)==null?void 0:j.docs)==null?void 0:W.source}}};var K,P,G;d.parameters={...d.parameters,docs:{...(K=d.parameters)==null?void 0:K.docs,source:{originalSource:`{
  args: {
    disabled: true
  }
}`,...(G=(P=d.parameters)==null?void 0:P.docs)==null?void 0:G.source}}};var U,$,Y;p.parameters={...p.parameters,docs:{...(U=p.parameters)==null?void 0:U.docs,source:{originalSource:`{
  args: {
    block: true
  }
}`,...(Y=($=p.parameters)==null?void 0:$.docs)==null?void 0:Y.source}}};var J,Q,X;v.parameters={...v.parameters,docs:{...(J=v.parameters)==null?void 0:J.docs,source:{originalSource:`{
  name: 'Click fires once',
  ...pressed(),
  play: async ({
    canvasElement
  }) => {
    const canvas = within(canvasElement);
    await userEvent.click(canvas.getByRole('button', {
      name: 'Save'
    }));
    await expect(canvas.getByTestId('clicks')).toHaveTextContent('1');
  }
}`,...(X=(Q=v.parameters)==null?void 0:Q.docs)==null?void 0:X.source}}};var Z,tt,et;h.parameters={...h.parameters,docs:{...(Z=h.parameters)==null?void 0:Z.docs,source:{originalSource:`{
  name: 'Disabled does not fire',
  ...pressed('disabled'),
  play: async ({
    canvasElement
  }) => {
    const canvas = within(canvasElement);
    await expect(canvas.getByRole('button', {
      name: 'Save'
    })).toBeDisabled();
    await userEvent.click(canvas.getByRole('button', {
      name: 'Save'
    }));
    await expect(canvas.getByTestId('clicks')).toHaveTextContent('0');
  }
}`,...(et=(tt=h.parameters)==null?void 0:tt.docs)==null?void 0:et.source}}};var nt,at,st;g.parameters={...g.parameters,docs:{...(nt=g.parameters)==null?void 0:nt.docs,source:{originalSource:`{
  name: 'Loading does not fire',
  ...pressed('loading'),
  play: async ({
    canvasElement
  }) => {
    const canvas = within(canvasElement);
    await expect(canvasElement.querySelector('.ant-btn-loading-icon')).not.toBeNull();
    await userEvent.click(canvas.getByRole('button', {
      name: /Save/
    }));
    await expect(canvas.getByTestId('clicks')).toHaveTextContent('0');
  }
}`,...(st=(at=g.parameters)==null?void 0:at.docs)==null?void 0:st.source}}};var lt,ot,rt;f.parameters={...f.parameters,docs:{...(lt=f.parameters)==null?void 0:lt.docs,source:{originalSource:`{
  name: 'Keyboard: Enter and Space fire it',
  ...pressed(),
  play: async ({
    canvasElement
  }) => {
    const canvas = within(canvasElement);
    canvas.getByRole('button', {
      name: 'Save'
    }).focus();
    await userEvent.keyboard('{Enter}');
    await userEvent.keyboard(' ');
    await expect(canvas.getByTestId('clicks')).toHaveTextContent('2');
  }
}`,...(rt=(ot=f.parameters)==null?void 0:ot.docs)==null?void 0:rt.source}}};var it,ct,bt;y.parameters={...y.parameters,docs:{...(it=y.parameters)==null?void 0:it.docs,source:{originalSource:`{
  name: 'Submit type submits the form',
  parameters: {
    controls: {
      disable: true
    }
  },
  render: () => ({
    setup: () => ({
      sent: ref(0)
    }),
    template: '<form @submit.prevent="sent++"><m-button type="submit">Send</m-button><p><small>submitted: <b data-testid="sent">{{ sent }}</b></small></p></form>'
  }),
  play: async ({
    canvasElement
  }) => {
    const canvas = within(canvasElement);
    await userEvent.click(canvas.getByRole('button', {
      name: 'Send'
    }));
    await expect(canvas.getByTestId('sent')).toHaveTextContent('1');
  }
}`,...(bt=(ct=y.parameters)==null?void 0:ct.docs)==null?void 0:bt.source}}};var ut,mt,dt;w.parameters={...w.parameters,docs:{...(ut=w.parameters)==null?void 0:ut.docs,source:{originalSource:`{
  name: 'Block fills its row',
  ...pressed('block'),
  play: async ({
    canvasElement
  }) => {
    const button = within(canvasElement).getByRole('button', {
      name: 'Save'
    });
    await expect(button.getBoundingClientRect().width).toBeGreaterThan(button.parentElement.getBoundingClientRect().width - 2);
  }
}`,...(dt=(mt=w.parameters)==null?void 0:mt.docs)==null?void 0:dt.source}}};export{i as AllVariants,p as Block,w as BlockFillsItsRow,v as ClickFiresOnce,d as Disabled,h as DisabledDoesNotFire,f as KeyboardEnterAndSpaceFire,m as Loading,g as LoadingDoesNotFire,c as Outline,r as Playground,b as Sizes,y as SubmitsItsForm,l as Variants,u as WithIcon,wt as __namedExportsOrder,yt as default};
