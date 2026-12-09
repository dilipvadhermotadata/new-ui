import{r as n,V as Y,W as z}from"./iframe-B4WXaHM8.js";import"./preload-helper-C1FmrZbK.js";const{fn:J,expect:t,userEvent:c,waitFor:Q,within:p}=__STORYBOOK_MODULE_TEST__,ee={title:"Data Entry/Checkbox",component:z,subcomponents:{MCheckboxGroup:Y},tags:["autodocs"],parameters:{docs:{description:{component:'\nMCheckbox is a single tick box for an independent yes/no choice, with its label in the default slot. MCheckboxGroup renders a set of them from an `options` array and binds the checked values as an array. Both wrap Ant Design Vue\'s Checkbox.\n\nIt does not apply a setting the moment it is flipped; that is MSwitch. It does not make users pick exactly one of several options; that is MRadioGroup.\n\n**Behaviour**\n\n- Clicking the box or its label toggles it, updates `v-model` and emits `change`.\n- `change` carries the new state as a boolean (`true` when it was just ticked), not a DOM event.\n- A disabled checkbox does not toggle, does not update `v-model` and does not emit `change`.\n- An indeterminate checkbox shows the mixed mark until it is clicked. The click makes it checked, and the mixed mark goes away once the parent clears `indeterminate` (the story does it in the `change` handler).\n- Both `v-model` and `checked` set the state; when both are given, `v-model` wins.\n\n**Rules**\n\n- Use `v-model` for a standalone checkbox. The product also uses `:checked` with `@change` and `v-model:checked`; if you pass `v-model` too, it wins.\n- Use MCheckboxGroup with `options` of `{ label, value, disabled }` for a set of related choices; its `v-model` is the array of checked values.\n- `indeterminate` is display only. The parent decides when to clear it, usually in `change`; use it for a "select all" box when only some children are ticked.\n- Use `variant="info"` only to match the info colour on a screen; it changes the checked colour and nothing else.\n- Put the label in the default slot so a click on the text also toggles the box.\n'}}},argTypes:{modelValue:{description:"MCheckbox: checked state, bound with `v-model`. MCheckboxGroup: the array of checked values. Wins over `checked` when both are set."},checked:{description:"Checked state without `v-model`. Pair it with `@change`. Ignored when `v-model` is set."},value:{description:"The value this checkbox contributes when it sits inside a group."},defaultChecked:{description:"Initial checked state when neither `v-model` nor `checked` is set. Default off."},disabled:{description:"Blocks toggling. On MCheckboxGroup it disables every option. Default off."},indeterminate:{description:"Shows the mixed mark instead of the tick. Display only: clicking still emits a boolean and the parent has to clear it. Default off."},autoFocus:{description:"Focuses the checkbox when it mounts. Default off."},variant:{control:"inline-radio",options:[void 0,"info"],description:"`info` colours the checked box with the info colour. Leave unset for the default colour."},options:{description:"MCheckboxGroup: the choices, as `{ label, value, disabled }` objects."},defaultValue:{description:"MCheckboxGroup: initially checked values when `v-model` is not used."}},args:{disabled:!1,indeterminate:!1,onChange:J()},render:a=>({setup:()=>({args:a,checked:n(!0)}),template:`
      <div>
        <m-checkbox v-bind="args" v-model="checked" :checked="checked">Notify requester</m-checkbox>
        <p style="margin-top: 8px"><small>checked: {{ checked }}</small></p>
      </div>`})},s={},o={name:"All variants",parameters:{controls:{disable:!0}},render:()=>({setup:()=>({variants:[void 0,"info"],options:[{label:"Email",value:"email"},{label:"SMS",value:"sms"},{label:"Fax",value:"fax",disabled:!0}]}),template:`
      <div>
        <sb-variants v-for="v in variants" :key="String(v)" :title="v ? 'variant=' + v : 'variant default'">
          <sb-cell label="unchecked"><m-checkbox :variant="v" :checked="false">Option</m-checkbox></sb-cell>
          <sb-cell label="checked"><m-checkbox :variant="v" checked>Option</m-checkbox></sb-cell>
          <sb-cell label="indeterminate"><m-checkbox :variant="v" indeterminate>Option</m-checkbox></sb-cell>
          <sb-cell label="disabled"><m-checkbox :variant="v" disabled :checked="false">Option</m-checkbox></sb-cell>
          <sb-cell label="disabled checked"><m-checkbox :variant="v" disabled checked>Option</m-checkbox></sb-cell>
          <sb-cell label="no label"><m-checkbox :variant="v" checked /></sb-cell>
        </sb-variants>
        <sb-variants title="Product styles" note="class on MCheckbox, with how many templates use it">
          <sb-cell label="vertical-checkbox ×2">
            <div class="flex flex-col">
              <m-checkbox class="vertical-checkbox" checked>Email</m-checkbox>
              <m-checkbox class="vertical-checkbox" :checked="false">SMS</m-checkbox>
            </div>
          </sb-cell>
        </sb-variants>
        <sb-variants title="MCheckboxGroup">
          <sb-cell label="options"><m-checkbox-group :model-value="['email']" :options="options" /></sb-cell>
          <sb-cell label="disabled"><m-checkbox-group :model-value="['email']" :options="options" disabled /></sb-cell>
        </sb-variants>
      </div>`})},l={args:{variant:"info"}},i={args:{indeterminate:!0}},r={args:{disabled:!0}},d={render:a=>({setup:()=>({args:a,value:n(["email"]),options:[{label:"Email",value:"email"},{label:"SMS",value:"sms"},{label:"Push",value:"push"},{label:"Fax",value:"fax",disabled:!0}]}),template:`
      <div>
        <m-checkbox-group v-model="value" :options="options" @change="args.onChange" />
        <p style="margin-top: 8px"><small>value: {{ value }}</small></p>
      </div>`})},K=(a,e={})=>({parameters:{controls:{disable:!0}},render:()=>({setup:()=>({on:n(!1),changes:n(0),...e}),template:`<div>${a}<p><small>checked: <b data-testid="state">{{ on }}</b> · changes: <b data-testid="changes">{{ changes }}</b></small></p></div>`})}),h={name:"Click toggles and emits change",...K('<m-checkbox v-model="on" @change="changes++">Notify me</m-checkbox>'),play:async({canvasElement:a})=>{const e=p(a),u=e.getByRole("checkbox");await c.click(u),await t(e.getByTestId("state")).toHaveTextContent("true"),await t(u).toBeChecked(),await c.click(e.getByText("Notify me")),await t(e.getByTestId("state")).toHaveTextContent("false"),await t(e.getByTestId("changes")).toHaveTextContent("2")}},m={name:"Disabled does not toggle",...K('<m-checkbox v-model="on" disabled @change="changes++">Locked</m-checkbox>'),play:async({canvasElement:a})=>{const e=p(a);await t(e.getByRole("checkbox")).toBeDisabled(),await c.click(e.getByText("Locked")),await t(e.getByTestId("state")).toHaveTextContent("false"),await t(e.getByTestId("changes")).toHaveTextContent("0")}},b={name:"Indeterminate becomes checked on click",parameters:{controls:{disable:!0}},render:()=>({setup:()=>({on:n(!1),partial:n(!0)}),template:'<m-checkbox v-model="on" :indeterminate="partial" @change="partial = false">Some selected</m-checkbox>'}),play:async({canvasElement:a})=>{const e=p(a);await t(a.querySelector(".ant-checkbox-indeterminate")).not.toBeNull(),await c.click(e.getByRole("checkbox")),await Q(()=>t(a.querySelector(".ant-checkbox-indeterminate")).toBeNull()),await t(e.getByRole("checkbox")).toBeChecked()}},v={name:"Change carries the new state",parameters:{controls:{disable:!0}},render:()=>({setup:()=>({last:n("none")}),template:'<div><m-checkbox @change="(v) => (last = v)">Agree</m-checkbox><small>last: <b data-testid="last">{{ last }}</b></small></div>'}),play:async({canvasElement:a})=>{const e=p(a);await c.click(e.getByRole("checkbox")),await t(e.getByTestId("last")).toHaveTextContent("true")}},ae=["Basic","AllVariants","Info","Indeterminate","Disabled","Group","ToggleOnClick","DisabledDoesNotToggle","IndeterminateThenChecked","ChangeCarriesTheState"];var k,x,g;s.parameters={...s.parameters,docs:{...(k=s.parameters)==null?void 0:k.docs,source:{originalSource:"{}",...(g=(x=s.parameters)==null?void 0:x.docs)==null?void 0:g.source}}};var f,y,w;o.parameters={...o.parameters,docs:{...(f=o.parameters)==null?void 0:f.docs,source:{originalSource:`{
  name: 'All variants',
  parameters: {
    controls: {
      disable: true
    }
  },
  render: () => ({
    setup: () => ({
      variants: [undefined, 'info'],
      options: [{
        label: 'Email',
        value: 'email'
      }, {
        label: 'SMS',
        value: 'sms'
      }, {
        label: 'Fax',
        value: 'fax',
        disabled: true
      }]
    }),
    template: \`
      <div>
        <sb-variants v-for="v in variants" :key="String(v)" :title="v ? 'variant=' + v : 'variant default'">
          <sb-cell label="unchecked"><m-checkbox :variant="v" :checked="false">Option</m-checkbox></sb-cell>
          <sb-cell label="checked"><m-checkbox :variant="v" checked>Option</m-checkbox></sb-cell>
          <sb-cell label="indeterminate"><m-checkbox :variant="v" indeterminate>Option</m-checkbox></sb-cell>
          <sb-cell label="disabled"><m-checkbox :variant="v" disabled :checked="false">Option</m-checkbox></sb-cell>
          <sb-cell label="disabled checked"><m-checkbox :variant="v" disabled checked>Option</m-checkbox></sb-cell>
          <sb-cell label="no label"><m-checkbox :variant="v" checked /></sb-cell>
        </sb-variants>
        <sb-variants title="Product styles" note="class on MCheckbox, with how many templates use it">
          <sb-cell label="vertical-checkbox ×2">
            <div class="flex flex-col">
              <m-checkbox class="vertical-checkbox" checked>Email</m-checkbox>
              <m-checkbox class="vertical-checkbox" :checked="false">SMS</m-checkbox>
            </div>
          </sb-cell>
        </sb-variants>
        <sb-variants title="MCheckboxGroup">
          <sb-cell label="options"><m-checkbox-group :model-value="['email']" :options="options" /></sb-cell>
          <sb-cell label="disabled"><m-checkbox-group :model-value="['email']" :options="options" disabled /></sb-cell>
        </sb-variants>
      </div>\`
  })
}`,...(w=(y=o.parameters)==null?void 0:y.docs)==null?void 0:w.source}}};var C,T,B;l.parameters={...l.parameters,docs:{...(C=l.parameters)==null?void 0:C.docs,source:{originalSource:`{
  args: {
    variant: 'info'
  }
}`,...(B=(T=l.parameters)==null?void 0:T.docs)==null?void 0:B.source}}};var S,E,I;i.parameters={...i.parameters,docs:{...(S=i.parameters)==null?void 0:S.docs,source:{originalSource:`{
  args: {
    indeterminate: true
  }
}`,...(I=(E=i.parameters)==null?void 0:E.docs)==null?void 0:I.source}}};var M,D,O;r.parameters={...r.parameters,docs:{...(M=r.parameters)==null?void 0:M.docs,source:{originalSource:`{
  args: {
    disabled: true
  }
}`,...(O=(D=r.parameters)==null?void 0:D.docs)==null?void 0:O.source}}};var R,_,G;d.parameters={...d.parameters,docs:{...(R=d.parameters)==null?void 0:R.docs,source:{originalSource:`{
  render: args => ({
    setup: () => ({
      args,
      value: ref(['email']),
      options: [{
        label: 'Email',
        value: 'email'
      }, {
        label: 'SMS',
        value: 'sms'
      }, {
        label: 'Push',
        value: 'push'
      }, {
        label: 'Fax',
        value: 'fax',
        disabled: true
      }]
    }),
    template: \`
      <div>
        <m-checkbox-group v-model="value" :options="options" @change="args.onChange" />
        <p style="margin-top: 8px"><small>value: {{ value }}</small></p>
      </div>\`
  })
}`,...(G=(_=d.parameters)==null?void 0:_.docs)==null?void 0:G.source}}};var H,N,A;h.parameters={...h.parameters,docs:{...(H=h.parameters)==null?void 0:H.docs,source:{originalSource:`{
  name: 'Click toggles and emits change',
  ...tick('<m-checkbox v-model="on" @change="changes++">Notify me</m-checkbox>'),
  play: async ({
    canvasElement
  }) => {
    const canvas = within(canvasElement);
    const box = canvas.getByRole('checkbox');
    await userEvent.click(box);
    await expect(canvas.getByTestId('state')).toHaveTextContent('true');
    await expect(box).toBeChecked();
    await userEvent.click(canvas.getByText('Notify me'));
    await expect(canvas.getByTestId('state')).toHaveTextContent('false');
    await expect(canvas.getByTestId('changes')).toHaveTextContent('2');
  }
}`,...(A=(N=h.parameters)==null?void 0:N.docs)==null?void 0:A.source}}};var F,L,P;m.parameters={...m.parameters,docs:{...(F=m.parameters)==null?void 0:F.docs,source:{originalSource:`{
  name: 'Disabled does not toggle',
  ...tick('<m-checkbox v-model="on" disabled @change="changes++">Locked</m-checkbox>'),
  play: async ({
    canvasElement
  }) => {
    const canvas = within(canvasElement);
    await expect(canvas.getByRole('checkbox')).toBeDisabled();
    await userEvent.click(canvas.getByText('Locked'));
    await expect(canvas.getByTestId('state')).toHaveTextContent('false');
    await expect(canvas.getByTestId('changes')).toHaveTextContent('0');
  }
}`,...(P=(L=m.parameters)==null?void 0:L.docs)==null?void 0:P.source}}};var V,q,U;b.parameters={...b.parameters,docs:{...(V=b.parameters)==null?void 0:V.docs,source:{originalSource:`{
  name: 'Indeterminate becomes checked on click',
  parameters: {
    controls: {
      disable: true
    }
  },
  render: () => ({
    setup: () => ({
      on: ref(false),
      partial: ref(true)
    }),
    template: '<m-checkbox v-model="on" :indeterminate="partial" @change="partial = false">Some selected</m-checkbox>'
  }),
  play: async ({
    canvasElement
  }) => {
    const canvas = within(canvasElement);
    await expect(canvasElement.querySelector('.ant-checkbox-indeterminate')).not.toBeNull();
    await userEvent.click(canvas.getByRole('checkbox'));
    await waitFor(() => expect(canvasElement.querySelector('.ant-checkbox-indeterminate')).toBeNull());
    await expect(canvas.getByRole('checkbox')).toBeChecked();
  }
}`,...(U=(q=b.parameters)==null?void 0:q.docs)==null?void 0:U.source}}};var j,W,$;v.parameters={...v.parameters,docs:{...(j=v.parameters)==null?void 0:j.docs,source:{originalSource:`{
  name: 'Change carries the new state',
  parameters: {
    controls: {
      disable: true
    }
  },
  render: () => ({
    setup: () => ({
      last: ref('none')
    }),
    template: '<div><m-checkbox @change="(v) => (last = v)">Agree</m-checkbox><small>last: <b data-testid="last">{{ last }}</b></small></div>'
  }),
  play: async ({
    canvasElement
  }) => {
    const canvas = within(canvasElement);
    await userEvent.click(canvas.getByRole('checkbox'));
    await expect(canvas.getByTestId('last')).toHaveTextContent('true');
  }
}`,...($=(W=v.parameters)==null?void 0:W.docs)==null?void 0:$.source}}};export{o as AllVariants,s as Basic,v as ChangeCarriesTheState,r as Disabled,m as DisabledDoesNotToggle,d as Group,i as Indeterminate,b as IndeterminateThenChecked,l as Info,h as ToggleOnClick,ae as __namedExportsOrder,ee as default};
