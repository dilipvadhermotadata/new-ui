import{f as J}from"./iframe-B4WXaHM8.js";import"./preload-helper-C1FmrZbK.js";const{expect:t,within:N}=__STORYBOOK_MODULE_TEST__,Z={title:"Layout/Divider",component:J,tags:["autodocs"],parameters:{docs:{description:{component:'A line that splits content, built on Ant\'s divider. It can be horizontal, vertical (inline between words or links), dashed, or carry a text label.\n\nIt does not arrange or space the content around it (that is **Stack** or **Flex**). For a plain rule that follows the border token and has no Ant styling, use **Separator**.\n\n**Behaviour**\n- Static output: it has no events, no v-model and no states.\n- `type="horizontal"` (default) draws a full-width line with space above and below. `type="vertical"` draws a short inline line between inline items; it ignores any text.\n- Content in the default slot becomes a label sitting in the line. `orientation` places it: start (left), center, or end (right). `left` and `right` are also accepted and mean the same as start and end.\n- `dashed` draws a dashed line.\n- `darkVariant` adds the `dark-variant` class, which the host app styles for dark backgrounds.\n- Extra classes passed to it, such as `lightest` or `dropdown-divider`, are product styles from the host app and are not part of the component.\n\n**Rules**\n- Use a divider only where grouping is not clear from spacing alone.\n- Use `type="vertical"` between inline items such as metadata values, never as a layout column.\n- Keep labels short, one or two words; `orientation` only matters when there is a label.\n- Use `darkVariant` only on dark surfaces.'}}},argTypes:{type:{control:"inline-radio",options:["horizontal","vertical"],description:"horizontal draws a full-width line; vertical draws a short inline line between items. Default horizontal."},orientation:{control:"select",options:[void 0,"start","center","end","left","right"],description:"Where the label sits on the line: start, center or end (left and right also work). Only matters when the divider has text."},dashed:{control:"boolean",description:"Draw a dashed line instead of a solid one. Default off."},darkVariant:{control:"boolean",description:"Adds the dark-variant class for use on dark surfaces. Default off."}},args:{type:"horizontal",dashed:!1,darkVariant:!1},render:e=>({setup:()=>({args:e}),template:`
      <div>
        <p>Content above the divider.</p>
        <m-divider v-bind="args" />
        <p>Content below the divider.</p>
      </div>`})},d={},l={name:"All variants",parameters:{controls:{disable:!0}},render:()=>({setup:()=>({orientations:["start","center","end","left","right"]}),template:`
      <div>
        <sb-variants title="Line" column>
          <sb-cell label="default"><m-divider /></sb-cell>
          <sb-cell label="dashed"><m-divider dashed /></sb-cell>
          <sb-cell label="dark-variant"><m-divider dark-variant /></sb-cell>
          <sb-cell label="light-variant ×3: no visible effect, not an MDivider prop"><m-divider light-variant /></sb-cell>
        </sb-variants>
        <sb-variants title="orientation (with text)" column>
          <sb-cell v-for="o in orientations" :key="o" :label="o"><m-divider :orientation="o">Section</m-divider></sb-cell>
        </sb-variants>
        <sb-variants title="Product styles" note="class on MDivider, with how many templates use it" column>
          <sb-cell label="lightest ×6"><m-divider class="lightest" /></sb-cell>
          <sb-cell label="dropdown-divider ×2"><m-divider class="dropdown-divider" /></sb-cell>
          <sb-cell label="detail-v2-meta-sep ×3 (vertical, between detail meta values)"><span>Open <m-divider type="vertical" class="detail-v2-meta-sep" /> High</span></sb-cell>
        </sb-variants>
        <sb-variants title="type=vertical">
          <sb-cell label="default"><span>One <m-divider type="vertical" /> Two</span></sb-cell>
          <sb-cell label="dashed"><span>One <m-divider type="vertical" dashed /> Two</span></sb-cell>
          <sb-cell label="dark-variant"><span>One <m-divider type="vertical" dark-variant /> Two</span></sb-cell>
        </sb-variants>
      </div>`})},o={args:{orientation:"center"},render:e=>({setup:()=>({args:e}),template:`
      <div>
        <m-divider v-bind="args">Section</m-divider>
        <m-divider v-bind="args" orientation="start">Start</m-divider>
        <m-divider v-bind="args" orientation="end">End</m-divider>
      </div>`})},c={args:{dashed:!0}},v={args:{type:"vertical"},render:e=>({setup:()=>({args:e}),template:`
      <div>Text <m-divider v-bind="args" /> Link <m-divider v-bind="args" /> Link</div>`})},w=e=>e.querySelector(".ant-divider"),n=e=>({parameters:{controls:{disable:!0}},render:()=>({template:e})}),p={name:"Horizontal by default",...n('<div style="width: 300px"><m-divider /></div>'),play:async({canvasElement:e})=>{const a=w(e);await t(a).toHaveClass("ant-divider-horizontal"),await t(a.getBoundingClientRect().width).toBe(300)}},m={name:"type=vertical is inline",...n('<span>One <m-divider type="vertical" /> Two</span>'),play:async({canvasElement:e})=>{const a=w(e);await t(a).toHaveClass("ant-divider-vertical"),await t(getComputedStyle(a).display).toBe("inline-block"),await t(a.getBoundingClientRect().width).toBeLessThan(5)}},h={name:"dashed draws a dashed line",...n("<div><m-divider dashed /></div>"),play:async({canvasElement:e})=>{await t(w(e)).toHaveClass("ant-divider-dashed")}},b={name:"orientation places the label",...n('<div style="width: 400px"><m-divider orientation="start">Start</m-divider><m-divider>Centre</m-divider><m-divider orientation="end">End</m-divider></div>'),play:async({canvasElement:e})=>{const a=N(e),i=s=>a.getByText(s).closest(".ant-divider");await t(i("Start")).toHaveClass("orientation-start","ant-divider-with-text-left"),await t(i("Centre")).toHaveClass("ant-divider-with-text-center"),await t(i("End")).toHaveClass("orientation-end","ant-divider-with-text-right");const r=s=>a.getByText(s).getBoundingClientRect().left-i(s).getBoundingClientRect().left;await t(r("Start")).toBeLessThan(r("Centre")),await t(r("Centre")).toBeLessThan(r("End"))}},u={name:"darkVariant adds the dark-variant class",...n("<div><m-divider dark-variant /></div>"),play:async({canvasElement:e})=>{await t(w(e)).toHaveClass("dark-variant")}},$=["Playground","AllVariants","WithText","Dashed","Vertical","HorizontalByDefault","VerticalIsInline","DashedLine","LabelOrientation","DarkVariantAddsClass"];var g,y,f;d.parameters={...d.parameters,docs:{...(g=d.parameters)==null?void 0:g.docs,source:{originalSource:"{}",...(f=(y=d.parameters)==null?void 0:y.docs)==null?void 0:f.source}}};var x,k,C;l.parameters={...l.parameters,docs:{...(x=l.parameters)==null?void 0:x.docs,source:{originalSource:`{
  name: 'All variants',
  parameters: {
    controls: {
      disable: true
    }
  },
  render: () => ({
    setup: () => ({
      orientations: ['start', 'center', 'end', 'left', 'right']
    }),
    template: \`
      <div>
        <sb-variants title="Line" column>
          <sb-cell label="default"><m-divider /></sb-cell>
          <sb-cell label="dashed"><m-divider dashed /></sb-cell>
          <sb-cell label="dark-variant"><m-divider dark-variant /></sb-cell>
          <sb-cell label="light-variant ×3: no visible effect, not an MDivider prop"><m-divider light-variant /></sb-cell>
        </sb-variants>
        <sb-variants title="orientation (with text)" column>
          <sb-cell v-for="o in orientations" :key="o" :label="o"><m-divider :orientation="o">Section</m-divider></sb-cell>
        </sb-variants>
        <sb-variants title="Product styles" note="class on MDivider, with how many templates use it" column>
          <sb-cell label="lightest ×6"><m-divider class="lightest" /></sb-cell>
          <sb-cell label="dropdown-divider ×2"><m-divider class="dropdown-divider" /></sb-cell>
          <sb-cell label="detail-v2-meta-sep ×3 (vertical, between detail meta values)"><span>Open <m-divider type="vertical" class="detail-v2-meta-sep" /> High</span></sb-cell>
        </sb-variants>
        <sb-variants title="type=vertical">
          <sb-cell label="default"><span>One <m-divider type="vertical" /> Two</span></sb-cell>
          <sb-cell label="dashed"><span>One <m-divider type="vertical" dashed /> Two</span></sb-cell>
          <sb-cell label="dark-variant"><span>One <m-divider type="vertical" dark-variant /> Two</span></sb-cell>
        </sb-variants>
      </div>\`
  })
}`,...(C=(k=l.parameters)==null?void 0:k.docs)==null?void 0:C.source}}};var S,B,T;o.parameters={...o.parameters,docs:{...(S=o.parameters)==null?void 0:S.docs,source:{originalSource:`{
  args: {
    orientation: 'center'
  },
  render: args => ({
    setup: () => ({
      args
    }),
    template: \`
      <div>
        <m-divider v-bind="args">Section</m-divider>
        <m-divider v-bind="args" orientation="start">Start</m-divider>
        <m-divider v-bind="args" orientation="end">End</m-divider>
      </div>\`
  })
}`,...(T=(B=o.parameters)==null?void 0:B.docs)==null?void 0:T.source}}};var D,O,E;c.parameters={...c.parameters,docs:{...(D=c.parameters)==null?void 0:D.docs,source:{originalSource:`{
  args: {
    dashed: true
  }
}`,...(E=(O=c.parameters)==null?void 0:O.docs)==null?void 0:E.source}}};var H,L,V;v.parameters={...v.parameters,docs:{...(H=v.parameters)==null?void 0:H.docs,source:{originalSource:`{
  args: {
    type: 'vertical'
  },
  render: args => ({
    setup: () => ({
      args
    }),
    template: \`
      <div>Text <m-divider v-bind="args" /> Link <m-divider v-bind="args" /> Link</div>\`
  })
}`,...(V=(L=v.parameters)==null?void 0:L.docs)==null?void 0:V.source}}};var z,_,A;p.parameters={...p.parameters,docs:{...(z=p.parameters)==null?void 0:z.docs,source:{originalSource:`{
  name: 'Horizontal by default',
  ...story('<div style="width: 300px"><m-divider /></div>'),
  play: async ({
    canvasElement
  }) => {
    const el = dividerOf(canvasElement);
    await expect(el).toHaveClass('ant-divider-horizontal');
    await expect(el.getBoundingClientRect().width).toBe(300);
  }
}`,...(A=(_=p.parameters)==null?void 0:_.docs)==null?void 0:A.source}}};var R,I,M;m.parameters={...m.parameters,docs:{...(R=m.parameters)==null?void 0:R.docs,source:{originalSource:`{
  name: 'type=vertical is inline',
  ...story('<span>One <m-divider type="vertical" /> Two</span>'),
  play: async ({
    canvasElement
  }) => {
    const el = dividerOf(canvasElement);
    await expect(el).toHaveClass('ant-divider-vertical');
    await expect(getComputedStyle(el).display).toBe('inline-block');
    await expect(el.getBoundingClientRect().width).toBeLessThan(5);
  }
}`,...(M=(I=m.parameters)==null?void 0:I.docs)==null?void 0:M.source}}};var P,U,W;h.parameters={...h.parameters,docs:{...(P=h.parameters)==null?void 0:P.docs,source:{originalSource:`{
  name: 'dashed draws a dashed line',
  ...story('<div><m-divider dashed /></div>'),
  play: async ({
    canvasElement
  }) => {
    await expect(dividerOf(canvasElement)).toHaveClass('ant-divider-dashed');
  }
}`,...(W=(U=h.parameters)==null?void 0:U.docs)==null?void 0:W.source}}};var F,K,q;b.parameters={...b.parameters,docs:{...(F=b.parameters)==null?void 0:F.docs,source:{originalSource:`{
  name: 'orientation places the label',
  ...story('<div style="width: 400px"><m-divider orientation="start">Start</m-divider><m-divider>Centre</m-divider><m-divider orientation="end">End</m-divider></div>'),
  play: async ({
    canvasElement
  }) => {
    const c = within(canvasElement);
    const line = text => c.getByText(text).closest('.ant-divider');
    await expect(line('Start')).toHaveClass('orientation-start', 'ant-divider-with-text-left');
    await expect(line('Centre')).toHaveClass('ant-divider-with-text-center');
    await expect(line('End')).toHaveClass('orientation-end', 'ant-divider-with-text-right');
    // the label moves toward the end it names
    const x = text => c.getByText(text).getBoundingClientRect().left - line(text).getBoundingClientRect().left;
    await expect(x('Start')).toBeLessThan(x('Centre'));
    await expect(x('Centre')).toBeLessThan(x('End'));
  }
}`,...(q=(K=b.parameters)==null?void 0:K.docs)==null?void 0:q.source}}};var Y,j,G;u.parameters={...u.parameters,docs:{...(Y=u.parameters)==null?void 0:Y.docs,source:{originalSource:`{
  name: 'darkVariant adds the dark-variant class',
  ...story('<div><m-divider dark-variant /></div>'),
  play: async ({
    canvasElement
  }) => {
    await expect(dividerOf(canvasElement)).toHaveClass('dark-variant');
  }
}`,...(G=(j=u.parameters)==null?void 0:j.docs)==null?void 0:G.source}}};export{l as AllVariants,u as DarkVariantAddsClass,c as Dashed,h as DashedLine,p as HorizontalByDefault,b as LabelOrientation,d as Playground,v as Vertical,m as VerticalIsInline,o as WithText,$ as __namedExportsOrder,Z as default};
