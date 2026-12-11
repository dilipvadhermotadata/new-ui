import{k as V,l as K,m as P,n as j,o as Y,r as z}from"./iframe-B4WXaHM8.js";import"./preload-helper-C1FmrZbK.js";const{expect:t,fn:J,userEvent:m,waitFor:h,within:n}=__STORYBOOK_MODULE_TEST__,Z={title:"Layout/Layout",component:Y,subcomponents:{MLayoutHeader:j,MLayoutSider:P,MLayoutContent:K,MLayoutFooter:V},tags:["autodocs"],parameters:{docs:{description:{component:"The page frame: a header, a content area, a footer and an optional side bar (sider), built on Ant's layout. The product's navbar and page shell are made from these parts.\n\nIt does not lay out the content inside a section (that is **Flex**, **Stack** or **Grid**) and it does not cap the content width (that is **Container**). The sider is not a menu; put a menu or navigation inside it.\n\n**Behaviour**\n- `MLayout` is a flex box. It stacks Header, Content and Footer top to bottom; when one of its children is a `MLayoutSider` it switches to a row, so the sider sits beside the rest. Nest an `MLayout` inside to put the header, content and footer next to the sider.\n- `MLayoutHeader` is 64px tall by default; `MLayoutContent` grows to fill the free height.\n- `MLayoutSider` is 200px wide by default and dark (`theme`). Other attributes, such as `width`, `collapsed`, `trigger` and `@collapse`, reach the Ant sider.\n- With `collapsible` the sider shows a trigger at the bottom. Clicking it narrows the sider to `collapsedWidth` (80px by default, 0 hides it), and clicking again restores the width. A `collapse` event fires with the new state. Pass `:trigger=\"null\"` to hide the built-in trigger and drive `collapsed` from your own button.\n- `breakpoint` collapses the sider on its own when the window gets narrower than that breakpoint.\n\n**Rules**\n- Use one Layout as the page frame, and nest a second Layout beside the sider for the header, content and footer.\n- Use `collapsible` only when the sider holds navigation people want to hide; set `collapsedWidth` to the icon width when the menu has icons.\n- Keep the sider and header themes consistent with the app (`dark` or `light`).\n- Put page padding on the content area, not on the Layout."}}},argTypes:{theme:{control:"inline-radio",options:["dark","light"],description:"MLayoutSider: colour scheme of the sider. Default dark."},collapsible:{control:"boolean",description:"MLayoutSider: show a trigger that collapses and expands the sider. Default off."},collapsedWidth:{control:{type:"number",min:0,max:200},description:"MLayoutSider: width in px when collapsed. Ant default 80; 0 hides it."},reverseArrow:{control:"boolean",description:"MLayoutSider: flip the trigger arrow, for a sider on the right side. Default off."},breakpoint:{control:!1,description:'MLayoutSider: window breakpoint (xs, sm, md, lg, xl, xxl) below which Ant collapses the sider by itself. Declared as an Object in the wrapper, so a plain string such as "lg" logs a Vue type warning but still reaches Ant.'}},args:{theme:"dark",collapsible:!1},render:a=>({setup:()=>({args:a}),template:`
      <m-layout style="min-height: 320px">
        <m-layout-sider v-bind="args">
          <div :style="{ padding: '16px', color: args.theme === 'dark' ? '#fff' : 'inherit' }">Sider</div>
        </m-layout-sider>
        <m-layout>
          <m-layout-header>Header</m-layout-header>
          <m-layout-content style="padding: 24px">Content</m-layout-content>
          <m-layout-footer>Footer</m-layout-footer>
        </m-layout>
      </m-layout>`})},r={},s={name:"All variants",parameters:{controls:{disable:!0}},render:()=>({setup:()=>({cases:[{label:"theme=dark",props:{theme:"dark"}},{label:"theme=light",props:{theme:"light"}},{label:"collapsible",props:{theme:"dark",collapsible:!0}},{label:"collapsible, reverse-arrow",props:{theme:"light",collapsible:!0,reverseArrow:!0}},{label:":trigger=null + :collapsed + :collapsed-width=54: the product navbar, its own button toggles it",props:{theme:"dark",collapsible:!0,trigger:null,collapsed:!0,collapsedWidth:54}}]}),template:`
      <sb-variants title="MLayoutSider" column>
        <sb-cell v-for="c in cases" :key="c.label" :label="c.label">
          <m-layout style="min-height: 200px">
            <m-layout-sider v-bind="c.props" :width="160"><div :style="{ padding: '12px', color: c.props.theme === 'dark' ? '#fff' : 'inherit' }">Sider</div></m-layout-sider>
            <m-layout>
              <m-layout-header>Header</m-layout-header>
              <m-layout-content style="padding: 16px">Content</m-layout-content>
              <m-layout-footer>Footer</m-layout-footer>
            </m-layout>
          </m-layout>
        </sb-cell>
      </sb-variants>`})},i={args:{collapsible:!0}},y=(a="")=>({parameters:{controls:{disable:!0}},render:()=>({setup:()=>({onCollapse:J()}),template:`
      <m-layout data-testid="outer" style="min-height: 200px">
        <m-layout-sider ${a} data-testid="sider"><div>Sider</div></m-layout-sider>
        <m-layout data-testid="inner">
          <m-layout-header>Header</m-layout-header>
          <m-layout-content>Content</m-layout-content>
          <m-layout-footer>Footer</m-layout-footer>
        </m-layout>
      </m-layout>`})}),g=a=>Math.round(a.getBoundingClientRect().width),l={name:"Sider sits beside header, content and footer",...y(),play:async({canvasElement:a})=>{const e=n(a);await t(getComputedStyle(e.getByTestId("outer")).flexDirection).toBe("row"),await t(getComputedStyle(e.getByTestId("inner")).flexDirection).toBe("column");const o=e.getByTestId("sider").getBoundingClientRect(),w=e.getByText("Header").getBoundingClientRect(),b=e.getByText("Content").getBoundingClientRect(),U=e.getByText("Footer").getBoundingClientRect();await t(o.width).toBe(200),await t(w.left).toBeGreaterThanOrEqual(o.right),await t(w.bottom).toBeLessThanOrEqual(b.top),await t(b.bottom).toBeLessThanOrEqual(U.top),await t(e.getByTestId("sider")).toHaveClass("ant-layout-sider-dark")}},d={name:"theme=light changes the sider colour scheme",...y('theme="light"'),play:async({canvasElement:a})=>{await t(n(a).getByTestId("sider")).toHaveClass("ant-layout-sider-light")}},c={name:"Trigger collapses and expands the sider",...y('collapsible :collapsed-width="50" @collapse="onCollapse"'),play:async({canvasElement:a})=>{const e=n(a).getByTestId("sider"),o=()=>e.querySelector(".ant-layout-sider-trigger");await t(g(e)).toBe(200),await m.click(o()),await h(()=>t(g(e)).toBe(50)),await t(e).toHaveClass("ant-layout-sider-collapsed"),await m.click(o()),await h(()=>t(g(e)).toBe(200)),await t(e).not.toHaveClass("ant-layout-sider-collapsed")}},p={name:"collapse event carries the new state",parameters:{controls:{disable:!0}},render:()=>({setup:()=>({state:z("expanded")}),template:`
      <div>
        <m-layout style="min-height: 120px">
          <m-layout-sider collapsible data-testid="sider" @collapse="(c) => (state = c ? 'collapsed' : 'expanded')"><div>Sider</div></m-layout-sider>
          <m-layout><m-layout-content>Content</m-layout-content></m-layout>
        </m-layout>
        <p><small>state: <b data-testid="state">{{ state }}</b></small></p>
      </div>`}),play:async({canvasElement:a})=>{const e=n(a);await t(e.getByTestId("state")).toHaveTextContent("expanded"),await m.click(e.getByTestId("sider").querySelector(".ant-layout-sider-trigger")),await h(()=>t(e.getByTestId("state")).toHaveTextContent("collapsed")),await m.click(e.getByTestId("sider").querySelector(".ant-layout-sider-trigger")),await h(()=>t(e.getByTestId("state")).toHaveTextContent("expanded"))}},u={name:"Without collapsible there is no trigger",...y(),play:async({canvasElement:a})=>{await t(n(a).getByTestId("sider").querySelector(".ant-layout-sider-trigger")).toBeNull()}},ee=["WithSider","AllVariants","CollapsibleSider","SiderBesideTheContent","ThemeLight","TriggerCollapsesTheSider","CollapseEventCarriesTheState","NotCollapsibleHasNoTrigger"];var f,v,x;r.parameters={...r.parameters,docs:{...(f=r.parameters)==null?void 0:f.docs,source:{originalSource:"{}",...(x=(v=r.parameters)==null?void 0:v.docs)==null?void 0:x.source}}};var B,T,C;s.parameters={...s.parameters,docs:{...(B=s.parameters)==null?void 0:B.docs,source:{originalSource:`{
  name: 'All variants',
  parameters: {
    controls: {
      disable: true
    }
  },
  render: () => ({
    setup: () => ({
      cases: [{
        label: 'theme=dark',
        props: {
          theme: 'dark'
        }
      }, {
        label: 'theme=light',
        props: {
          theme: 'light'
        }
      }, {
        label: 'collapsible',
        props: {
          theme: 'dark',
          collapsible: true
        }
      }, {
        label: 'collapsible, reverse-arrow',
        props: {
          theme: 'light',
          collapsible: true,
          reverseArrow: true
        }
      }, {
        label: ':trigger=null + :collapsed + :collapsed-width=54: the product navbar, its own button toggles it',
        props: {
          theme: 'dark',
          collapsible: true,
          trigger: null,
          collapsed: true,
          collapsedWidth: 54
        }
      }]
    }),
    template: \`
      <sb-variants title="MLayoutSider" column>
        <sb-cell v-for="c in cases" :key="c.label" :label="c.label">
          <m-layout style="min-height: 200px">
            <m-layout-sider v-bind="c.props" :width="160"><div :style="{ padding: '12px', color: c.props.theme === 'dark' ? '#fff' : 'inherit' }">Sider</div></m-layout-sider>
            <m-layout>
              <m-layout-header>Header</m-layout-header>
              <m-layout-content style="padding: 16px">Content</m-layout-content>
              <m-layout-footer>Footer</m-layout-footer>
            </m-layout>
          </m-layout>
        </sb-cell>
      </sb-variants>\`
  })
}`,...(C=(T=s.parameters)==null?void 0:T.docs)==null?void 0:C.source}}};var S,k,L;i.parameters={...i.parameters,docs:{...(S=i.parameters)==null?void 0:S.docs,source:{originalSource:`{
  args: {
    collapsible: true
  }
}`,...(L=(k=i.parameters)==null?void 0:k.docs)==null?void 0:L.source}}};var E,I,H;l.parameters={...l.parameters,docs:{...(E=l.parameters)==null?void 0:E.docs,source:{originalSource:`{
  name: 'Sider sits beside header, content and footer',
  ...frame(),
  play: async ({
    canvasElement
  }) => {
    const c = within(canvasElement);
    await expect(getComputedStyle(c.getByTestId('outer')).flexDirection).toBe('row');
    await expect(getComputedStyle(c.getByTestId('inner')).flexDirection).toBe('column');
    const sider = c.getByTestId('sider').getBoundingClientRect();
    const header = c.getByText('Header').getBoundingClientRect();
    const content = c.getByText('Content').getBoundingClientRect();
    const footer = c.getByText('Footer').getBoundingClientRect();
    await expect(sider.width).toBe(200);
    await expect(header.left).toBeGreaterThanOrEqual(sider.right);
    await expect(header.bottom).toBeLessThanOrEqual(content.top);
    await expect(content.bottom).toBeLessThanOrEqual(footer.top);
    await expect(c.getByTestId('sider')).toHaveClass('ant-layout-sider-dark');
  }
}`,...(H=(I=l.parameters)==null?void 0:I.docs)==null?void 0:H.source}}};var M,_,q;d.parameters={...d.parameters,docs:{...(M=d.parameters)==null?void 0:M.docs,source:{originalSource:`{
  name: 'theme=light changes the sider colour scheme',
  ...frame('theme="light"'),
  play: async ({
    canvasElement
  }) => {
    await expect(within(canvasElement).getByTestId('sider')).toHaveClass('ant-layout-sider-light');
  }
}`,...(q=(_=d.parameters)==null?void 0:_.docs)==null?void 0:q.source}}};var F,W,A;c.parameters={...c.parameters,docs:{...(F=c.parameters)==null?void 0:F.docs,source:{originalSource:`{
  name: 'Trigger collapses and expands the sider',
  ...frame('collapsible :collapsed-width="50" @collapse="onCollapse"'),
  play: async ({
    canvasElement
  }) => {
    const sider = within(canvasElement).getByTestId('sider');
    const trigger = () => sider.querySelector('.ant-layout-sider-trigger');
    await expect(siderWidth(sider)).toBe(200);
    await userEvent.click(trigger());
    await waitFor(() => expect(siderWidth(sider)).toBe(50));
    await expect(sider).toHaveClass('ant-layout-sider-collapsed');
    await userEvent.click(trigger());
    await waitFor(() => expect(siderWidth(sider)).toBe(200));
    await expect(sider).not.toHaveClass('ant-layout-sider-collapsed');
  }
}`,...(A=(W=c.parameters)==null?void 0:W.docs)==null?void 0:A.source}}};var O,R,D;p.parameters={...p.parameters,docs:{...(O=p.parameters)==null?void 0:O.docs,source:{originalSource:`{
  name: 'collapse event carries the new state',
  parameters: {
    controls: {
      disable: true
    }
  },
  render: () => ({
    setup: () => ({
      state: ref('expanded')
    }),
    template: \`
      <div>
        <m-layout style="min-height: 120px">
          <m-layout-sider collapsible data-testid="sider" @collapse="(c) => (state = c ? 'collapsed' : 'expanded')"><div>Sider</div></m-layout-sider>
          <m-layout><m-layout-content>Content</m-layout-content></m-layout>
        </m-layout>
        <p><small>state: <b data-testid="state">{{ state }}</b></small></p>
      </div>\`
  }),
  play: async ({
    canvasElement
  }) => {
    const c = within(canvasElement);
    await expect(c.getByTestId('state')).toHaveTextContent('expanded');
    await userEvent.click(c.getByTestId('sider').querySelector('.ant-layout-sider-trigger'));
    await waitFor(() => expect(c.getByTestId('state')).toHaveTextContent('collapsed'));
    await userEvent.click(c.getByTestId('sider').querySelector('.ant-layout-sider-trigger'));
    await waitFor(() => expect(c.getByTestId('state')).toHaveTextContent('expanded'));
  }
}`,...(D=(R=p.parameters)==null?void 0:R.docs)==null?void 0:D.source}}};var N,$,G;u.parameters={...u.parameters,docs:{...(N=u.parameters)==null?void 0:N.docs,source:{originalSource:`{
  name: 'Without collapsible there is no trigger',
  ...frame(),
  play: async ({
    canvasElement
  }) => {
    await expect(within(canvasElement).getByTestId('sider').querySelector('.ant-layout-sider-trigger')).toBeNull();
  }
}`,...(G=($=u.parameters)==null?void 0:$.docs)==null?void 0:G.source}}};export{s as AllVariants,p as CollapseEventCarriesTheState,i as CollapsibleSider,u as NotCollapsibleHasNoTrigger,l as SiderBesideTheContent,d as ThemeLight,c as TriggerCollapsesTheSider,r as WithSider,ee as __namedExportsOrder,Z as default};
