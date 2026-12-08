import{ax as W,r as F}from"./iframe-B4WXaHM8.js";import"./preload-helper-C1FmrZbK.js";const{expect:t,userEvent:H,waitFor:R,within:O}=__STORYBOOK_MODULE_TEST__,p=["success","info","warning","error"],L={title:"Feedback/Alert",component:W,tags:["autodocs"],parameters:{docs:{description:{component:'A message that sits inside the page to tell the user about a result or a condition: saved, failed, a warning, a notice. It stays where you put it until the user closes it or your code removes it.\n\nIt does not appear on top of the page and does not ask for an answer. A message that must be answered is MModal; a question about one action is MConfirmBtn; a short hint on hover is MTooltip.\n\n**Behaviour**\n- Shows an icon for its type, the message and the description. In banner mode it shows the message only.\n- An alert is closable by default: clicking the close control removes it and emits `close`.\n- With `:closable="false"` there is no close control.\n\n**Rules**\n- Pick the type by meaning: `success` for a finished action, `info` for a notice, `warning` for something to check, `error` for a failure.\n- For a one-line notice use `banner` and put the text in the default slot. Otherwise use the `#message` and `#description` slots. If you leave a slot out, placeholder text is shown ("Sample Message" or "Some description about the message").\n- Turn closing off with `:closable="false"` when the message must stay while the condition is true.\n- The alert does not remove itself from your data: listen to `@close` if the page keeps state about it.'}}},argTypes:{type:{control:"inline-radio",options:p,description:"Meaning of the alert: success, info, warning or error. Sets the colour and the icon. Default: success."},banner:{description:"Compact one-line style. The text comes from the default slot and the description is not shown. Default: false."},showIcon:{description:"Shows the icon that matches the type. Replace it with the #icon slot. Default: true."},closable:{description:"Shows a close control; clicking it removes the alert and emits close. Default: true."}},args:{type:"success",banner:!1,showIcon:!0,closable:!0},render:e=>({setup:()=>({args:e}),template:`
      <m-alert v-bind="args">
        <template #message><h4>Changes saved</h4></template>
        <template #description><p>Your request has been updated successfully.</p></template>
      </m-alert>`})},a={},s={name:"All variants",parameters:{controls:{disable:!0}},render:()=>({setup:()=>({types:p}),template:`
      <div>
        <sb-variants title="banner" note="how the product uses alerts almost everywhere" column>
          <m-alert v-for="t in types" :key="t" :type="t" banner :closable="false">{{ t }}: scheduled maintenance tonight at 22:00.</m-alert>
        </sb-variants>
        <sb-variants title="banner + closable" column>
          <m-alert v-for="t in types" :key="t" :type="t" banner closable>{{ t }}: scheduled maintenance tonight at 22:00.</m-alert>
        </sb-variants>
        <sb-variants title="With description" column>
          <m-alert v-for="t in types" :key="t" :type="t" :closable="false">
            <template #message>{{ t }}</template>
            <template #description>Your request has been updated.</template>
          </m-alert>
        </sb-variants>
        <sb-variants title="Product styles" note="class on MAlert, with how many templates use it" column>
          <sb-cell label="bulk-update-alert ×25"><m-alert type="error" banner :show-icon="false" class="bulk-update-alert">3 of the selected requests cannot be updated.</m-alert></sb-cell>
          <sb-cell label="light-warning-alert ×1"><m-alert type="warning" banner :closable="false" class="light-warning-alert">Scheduled maintenance tonight at 22:00.</m-alert></sb-cell>
        </sb-variants>
        <sb-variants title="Slots" column>
          <sb-cell label="#close-btn ×31"><m-alert type="error" banner>3 of the selected requests cannot be updated.<template #close-btn><m-icon name="times" /></template></m-alert></sb-cell>
          <sb-cell label="#icon ×3"><m-alert type="error" banner :closable="false"><template #icon><m-icon name="times-circle" /></template>The file could not be imported.</m-alert></sb-cell>
        </sb-variants>
        <sb-variants title="Without icon" column>
          <m-alert v-for="t in types" :key="t" :type="t" :show-icon="false" :closable="false">
            <template #message>{{ t }}</template>
            <template #description>Your request has been updated.</template>
          </m-alert>
        </sb-variants>
      </div>`})},n={render:e=>({setup:()=>({args:e,types:p}),template:`
      <div style="display: flex; flex-direction: column; gap: 12px">
        <m-alert v-for="t in types" :key="t" v-bind="args" :type="t">
          <template #message><h4>{{ t }}</h4></template>
          <template #description><p>This is a {{ t }} alert.</p></template>
        </m-alert>
      </div>`})},l={args:{banner:!0,type:"warning"},render:e=>({setup:()=>({args:e}),template:'<m-alert v-bind="args">Scheduled maintenance tonight at 22:00.</m-alert>'})},o={args:{closable:!1,type:"info"}},m=(e="")=>({parameters:{controls:{disable:!0}},render:()=>({setup:()=>({closed:F(0)}),template:`<div><m-alert ${e} @close="closed++"><template #message><h4>Changes saved</h4></template><template #description><p>Your request has been updated.</p></template></m-alert><p><small>closed: <b data-testid="closed">{{ closed }}</b></small></p></div>`})}),r={name:"Shows its message and description",...m('type="success" show-icon'),play:async({canvasElement:e})=>{const u=O(e);await t(u.getByText("Changes saved")).toBeInTheDocument(),await t(u.getByText("Your request has been updated.")).toBeInTheDocument(),await t(e.querySelector(".ant-alert-success")).not.toBeNull(),await t(e.querySelector(".ant-alert-icon")).not.toBeNull()}},c={name:"An alert is closable by default: it closes and emits close",...m('type="info"'),play:async({canvasElement:e})=>{await H.click(e.querySelector(".ant-alert-close-icon")),await R(()=>t(e.querySelector(".ant-alert")).toBeNull(),{timeout:3e3}),await t(O(e).getByTestId("closed")).toHaveTextContent("1")}},i={name:"closable=false has no close control",...m('type="warning" :closable="false"'),play:async({canvasElement:e})=>{await t(e.querySelector(".ant-alert-close-icon")).toBeNull()}},U=["Playground","AllVariants","Types","Banner","NotClosable","ShowsMessageAndDescription","ClosableAlertCloses","NotClosableHasNoCloseControl"];var d,b,h;a.parameters={...a.parameters,docs:{...(d=a.parameters)==null?void 0:d.docs,source:{originalSource:"{}",...(h=(b=a.parameters)==null?void 0:b.docs)==null?void 0:h.source}}};var y,g,f;s.parameters={...s.parameters,docs:{...(y=s.parameters)==null?void 0:y.docs,source:{originalSource:`{
  name: 'All variants',
  parameters: {
    controls: {
      disable: true
    }
  },
  render: () => ({
    setup: () => ({
      types: TYPES
    }),
    template: \`
      <div>
        <sb-variants title="banner" note="how the product uses alerts almost everywhere" column>
          <m-alert v-for="t in types" :key="t" :type="t" banner :closable="false">{{ t }}: scheduled maintenance tonight at 22:00.</m-alert>
        </sb-variants>
        <sb-variants title="banner + closable" column>
          <m-alert v-for="t in types" :key="t" :type="t" banner closable>{{ t }}: scheduled maintenance tonight at 22:00.</m-alert>
        </sb-variants>
        <sb-variants title="With description" column>
          <m-alert v-for="t in types" :key="t" :type="t" :closable="false">
            <template #message>{{ t }}</template>
            <template #description>Your request has been updated.</template>
          </m-alert>
        </sb-variants>
        <sb-variants title="Product styles" note="class on MAlert, with how many templates use it" column>
          <sb-cell label="bulk-update-alert ×25"><m-alert type="error" banner :show-icon="false" class="bulk-update-alert">3 of the selected requests cannot be updated.</m-alert></sb-cell>
          <sb-cell label="light-warning-alert ×1"><m-alert type="warning" banner :closable="false" class="light-warning-alert">Scheduled maintenance tonight at 22:00.</m-alert></sb-cell>
        </sb-variants>
        <sb-variants title="Slots" column>
          <sb-cell label="#close-btn ×31"><m-alert type="error" banner>3 of the selected requests cannot be updated.<template #close-btn><m-icon name="times" /></template></m-alert></sb-cell>
          <sb-cell label="#icon ×3"><m-alert type="error" banner :closable="false"><template #icon><m-icon name="times-circle" /></template>The file could not be imported.</m-alert></sb-cell>
        </sb-variants>
        <sb-variants title="Without icon" column>
          <m-alert v-for="t in types" :key="t" :type="t" :show-icon="false" :closable="false">
            <template #message>{{ t }}</template>
            <template #description>Your request has been updated.</template>
          </m-alert>
        </sb-variants>
      </div>\`
  })
}`,...(f=(g=s.parameters)==null?void 0:g.docs)==null?void 0:f.source}}};var v,w,S;n.parameters={...n.parameters,docs:{...(v=n.parameters)==null?void 0:v.docs,source:{originalSource:`{
  render: args => ({
    setup: () => ({
      args,
      types: TYPES
    }),
    template: \`
      <div style="display: flex; flex-direction: column; gap: 12px">
        <m-alert v-for="t in types" :key="t" v-bind="args" :type="t">
          <template #message><h4>{{ t }}</h4></template>
          <template #description><p>This is a {{ t }} alert.</p></template>
        </m-alert>
      </div>\`
  })
}`,...(S=(w=n.parameters)==null?void 0:w.docs)==null?void 0:S.source}}};var x,T,k;l.parameters={...l.parameters,docs:{...(x=l.parameters)==null?void 0:x.docs,source:{originalSource:`{
  args: {
    banner: true,
    type: 'warning'
  },
  render: args => ({
    setup: () => ({
      args
    }),
    template: '<m-alert v-bind="args">Scheduled maintenance tonight at 22:00.</m-alert>'
  })
}`,...(k=(T=l.parameters)==null?void 0:T.docs)==null?void 0:k.source}}};var q,B,C;o.parameters={...o.parameters,docs:{...(q=o.parameters)==null?void 0:q.docs,source:{originalSource:`{
  args: {
    closable: false,
    type: 'info'
  }
}`,...(C=(B=o.parameters)==null?void 0:B.docs)==null?void 0:C.source}}};var A,D,E;r.parameters={...r.parameters,docs:{...(A=r.parameters)==null?void 0:A.docs,source:{originalSource:`{
  name: 'Shows its message and description',
  ...notice('type="success" show-icon'),
  play: async ({
    canvasElement
  }) => {
    const canvas = within(canvasElement);
    await expect(canvas.getByText('Changes saved')).toBeInTheDocument();
    await expect(canvas.getByText('Your request has been updated.')).toBeInTheDocument();
    await expect(canvasElement.querySelector('.ant-alert-success')).not.toBeNull();
    await expect(canvasElement.querySelector('.ant-alert-icon')).not.toBeNull();
  }
}`,...(E=(D=r.parameters)==null?void 0:D.docs)==null?void 0:E.source}}};var N,I,Y;c.parameters={...c.parameters,docs:{...(N=c.parameters)==null?void 0:N.docs,source:{originalSource:`{
  name: 'An alert is closable by default: it closes and emits close',
  ...notice('type="info"'),
  play: async ({
    canvasElement
  }) => {
    await userEvent.click(canvasElement.querySelector('.ant-alert-close-icon'));
    await waitFor(() => expect(canvasElement.querySelector('.ant-alert')).toBeNull(), {
      timeout: 3000
    });
    await expect(within(canvasElement).getByTestId('closed')).toHaveTextContent('1');
  }
}`,...(Y=(I=c.parameters)==null?void 0:I.docs)==null?void 0:Y.source}}};var M,_,P;i.parameters={...i.parameters,docs:{...(M=i.parameters)==null?void 0:M.docs,source:{originalSource:`{
  name: 'closable=false has no close control',
  ...notice('type="warning" :closable="false"'),
  play: async ({
    canvasElement
  }) => {
    await expect(canvasElement.querySelector('.ant-alert-close-icon')).toBeNull();
  }
}`,...(P=(_=i.parameters)==null?void 0:_.docs)==null?void 0:P.source}}};export{s as AllVariants,l as Banner,c as ClosableAlertCloses,o as NotClosable,i as NotClosableHasNoCloseControl,a as Playground,r as ShowsMessageAndDescription,n as Types,U as __namedExportsOrder,L as default};
