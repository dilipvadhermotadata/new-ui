import{aj as Y,ak as J,r as Q}from"./iframe-B4WXaHM8.js";import"./preload-helper-C1FmrZbK.js";const{expect:a,userEvent:l,waitFor:t,within:X}=__STORYBOOK_MODULE_TEST__,ae={title:"Data Display/Collapse",component:J,subcomponents:{MCollapsePanel:Y},tags:["autodocs"],parameters:{docs:{description:{component:`A list of panels, each with a header that the user clicks to show or hide its content. Use MCollapse with one MCollapsePanel per section.

It does not float over the page and does not move the user to another view. A tooltip-sized hint is MTooltip; content shown on top of the page is MPopover, MModal or MDrawer.

**Behaviour**
- Starts with every panel closed unless \`defaultActiveKey\` names an open one.
- Clicking a header opens that panel; clicking it again closes it.
- It is an accordion by default: opening a panel closes the one that was open.
- With \`:accordion="false"\` several panels stay open at once.
- A panel with \`collapsible="disabled"\` cannot be opened by clicking its header.

**Rules**
- Use it to shorten a long settings or detail page into sections. Give each panel a short, unique \`header\`.
- Keep the default accordion when the user compares one section at a time; set \`:accordion="false"\` when sections are read together.
- Use \`collapsible="disabled"\` for a section the user cannot reach yet, not to hide it.
- A panel that has been opened keeps its content on the page when closed; set \`destroy-inactive-panel\` to remove it instead.`}}},argTypes:{accordion:{description:"Only one panel can be open at a time. Set false to allow several. Default: true."},bordered:{description:"Draws a border and background around the panels. Default: true."},destroyInactivePanel:{description:"Removes the content of a closed panel from the page instead of keeping it hidden. Default: false."},defaultActiveKey:{description:"Key of the panel (or array of keys) that is open at first. Default: none open."},header:{description:"MCollapsePanel: text of the clickable header."},collapsible:{description:'MCollapsePanel: set to "disabled" so the header cannot be clicked. Default: clickable.'},forceRender:{description:"MCollapsePanel: renders the content even before the panel is first opened. Default: false."},showArrow:{description:"MCollapsePanel: shows the expand arrow in the header. Default: true."}},args:{accordion:!0,bordered:!0,destroyInactivePanel:!1,defaultActiveKey:"General"},render:e=>({setup:()=>({args:e}),template:`
      <m-collapse v-bind="args">
        <m-collapse-panel key="General" header="General">General settings content.</m-collapse-panel>
        <m-collapse-panel key="Notifications" header="Notifications">Notification settings content.</m-collapse-panel>
        <m-collapse-panel key="Security" header="Security">Security settings content.</m-collapse-panel>
        <m-collapse-panel key="Disabled" header="Disabled" collapsible="disabled">Not reachable.</m-collapse-panel>
      </m-collapse>`})},r={},p={name:"All variants",parameters:{controls:{disable:!0}},render:()=>({setup:()=>({cases:[{label:"bordered (default)",props:{}},{label:":bordered=false",props:{bordered:!1}},{label:"ghost",props:{ghost:!0}},{label:"expand-icon-position=end",props:{bordered:!1,expandIconPosition:"end"}},{label:"expand-icon-position=start",props:{bordered:!1,expandIconPosition:"start"}},{label:"multiple open",props:{accordion:!1,defaultActiveKey:["General","Security"]}}],active:Q(["General"])}),template:`
      <div>
        <sb-variants title="Style">
          <sb-cell v-for="c in cases" :key="c.label" :label="c.label" width="320px">
            <m-collapse default-active-key="General" v-bind="c.props">
              <m-collapse-panel key="General" header="General">General settings content.</m-collapse-panel>
              <m-collapse-panel key="Security" header="Security">Security settings content.</m-collapse-panel>
            </m-collapse>
          </sb-cell>
        </sb-variants>
        <sb-variants title="Product styles" note="class on MCollapse, with how many templates use it">
          <sb-cell v-for="c in [
            { label: 'collapse-menu ×16', cls: 'collapse-menu' },
            { label: 'collapse-menu grey-header ×7', cls: 'collapse-menu grey-header' },
            { label: 'size-large ×8: no global CSS, looks like grey-header', cls: 'size-large collapse-menu grey-header' },
            { label: 'sidebar-v2-panel-collapse ×16', cls: 'sidebar-v2-panel-collapse', end: true },
          ]" :key="c.label" :label="c.label" width="320px">
            <m-collapse :bordered="false" :class="c.cls" default-active-key="General" :expand-icon-position="c.end ? 'end' : undefined">
              <m-collapse-panel key="General" header="General">General settings content.</m-collapse-panel>
              <m-collapse-panel key="Security" header="Security">Security settings content.</m-collapse-panel>
            </m-collapse>
          </sb-cell>
        </sb-variants>
        <sb-variants title="Panels">
          <sb-cell label="#extra" width="320px">
            <m-collapse><m-collapse-panel header="General"><template #extra><m-icon name="cog" /></template>Content.</m-collapse-panel></m-collapse>
          </sb-cell>
          <sb-cell label=":show-arrow=false" width="320px">
            <m-collapse><m-collapse-panel header="General" :show-arrow="false">Content.</m-collapse-panel></m-collapse>
          </sb-cell>
          <sb-cell label="collapsible=disabled" width="320px">
            <m-collapse><m-collapse-panel header="General" collapsible="disabled">Content.</m-collapse-panel></m-collapse>
          </sb-cell>
          <sb-cell label="#header ×74, the product's usual header" width="320px">
            <m-collapse :bordered="false">
              <m-collapse-panel key="general">
                <template #header><span class="inline-flex items-center gap-1.5"><m-icon name="cog" size="sm" />General</span></template>
                Content.
              </m-collapse-panel>
            </m-collapse>
          </sb-cell>
          <sb-cell label="stable-key ×31: no visible effect, not an MCollapsePanel prop" width="320px">
            <m-collapse><m-collapse-panel key="general" stable-key="general" header="General">Content.</m-collapse-panel></m-collapse>
          </sb-cell>
        </sb-variants>
        <sb-variants title="MCollapse usage">
          <sb-cell label="v-model:activeKey ×11, :active-key ×21" width="320px">
            <m-collapse v-model:activeKey="active" :accordion="false">
              <m-collapse-panel key="General" header="General">General settings content.</m-collapse-panel>
              <m-collapse-panel key="Security" header="Security">Security settings content.</m-collapse-panel>
            </m-collapse>
          </sb-cell>
          <sb-cell label="#expandIcon ×5" width="320px">
            <m-collapse default-active-key="General">
              <template #expandIcon="{ isActive }"><m-icon :name="isActive ? 'minus-square' : 'plus-square'" size="sm" /></template>
              <m-collapse-panel key="General" header="General">General settings content.</m-collapse-panel>
              <m-collapse-panel key="Security" header="Security">Security settings content.</m-collapse-panel>
            </m-collapse>
          </sb-cell>
        </sb-variants>
      </div>`})},i={args:{accordion:!1,defaultActiveKey:["General","Security"]}},d={args:{bordered:!1}},m={render:e=>({setup:()=>({args:e}),template:`
      <m-collapse v-bind="args">
        <m-collapse-panel header="General">
          <template #extra><m-icon name="cog" /></template>
          Panel with an extra slot.
        </m-collapse-panel>
      </m-collapse>`})},c=(e="")=>({parameters:{controls:{disable:!0}},render:()=>({template:`<m-collapse ${e}>
      <m-collapse-panel key="general" header="General">General settings content.</m-collapse-panel>
      <m-collapse-panel key="alerts" header="Notifications">Notification settings content.</m-collapse-panel>
      <m-collapse-panel key="locked" header="Disabled" collapsible="disabled">Not reachable.</m-collapse-panel>
    </m-collapse>`})}),n=(e,o)=>[...e.querySelectorAll(".ant-collapse-header")].find(j=>j.textContent.includes(o)),s=e=>[...e.querySelectorAll(".ant-collapse-item-active")].map(o=>o.querySelector(".ant-collapse-header").textContent.trim()),b={name:"Starts closed",...c(),play:async({canvasElement:e})=>{await a(s(e)).toHaveLength(0)}},u={name:"Clicking a header opens it, again closes it",...c(),play:async({canvasElement:e})=>{await l.click(n(e,"General")),await t(()=>a(s(e)).toEqual(["General"])),await t(()=>a(X(e).getByText("General settings content.")).toBeVisible()),await l.click(n(e,"General")),await t(()=>a(s(e)).toHaveLength(0))}},h={name:"Accordion keeps one panel open",...c(),play:async({canvasElement:e})=>{await l.click(n(e,"General")),await t(()=>a(s(e)).toEqual(["General"])),await l.click(n(e,"Notifications")),await t(()=>a(s(e)).toEqual(["Notifications"]))}},y={name:"Without accordion several stay open",...c(':accordion="false"'),play:async({canvasElement:e})=>{await l.click(n(e,"General")),await l.click(n(e,"Notifications")),await t(()=>a(s(e)).toHaveLength(2))}},v={name:"A disabled panel stays closed",...c(),play:async({canvasElement:e})=>{await l.click(n(e,"Disabled")),await new Promise(o=>setTimeout(o,300)),await a(s(e)).toHaveLength(0)}},le=["Accordion","AllVariants","Multiple","Borderless","WithExtra","StartsClosed","ClickingAHeaderOpensAndClosesIt","AccordionKeepsOneOpen","NotAccordionKeepsManyOpen","DisabledPanelStaysClosed"];var g,f,w;r.parameters={...r.parameters,docs:{...(g=r.parameters)==null?void 0:g.docs,source:{originalSource:"{}",...(w=(f=r.parameters)==null?void 0:f.docs)==null?void 0:w.source}}};var k,x,G;p.parameters={...p.parameters,docs:{...(k=p.parameters)==null?void 0:k.docs,source:{originalSource:`{
  name: 'All variants',
  parameters: {
    controls: {
      disable: true
    }
  },
  render: () => ({
    setup: () => ({
      cases: [{
        label: 'bordered (default)',
        props: {}
      }, {
        label: ':bordered=false',
        props: {
          bordered: false
        }
      }, {
        label: 'ghost',
        props: {
          ghost: true
        }
      }, {
        label: 'expand-icon-position=end',
        props: {
          bordered: false,
          expandIconPosition: 'end'
        }
      }, {
        label: 'expand-icon-position=start',
        props: {
          bordered: false,
          expandIconPosition: 'start'
        }
      }, {
        label: 'multiple open',
        props: {
          accordion: false,
          defaultActiveKey: ['General', 'Security']
        }
      }],
      active: ref(['General'])
    }),
    template: \`
      <div>
        <sb-variants title="Style">
          <sb-cell v-for="c in cases" :key="c.label" :label="c.label" width="320px">
            <m-collapse default-active-key="General" v-bind="c.props">
              <m-collapse-panel key="General" header="General">General settings content.</m-collapse-panel>
              <m-collapse-panel key="Security" header="Security">Security settings content.</m-collapse-panel>
            </m-collapse>
          </sb-cell>
        </sb-variants>
        <sb-variants title="Product styles" note="class on MCollapse, with how many templates use it">
          <sb-cell v-for="c in [
            { label: 'collapse-menu ×16', cls: 'collapse-menu' },
            { label: 'collapse-menu grey-header ×7', cls: 'collapse-menu grey-header' },
            { label: 'size-large ×8: no global CSS, looks like grey-header', cls: 'size-large collapse-menu grey-header' },
            { label: 'sidebar-v2-panel-collapse ×16', cls: 'sidebar-v2-panel-collapse', end: true },
          ]" :key="c.label" :label="c.label" width="320px">
            <m-collapse :bordered="false" :class="c.cls" default-active-key="General" :expand-icon-position="c.end ? 'end' : undefined">
              <m-collapse-panel key="General" header="General">General settings content.</m-collapse-panel>
              <m-collapse-panel key="Security" header="Security">Security settings content.</m-collapse-panel>
            </m-collapse>
          </sb-cell>
        </sb-variants>
        <sb-variants title="Panels">
          <sb-cell label="#extra" width="320px">
            <m-collapse><m-collapse-panel header="General"><template #extra><m-icon name="cog" /></template>Content.</m-collapse-panel></m-collapse>
          </sb-cell>
          <sb-cell label=":show-arrow=false" width="320px">
            <m-collapse><m-collapse-panel header="General" :show-arrow="false">Content.</m-collapse-panel></m-collapse>
          </sb-cell>
          <sb-cell label="collapsible=disabled" width="320px">
            <m-collapse><m-collapse-panel header="General" collapsible="disabled">Content.</m-collapse-panel></m-collapse>
          </sb-cell>
          <sb-cell label="#header ×74, the product's usual header" width="320px">
            <m-collapse :bordered="false">
              <m-collapse-panel key="general">
                <template #header><span class="inline-flex items-center gap-1.5"><m-icon name="cog" size="sm" />General</span></template>
                Content.
              </m-collapse-panel>
            </m-collapse>
          </sb-cell>
          <sb-cell label="stable-key ×31: no visible effect, not an MCollapsePanel prop" width="320px">
            <m-collapse><m-collapse-panel key="general" stable-key="general" header="General">Content.</m-collapse-panel></m-collapse>
          </sb-cell>
        </sb-variants>
        <sb-variants title="MCollapse usage">
          <sb-cell label="v-model:activeKey ×11, :active-key ×21" width="320px">
            <m-collapse v-model:activeKey="active" :accordion="false">
              <m-collapse-panel key="General" header="General">General settings content.</m-collapse-panel>
              <m-collapse-panel key="Security" header="Security">Security settings content.</m-collapse-panel>
            </m-collapse>
          </sb-cell>
          <sb-cell label="#expandIcon ×5" width="320px">
            <m-collapse default-active-key="General">
              <template #expandIcon="{ isActive }"><m-icon :name="isActive ? 'minus-square' : 'plus-square'" size="sm" /></template>
              <m-collapse-panel key="General" header="General">General settings content.</m-collapse-panel>
              <m-collapse-panel key="Security" header="Security">Security settings content.</m-collapse-panel>
            </m-collapse>
          </sb-cell>
        </sb-variants>
      </div>\`
  })
}`,...(G=(x=p.parameters)==null?void 0:x.docs)==null?void 0:G.source}}};var S,C,A;i.parameters={...i.parameters,docs:{...(S=i.parameters)==null?void 0:S.docs,source:{originalSource:`{
  args: {
    accordion: false,
    defaultActiveKey: ['General', 'Security']
  }
}`,...(A=(C=i.parameters)==null?void 0:C.docs)==null?void 0:A.source}}};var E,D,P;d.parameters={...d.parameters,docs:{...(E=d.parameters)==null?void 0:E.docs,source:{originalSource:`{
  args: {
    bordered: false
  }
}`,...(P=(D=d.parameters)==null?void 0:D.docs)==null?void 0:P.source}}};var M,K,N;m.parameters={...m.parameters,docs:{...(M=m.parameters)==null?void 0:M.docs,source:{originalSource:`{
  render: args => ({
    setup: () => ({
      args
    }),
    template: \`
      <m-collapse v-bind="args">
        <m-collapse-panel header="General">
          <template #extra><m-icon name="cog" /></template>
          Panel with an extra slot.
        </m-collapse-panel>
      </m-collapse>\`
  })
}`,...(N=(K=m.parameters)==null?void 0:K.docs)==null?void 0:N.source}}};var q,I,O;b.parameters={...b.parameters,docs:{...(q=b.parameters)==null?void 0:q.docs,source:{originalSource:`{
  name: 'Starts closed',
  ...panels(),
  play: async ({
    canvasElement
  }) => {
    await expect(open(canvasElement)).toHaveLength(0);
  }
}`,...(O=(I=b.parameters)==null?void 0:I.docs)==null?void 0:O.source}}};var _,H,z;u.parameters={...u.parameters,docs:{...(_=u.parameters)==null?void 0:_.docs,source:{originalSource:`{
  name: 'Clicking a header opens it, again closes it',
  ...panels(),
  play: async ({
    canvasElement
  }) => {
    await userEvent.click(header(canvasElement, 'General'));
    await waitFor(() => expect(open(canvasElement)).toEqual(['General']));
    await waitFor(() => expect(within(canvasElement).getByText('General settings content.')).toBeVisible());
    await userEvent.click(header(canvasElement, 'General'));
    await waitFor(() => expect(open(canvasElement)).toHaveLength(0));
  }
}`,...(z=(H=u.parameters)==null?void 0:H.docs)==null?void 0:z.source}}};var L,T,B;h.parameters={...h.parameters,docs:{...(L=h.parameters)==null?void 0:L.docs,source:{originalSource:`{
  name: 'Accordion keeps one panel open',
  ...panels(),
  play: async ({
    canvasElement
  }) => {
    await userEvent.click(header(canvasElement, 'General'));
    await waitFor(() => expect(open(canvasElement)).toEqual(['General']));
    await userEvent.click(header(canvasElement, 'Notifications'));
    await waitFor(() => expect(open(canvasElement)).toEqual(['Notifications']));
  }
}`,...(B=(T=h.parameters)==null?void 0:T.docs)==null?void 0:B.source}}};var F,W,R;y.parameters={...y.parameters,docs:{...(F=y.parameters)==null?void 0:F.docs,source:{originalSource:`{
  name: 'Without accordion several stay open',
  ...panels(':accordion="false"'),
  play: async ({
    canvasElement
  }) => {
    await userEvent.click(header(canvasElement, 'General'));
    await userEvent.click(header(canvasElement, 'Notifications'));
    await waitFor(() => expect(open(canvasElement)).toHaveLength(2));
  }
}`,...(R=(W=y.parameters)==null?void 0:W.docs)==null?void 0:R.source}}};var U,V,$;v.parameters={...v.parameters,docs:{...(U=v.parameters)==null?void 0:U.docs,source:{originalSource:`{
  name: 'A disabled panel stays closed',
  ...panels(),
  play: async ({
    canvasElement
  }) => {
    await userEvent.click(header(canvasElement, 'Disabled'));
    await new Promise(r => setTimeout(r, 300));
    await expect(open(canvasElement)).toHaveLength(0);
  }
}`,...($=(V=v.parameters)==null?void 0:V.docs)==null?void 0:$.source}}};export{r as Accordion,h as AccordionKeepsOneOpen,p as AllVariants,d as Borderless,u as ClickingAHeaderOpensAndClosesIt,v as DisabledPanelStaysClosed,i as Multiple,y as NotAccordionKeepsManyOpen,b as StartsClosed,m as WithExtra,le as __namedExportsOrder,ae as default};
