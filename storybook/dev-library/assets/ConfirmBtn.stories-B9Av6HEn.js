import{ay as z,r as u}from"./iframe-B4WXaHM8.js";import"./preload-helper-C1FmrZbK.js";const{fn:f,expect:e,userEvent:m,waitFor:S,within:n}=__STORYBOOK_MODULE_TEST__,F={title:"Feedback/ConfirmBtn",component:z,tags:["autodocs"],parameters:{docs:{description:{component:'A small question bubble that opens next to the element you wrap and asks the user to confirm one action before it runs. The wrapped element is the trigger; with no content it shows a red "Delete" button.\n\nIt does not run the action itself and does not hold a form or long text. A dialog that needs a title, body and buttons is MModal; a card with information is MPopover; a hint on hover is MTooltip.\n\n**Behaviour**\n- Clicking the wrapped element opens the bubble with "Are you sure?", a Cancel button and a Yes button. Nothing is emitted yet.\n- Yes emits `confirm` and closes the bubble.\n- Cancel emits `cancel` and closes the bubble without emitting `confirm`.\n- The bubble is rendered into the page body, not next to the trigger, unless `getPopupContainer` says otherwise.\n\n**Rules**\n- Run the destructive or hard-to-undo action only in `@confirm`; never on the click of the wrapped element.\n- Keep the question to one line. Change it with the `#title` slot and the icon with `#icon`, and change the button words with `ok-text` and `cancel-text`.\n- Keep `ok-type="danger"` (the default) for deletes and other destructive actions; use `primary` for a non-destructive confirmation.\n- Use it for a single action on a row or a button. If the user must enter something first, use MModal.'}}},argTypes:{placement:{control:"select",options:["top","bottom","left","right","topLeft","topRight","bottomLeft","bottomRight","rightBottom"],description:"Where the bubble opens relative to the trigger. Default: rightBottom."},okType:{control:"inline-radio",options:["danger","primary","default"],description:"Button type of the confirm button. Default: danger."},okText:{description:"Label of the confirm button. Default: Yes."},cancelText:{description:"Label of the cancel button. Default: Cancel."},overlayStyle:{description:"Inline style object for the bubble, for example a max width or z-index. Default: none."},getPopupContainer:{description:"Function that returns the element the bubble is rendered into. Default: document.body."}},args:{placement:"rightBottom",okText:"Yes",cancelText:"Cancel",okType:"danger",onConfirm:f(),onCancel:f()},render:t=>({setup:()=>({args:t}),template:'<div style="padding: 40px"><m-confirm-btn v-bind="args" /></div>'})},o={},s={name:"All variants",parameters:{controls:{disable:!0}},render:()=>({setup:()=>({placements:["top","bottom","left","right","topLeft","topRight","bottomLeft","bottomRight","rightBottom"],okTypes:["danger","primary","default"]}),template:`
      <div style="padding: 40px 80px">
        <sb-variants title="placement" note="click to open">
          <sb-cell v-for="p in placements" :key="p" :label="p">
            <m-confirm-btn :placement="p" ok-text="Yes" cancel-text="Cancel">
              <template #title><p>Delete this?</p></template>
              <m-button variant="default" size="small">Open</m-button>
            </m-confirm-btn>
          </sb-cell>
        </sb-variants>
        <sb-variants title="ok-type" note="click to open">
          <sb-cell v-for="t in okTypes" :key="t" :label="t">
            <m-confirm-btn :ok-type="t" ok-text="Yes" cancel-text="Cancel">
              <template #title><p>Delete this?</p></template>
              <m-button variant="default" size="small">Open</m-button>
            </m-confirm-btn>
          </sb-cell>
        </sb-variants>
        <sb-variants title="Product usage" note="how the delete button uses it; click to open">
          <sb-cell label=":overlay-style ×1, max width 180px">
            <m-confirm-btn placement="bottomRight" :overlay-style="{ maxWidth: '180px' }">
              <template #title><p>Delete this request and everything linked to it?</p></template>
              <m-button variant="default" size="small">Open</m-button>
            </m-confirm-btn>
          </sb-cell>
          <sb-cell label=":disabled ×1: stays closed">
            <m-confirm-btn disabled>
              <template #title><p>Delete this?</p></template>
              <m-button variant="default" size="small">Open</m-button>
            </m-confirm-btn>
          </sb-cell>
        </sb-variants>
      </div>`})},i={render:t=>({setup:()=>({args:t}),template:`
      <div style="padding: 40px">
        <m-confirm-btn v-bind="args">
          <template #title><p>Archive this request?</p></template>
          <m-button variant="warning">Archive</m-button>
        </m-confirm-btn>
      </div>`})},a=()=>document.querySelector(".confirm-btn-overlay:not(.ant-popover-hidden)"),p=()=>({parameters:{controls:{disable:!0}},render:()=>({setup:()=>({confirmed:u(0),cancelled:u(0)}),template:'<div style="padding: 80px"><m-confirm-btn @confirm="confirmed++" @cancel="cancelled++"><m-button variant="error">Delete</m-button></m-confirm-btn><p><small>confirm: <b data-testid="confirmed">{{ confirmed }}</b> · cancel: <b data-testid="cancelled">{{ cancelled }}</b></small></p></div>'})}),d=async t=>{await m.click(n(t).getByRole("button",{name:"Delete"})),await S(()=>e(a()).not.toBeNull())},l={name:"Asks first, acts only on Yes",...p(),play:async({canvasElement:t})=>{const b=n(t);await e(b.getByTestId("confirmed")).toHaveTextContent("0"),await d(t),await e(a()).toHaveTextContent("Are you sure?"),await e(b.getByTestId("confirmed")).toHaveTextContent("0")}},r={name:"Yes emits confirm and closes",...p(),play:async({canvasElement:t})=>{await d(t),await m.click(n(a()).getByText("Yes").closest("button")),await e(n(t).getByTestId("confirmed")).toHaveTextContent("1"),await S(()=>e(a()).toBeNull(),{timeout:3e3})}},c={name:"Cancel emits cancel and does not confirm",...p(),play:async({canvasElement:t})=>{await d(t),await m.click(n(a()).getByText("Cancel").closest("button")),await e(n(t).getByTestId("cancelled")).toHaveTextContent("1"),await e(n(t).getByTestId("confirmed")).toHaveTextContent("0")}},M=["Default","AllVariants","CustomContent","AsksBeforeActing","YesConfirms","CancelDoesNotConfirm"];var h,v,y;o.parameters={...o.parameters,docs:{...(h=o.parameters)==null?void 0:h.docs,source:{originalSource:"{}",...(y=(v=o.parameters)==null?void 0:v.docs)==null?void 0:y.source}}};var g,x,w;s.parameters={...s.parameters,docs:{...(g=s.parameters)==null?void 0:g.docs,source:{originalSource:`{
  name: 'All variants',
  parameters: {
    controls: {
      disable: true
    }
  },
  render: () => ({
    setup: () => ({
      placements: ['top', 'bottom', 'left', 'right', 'topLeft', 'topRight', 'bottomLeft', 'bottomRight', 'rightBottom'],
      okTypes: ['danger', 'primary', 'default']
    }),
    template: \`
      <div style="padding: 40px 80px">
        <sb-variants title="placement" note="click to open">
          <sb-cell v-for="p in placements" :key="p" :label="p">
            <m-confirm-btn :placement="p" ok-text="Yes" cancel-text="Cancel">
              <template #title><p>Delete this?</p></template>
              <m-button variant="default" size="small">Open</m-button>
            </m-confirm-btn>
          </sb-cell>
        </sb-variants>
        <sb-variants title="ok-type" note="click to open">
          <sb-cell v-for="t in okTypes" :key="t" :label="t">
            <m-confirm-btn :ok-type="t" ok-text="Yes" cancel-text="Cancel">
              <template #title><p>Delete this?</p></template>
              <m-button variant="default" size="small">Open</m-button>
            </m-confirm-btn>
          </sb-cell>
        </sb-variants>
        <sb-variants title="Product usage" note="how the delete button uses it; click to open">
          <sb-cell label=":overlay-style ×1, max width 180px">
            <m-confirm-btn placement="bottomRight" :overlay-style="{ maxWidth: '180px' }">
              <template #title><p>Delete this request and everything linked to it?</p></template>
              <m-button variant="default" size="small">Open</m-button>
            </m-confirm-btn>
          </sb-cell>
          <sb-cell label=":disabled ×1: stays closed">
            <m-confirm-btn disabled>
              <template #title><p>Delete this?</p></template>
              <m-button variant="default" size="small">Open</m-button>
            </m-confirm-btn>
          </sb-cell>
        </sb-variants>
      </div>\`
  })
}`,...(w=(x=s.parameters)==null?void 0:x.docs)==null?void 0:w.source}}};var k,C,T;i.parameters={...i.parameters,docs:{...(k=i.parameters)==null?void 0:k.docs,source:{originalSource:`{
  render: args => ({
    setup: () => ({
      args
    }),
    template: \`
      <div style="padding: 40px">
        <m-confirm-btn v-bind="args">
          <template #title><p>Archive this request?</p></template>
          <m-button variant="warning">Archive</m-button>
        </m-confirm-btn>
      </div>\`
  })
}`,...(T=(C=i.parameters)==null?void 0:C.docs)==null?void 0:T.source}}};var B,D,A;l.parameters={...l.parameters,docs:{...(B=l.parameters)==null?void 0:B.docs,source:{originalSource:`{
  name: 'Asks first, acts only on Yes',
  ...askFirst(),
  play: async ({
    canvasElement
  }) => {
    const canvas = within(canvasElement);
    await expect(canvas.getByTestId('confirmed')).toHaveTextContent('0');
    await open(canvasElement);
    await expect(bubble()).toHaveTextContent('Are you sure?');
    await expect(canvas.getByTestId('confirmed')).toHaveTextContent('0');
  }
}`,...(A=(D=l.parameters)==null?void 0:D.docs)==null?void 0:A.source}}};var Y,I,O;r.parameters={...r.parameters,docs:{...(Y=r.parameters)==null?void 0:Y.docs,source:{originalSource:`{
  name: 'Yes emits confirm and closes',
  ...askFirst(),
  play: async ({
    canvasElement
  }) => {
    await open(canvasElement);
    await userEvent.click(within(bubble()).getByText('Yes').closest('button'));
    await expect(within(canvasElement).getByTestId('confirmed')).toHaveTextContent('1');
    await waitFor(() => expect(bubble()).toBeNull(), {
      timeout: 3000
    });
  }
}`,...(O=(I=r.parameters)==null?void 0:I.docs)==null?void 0:O.source}}};var E,H,R;c.parameters={...c.parameters,docs:{...(E=c.parameters)==null?void 0:E.docs,source:{originalSource:`{
  name: 'Cancel emits cancel and does not confirm',
  ...askFirst(),
  play: async ({
    canvasElement
  }) => {
    await open(canvasElement);
    await userEvent.click(within(bubble()).getByText('Cancel').closest('button'));
    await expect(within(canvasElement).getByTestId('cancelled')).toHaveTextContent('1');
    await expect(within(canvasElement).getByTestId('confirmed')).toHaveTextContent('0');
  }
}`,...(R=(H=c.parameters)==null?void 0:H.docs)==null?void 0:R.source}}};export{s as AllVariants,l as AsksBeforeActing,c as CancelDoesNotConfirm,i as CustomContent,o as Default,r as YesConfirms,M as __namedExportsOrder,F as default};
