import{U as q,r as m,c as z}from"./iframe-B4WXaHM8.js";import"./preload-helper-C1FmrZbK.js";const{fn:y,expect:a,userEvent:n,waitFor:R,within:b}=__STORYBOOK_MODULE_TEST__,w=["Laptop","Laptop charger","Monitor","Mouse","Keyboard","Headset","Docking station"],$={title:"Data Entry/AutoComplete",component:q,tags:["autodocs"],parameters:{docs:{description:{component:'\nMAutoComplete is a text field that suggests options while the user types. The user can pick a suggestion or keep whatever they typed. It wraps Ant Design Vue\'s AutoComplete and forwards any attribute it does not declare (`options`, `size`, `bordered`, `backfill`, `option-label-prop`) to it.\n\nIt does not force the value to be one of the options; when the value must come from a fixed list, use MSelect. It does not own the list of suggestions either: you pass `options` and update them from `search`.\n\n**Behaviour**\n\n- Typing emits `search` with the typed text, and the suggestions you pass in `options` appear under the field.\n- Clicking a suggestion fills the field with it and emits `change` with that value.\n- Free text that matches nothing is kept in the field and `change` carries it.\n- A disabled field does not accept typing and emits nothing.\n- Pressing Enter emits `pressEnter`.\n\n**Rules**\n\n- Pass `options` as `{ value, label }` objects and keep them in the parent: update them from `@search` (filter locally or call the server).\n- Read the text from `@change`. The `value` prop and `v-model` do not set the field, so prefill with `default-value`.\n- Only the `customOptions` slot is forwarded to the list. A slot named `options` is ignored, so the list stays empty.\n- Use `:backfill="true"` for tag-like inputs, so the arrow keys copy the highlighted suggestion into the field.\n- Use it for open text with hints (tags, keys, names). Use MSelect when only listed values are valid.\n'}}},argTypes:{options:{description:"The suggestions, as `{ value, label }` objects. Not a declared prop: it is forwarded to the Ant component. Update it from `search`."},value:{description:"Declared but not applied: it does not reach the field, and `v-model` does not either. Use `defaultValue` to prefill and `change` to read."},defaultValue:{description:"Initial text of the field."},placeholder:{description:"Hint text shown while the field is empty. Default `Search...`."},allowClear:{description:"Shows a clear icon when the field has text. Default on."},disabled:{description:"Blocks typing and picking. Default off."},autoFocus:{description:"Focuses the field 100 ms after it mounts. Default off."},backfill:{description:"Copies the highlighted suggestion into the field as the user moves with the arrow keys. Default off."},defaultActiveFirstOption:{description:"Highlights the first suggestion when the list opens, so Enter picks it. Default on."},filterOption:{description:"Decides which options match the typed text: `true`/`false` or a function `(input, option) => boolean`. Not set by default, so Ant's own default applies."},dropdownMatchSelectWidth:{description:"Makes the suggestion list as wide as the field. Default on."},dropdownStyle:{description:"Inline style object for the suggestion list."},popupClassName:{description:"Declared but not applied: the component always passes the literal class name `popupClassName` to the list."},dataSource:{description:"Declared but unused. Pass `options` instead."}},args:{placeholder:"Search assets…",allowClear:!0,disabled:!1,onChange:y(),onSearch:y()},render:t=>({setup:()=>{const e=m(""),o=z(()=>w.filter(s=>s.toLowerCase().includes(e.value.toLowerCase())).map(s=>({value:s})));return{args:t,options:o,onSearch:s=>{e.value=s,t.onSearch(s)}}},template:`
      <div style="max-width: 360px">
        <m-auto-complete v-bind="args" :options="options" @search="onSearch" style="width: 100%" />
      </div>`})},i={},p={name:"All variants",parameters:{controls:{disable:!0}},render:()=>({setup:()=>({options:w.map(t=>({value:t}))}),template:`
      <div>
        <sb-variants title="size">
          <sb-cell v-for="s in ['small', 'middle', 'large']" :key="s" :label="s" width="200px">
            <m-auto-complete :size="s" :options="options" placeholder="Search assets…" style="width: 100%" />
          </sb-cell>
        </sb-variants>
        <sb-variants title="States">
          <sb-cell label="with value" width="200px"><m-auto-complete default-value="Laptop" :options="options" style="width: 100%" /></sb-cell>
          <sb-cell label="disabled" width="200px"><m-auto-complete disabled default-value="Laptop" :options="options" style="width: 100%" /></sb-cell>
          <sb-cell label=":allow-clear=false" width="200px"><m-auto-complete :allow-clear="false" default-value="Laptop" :options="options" style="width: 100%" /></sb-cell>
          <sb-cell label=":bordered=false" width="200px"><m-auto-complete :bordered="false" default-value="Laptop" :options="options" style="width: 100%" /></sb-cell>
          <sb-cell label=":loading ×3" width="200px"><m-auto-complete loading :options="options" style="width: 100%" /></sb-cell>
          <sb-cell label=":backfill=true ×5: arrow keys copy the option into the field" width="200px"><m-auto-complete :backfill="true" :options="options" style="width: 100%" /></sb-cell>
          <sb-cell label="option-label-prop=text ×3" width="200px"><m-auto-complete option-label-prop="text" :options="[{ value: 'lap', text: 'Laptop' }, { value: 'mon', text: 'Monitor' }]" style="width: 100%" /></sb-cell>
        </sb-variants>
        <sb-variants title="No visible effect" note="used in the product, but MAutoComplete drops them. It declares value and never passes it on, has no model-value, and only forwards the customOptions slot">
          <sb-cell label=":value ×2: Laptop is not shown" width="200px"><m-auto-complete value="Laptop" :options="options" style="width: 100%" /></sb-cell>
          <sb-cell label="v-model ×2: Laptop is not shown" width="200px"><m-auto-complete model-value="Laptop" :options="options" style="width: 100%" /></sb-cell>
          <sb-cell label="#options ×4: the menu stays empty" width="200px">
            <m-auto-complete style="width: 100%">
              <template #options><m-select-option value="Laptop">Laptop</m-select-option></template>
            </m-auto-complete>
          </sb-cell>
        </sb-variants>
      </div>`})},c={args:{disabled:!0}},K=()=>[...document.querySelectorAll(".ant-select-dropdown:not(.ant-select-dropdown-hidden) .ant-select-item-option")],j=()=>K().map(t=>t.textContent.trim()),g=(t="")=>({parameters:{controls:{disable:!0}},render:()=>({setup:()=>{const e=m(""),o=m("none"),v=m("none");return{options:z(()=>e.value?w.filter(l=>l.toLowerCase().includes(e.value.toLowerCase())).map(l=>({value:l})):[]),searched:o,picked:v,onSearch:l=>{e.value=l,o.value=l}}},template:`<div style="max-width: 360px"><m-auto-complete ${t} :options="options" placeholder="Search assets" style="width: 100%" @search="onSearch" @change="(v) => (picked = v)" /><p><small>searched: <b data-testid="searched">{{ searched }}</b> · value: <b data-testid="picked">{{ picked }}</b></small></p></div>`})}),r={name:"Typing suggests matching options",...g(),play:async({canvasElement:t})=>{const e=b(t);await n.type(e.getByPlaceholderText("Search assets"),"lap"),await R(()=>a(j()).toEqual(["Laptop","Laptop charger"])),await a(e.getByTestId("searched")).toHaveTextContent("lap")}},d={name:"Picking a suggestion fills the field and emits change",...g(),play:async({canvasElement:t})=>{const e=b(t);await n.type(e.getByPlaceholderText("Search assets"),"mo"),await R(()=>a(j()).toContain("Monitor")),await n.click(K().find(o=>o.textContent.trim()==="Monitor")),await a(e.getByPlaceholderText("Search assets")).toHaveValue("Monitor"),await a(e.getByTestId("picked")).toHaveTextContent("Monitor")}},h={name:"Free text that matches nothing is kept",...g(),play:async({canvasElement:t})=>{const e=b(t);await n.type(e.getByPlaceholderText("Search assets"),"Standing desk"),await a(e.getByPlaceholderText("Search assets")).toHaveValue("Standing desk"),await a(e.getByTestId("picked")).toHaveTextContent("Standing desk")}},u={name:"Disabled does not accept typing",...g("disabled"),play:async({canvasElement:t})=>{const e=b(t);await a(e.getByPlaceholderText("Search assets")).toBeDisabled(),await n.type(e.getByPlaceholderText("Search assets"),"abc"),await a(e.getByTestId("searched")).toHaveTextContent("none")}},G=["Basic","AllVariants","Disabled","TypingSuggestsMatches","PickingASuggestionFillsTheField","FreeTextIsKept","DisabledDoesNotAcceptTyping"];var f,x,S;i.parameters={...i.parameters,docs:{...(f=i.parameters)==null?void 0:f.docs,source:{originalSource:"{}",...(S=(x=i.parameters)==null?void 0:x.docs)==null?void 0:S.source}}};var T,k,L;p.parameters={...p.parameters,docs:{...(T=p.parameters)==null?void 0:T.docs,source:{originalSource:`{
  name: 'All variants',
  parameters: {
    controls: {
      disable: true
    }
  },
  render: () => ({
    setup: () => ({
      options: SOURCE.map(value => ({
        value
      }))
    }),
    template: \`
      <div>
        <sb-variants title="size">
          <sb-cell v-for="s in ['small', 'middle', 'large']" :key="s" :label="s" width="200px">
            <m-auto-complete :size="s" :options="options" placeholder="Search assets…" style="width: 100%" />
          </sb-cell>
        </sb-variants>
        <sb-variants title="States">
          <sb-cell label="with value" width="200px"><m-auto-complete default-value="Laptop" :options="options" style="width: 100%" /></sb-cell>
          <sb-cell label="disabled" width="200px"><m-auto-complete disabled default-value="Laptop" :options="options" style="width: 100%" /></sb-cell>
          <sb-cell label=":allow-clear=false" width="200px"><m-auto-complete :allow-clear="false" default-value="Laptop" :options="options" style="width: 100%" /></sb-cell>
          <sb-cell label=":bordered=false" width="200px"><m-auto-complete :bordered="false" default-value="Laptop" :options="options" style="width: 100%" /></sb-cell>
          <sb-cell label=":loading ×3" width="200px"><m-auto-complete loading :options="options" style="width: 100%" /></sb-cell>
          <sb-cell label=":backfill=true ×5: arrow keys copy the option into the field" width="200px"><m-auto-complete :backfill="true" :options="options" style="width: 100%" /></sb-cell>
          <sb-cell label="option-label-prop=text ×3" width="200px"><m-auto-complete option-label-prop="text" :options="[{ value: 'lap', text: 'Laptop' }, { value: 'mon', text: 'Monitor' }]" style="width: 100%" /></sb-cell>
        </sb-variants>
        <sb-variants title="No visible effect" note="used in the product, but MAutoComplete drops them. It declares value and never passes it on, has no model-value, and only forwards the customOptions slot">
          <sb-cell label=":value ×2: Laptop is not shown" width="200px"><m-auto-complete value="Laptop" :options="options" style="width: 100%" /></sb-cell>
          <sb-cell label="v-model ×2: Laptop is not shown" width="200px"><m-auto-complete model-value="Laptop" :options="options" style="width: 100%" /></sb-cell>
          <sb-cell label="#options ×4: the menu stays empty" width="200px">
            <m-auto-complete style="width: 100%">
              <template #options><m-select-option value="Laptop">Laptop</m-select-option></template>
            </m-auto-complete>
          </sb-cell>
        </sb-variants>
      </div>\`
  })
}`,...(L=(k=p.parameters)==null?void 0:k.docs)==null?void 0:L.source}}};var C,D,B;c.parameters={...c.parameters,docs:{...(C=c.parameters)==null?void 0:C.docs,source:{originalSource:`{
  args: {
    disabled: true
  }
}`,...(B=(D=c.parameters)==null?void 0:D.docs)==null?void 0:B.source}}};var A,E,M;r.parameters={...r.parameters,docs:{...(A=r.parameters)==null?void 0:A.docs,source:{originalSource:`{
  name: 'Typing suggests matching options',
  ...typeAhead(),
  play: async ({
    canvasElement
  }) => {
    const canvas = within(canvasElement);
    await userEvent.type(canvas.getByPlaceholderText('Search assets'), 'lap');
    await waitFor(() => expect(suggestionTexts()).toEqual(['Laptop', 'Laptop charger']));
    await expect(canvas.getByTestId('searched')).toHaveTextContent('lap');
  }
}`,...(M=(E=r.parameters)==null?void 0:E.docs)==null?void 0:M.source}}};var P,I,F;d.parameters={...d.parameters,docs:{...(P=d.parameters)==null?void 0:P.docs,source:{originalSource:`{
  name: 'Picking a suggestion fills the field and emits change',
  ...typeAhead(),
  play: async ({
    canvasElement
  }) => {
    const canvas = within(canvasElement);
    await userEvent.type(canvas.getByPlaceholderText('Search assets'), 'mo');
    await waitFor(() => expect(suggestionTexts()).toContain('Monitor'));
    await userEvent.click(suggestions().find(o => o.textContent.trim() === 'Monitor'));
    await expect(canvas.getByPlaceholderText('Search assets')).toHaveValue('Monitor');
    await expect(canvas.getByTestId('picked')).toHaveTextContent('Monitor');
  }
}`,...(F=(I=d.parameters)==null?void 0:I.docs)==null?void 0:F.source}}};var H,O,_;h.parameters={...h.parameters,docs:{...(H=h.parameters)==null?void 0:H.docs,source:{originalSource:`{
  name: 'Free text that matches nothing is kept',
  ...typeAhead(),
  play: async ({
    canvasElement
  }) => {
    const canvas = within(canvasElement);
    await userEvent.type(canvas.getByPlaceholderText('Search assets'), 'Standing desk');
    await expect(canvas.getByPlaceholderText('Search assets')).toHaveValue('Standing desk');
    await expect(canvas.getByTestId('picked')).toHaveTextContent('Standing desk');
  }
}`,...(_=(O=h.parameters)==null?void 0:O.docs)==null?void 0:_.source}}};var U,V,N;u.parameters={...u.parameters,docs:{...(U=u.parameters)==null?void 0:U.docs,source:{originalSource:`{
  name: 'Disabled does not accept typing',
  ...typeAhead('disabled'),
  play: async ({
    canvasElement
  }) => {
    const canvas = within(canvasElement);
    await expect(canvas.getByPlaceholderText('Search assets')).toBeDisabled();
    await userEvent.type(canvas.getByPlaceholderText('Search assets'), 'abc');
    await expect(canvas.getByTestId('searched')).toHaveTextContent('none');
  }
}`,...(N=(V=u.parameters)==null?void 0:V.docs)==null?void 0:N.source}}};export{p as AllVariants,i as Basic,c as Disabled,u as DisabledDoesNotAcceptTyping,h as FreeTextIsKept,d as PickingASuggestionFillsTheField,r as TypingSuggestsMatches,G as __namedExportsOrder,$ as default};
