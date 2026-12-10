import{am as E,an as w}from"./iframe-B4WXaHM8.js";import"./preload-helper-C1FmrZbK.js";const{expect:a,within:A}=__STORYBOOK_MODULE_TEST__,C={title:"Data Display/Empty States",component:w,subcomponents:{MDataError:E},tags:["autodocs"],parameters:{docs:{description:{component:'Two small illustrated messages for a region that has nothing to show. **MNoData** (grey box) says a list or table is empty. **MDataError** (red box) says the data could not be loaded. The message text goes in the default slot.\n\nIt does not fetch data, retry, or decide which state applies; your code picks MNoData or MDataError. It has no button; to offer a retry put an action next to it. For a loading state use **Placeholder**.\n\n**Behaviour: static.** No events, no v-model.\n- The default slot is the message under the image. With no text the image shows alone.\n- `size` adds the class `ant-empty-<size>` (`default`, `small` or `normal`); the Ant empty styles use it to set spacing.\n- The image has alt text `No Data` or `Error Loading`.\n\n**Rules**\n- Use MNoData only after a successful load that returned nothing. Use MDataError only when the request failed.\n- Say what is missing or what failed in the slot text, in one short sentence ("No tickets found", "Failed to load tickets").\n- Use `small` inside cards, dropdowns and table cells, and `default` for a full page area.\n- Do not show either while data is still loading.'}}},argTypes:{size:{description:"Size class: `default`, `small` or `normal`. Adds class `ant-empty-<size>`. Default `default`.",control:"inline-radio",options:["default","small","normal"]}},args:{size:"default"}},s={render:e=>({setup:()=>({args:e}),template:'<m-no-data v-bind="args">No records found</m-no-data>'})},r={name:"All variants",parameters:{controls:{disable:!0}},render:()=>({setup:()=>({sizes:["default","small","normal"]}),template:`
      <div>
        <sb-variants title="MNoData size">
          <sb-cell v-for="s in sizes" :key="s" :label="s" width="240px"><m-no-data :size="s">No records found</m-no-data></sb-cell>
        </sb-variants>
        <sb-variants title="MDataError size">
          <sb-cell v-for="s in sizes" :key="s" :label="s" width="240px"><m-data-error :size="s">Failed to load data</m-data-error></sb-cell>
        </sb-variants>
      </div>`})},o={render:e=>({setup:()=>({args:e}),template:'<m-data-error v-bind="args">Failed to load data</m-data-error>'})},n={...s,args:{size:"small"}},l={name:"slot text is the message",parameters:{controls:{disable:!0}},render:()=>({template:"<div><m-no-data>No tickets found</m-no-data><m-data-error>Failed to load tickets</m-data-error></div>"}),play:async({canvasElement:e})=>{const t=A(e);a(t.getByText("No tickets found")).toBeTruthy(),a(t.getByText("Failed to load tickets")).toBeTruthy(),a(t.getByAltText("No Data")).toBeTruthy(),a(t.getByAltText("Error Loading")).toBeTruthy(),a(t.getByAltText("No Data").src).not.toBe(t.getByAltText("Error Loading").src)}},d={name:"size sets the ant-empty size class",parameters:{controls:{disable:!0}},render:()=>({template:`
      <div>
        <m-no-data id="a">A</m-no-data>
        <m-no-data id="b" size="small">B</m-no-data>
        <m-data-error id="c" size="normal">C</m-data-error>
      </div>`}),play:async({canvasElement:e})=>{a(e.querySelector("#a")).toHaveClass("ant-empty-default"),a(e.querySelector("#b")).toHaveClass("ant-empty-small"),a(e.querySelector("#c")).toHaveClass("ant-empty-normal")}},M=["NoData","AllVariants","DataError","Small","SlotTextIsShown","SizeChangesClass"];var i,c,m;s.parameters={...s.parameters,docs:{...(i=s.parameters)==null?void 0:i.docs,source:{originalSource:`{
  render: args => ({
    setup: () => ({
      args
    }),
    template: '<m-no-data v-bind="args">No records found</m-no-data>'
  })
}`,...(m=(c=s.parameters)==null?void 0:c.docs)==null?void 0:m.source}}};var p,u,y;r.parameters={...r.parameters,docs:{...(p=r.parameters)==null?void 0:p.docs,source:{originalSource:`{
  name: 'All variants',
  parameters: {
    controls: {
      disable: true
    }
  },
  render: () => ({
    setup: () => ({
      sizes: ['default', 'small', 'normal']
    }),
    template: \`
      <div>
        <sb-variants title="MNoData size">
          <sb-cell v-for="s in sizes" :key="s" :label="s" width="240px"><m-no-data :size="s">No records found</m-no-data></sb-cell>
        </sb-variants>
        <sb-variants title="MDataError size">
          <sb-cell v-for="s in sizes" :key="s" :label="s" width="240px"><m-data-error :size="s">Failed to load data</m-data-error></sb-cell>
        </sb-variants>
      </div>\`
  })
}`,...(y=(u=r.parameters)==null?void 0:u.docs)==null?void 0:y.source}}};var g,h,v;o.parameters={...o.parameters,docs:{...(g=o.parameters)==null?void 0:g.docs,source:{originalSource:`{
  render: args => ({
    setup: () => ({
      args
    }),
    template: '<m-data-error v-bind="args">Failed to load data</m-data-error>'
  })
}`,...(v=(h=o.parameters)==null?void 0:h.docs)==null?void 0:v.source}}};var b,f,x;n.parameters={...n.parameters,docs:{...(b=n.parameters)==null?void 0:b.docs,source:{originalSource:`{
  ...NoData,
  args: {
    size: 'small'
  }
}`,...(x=(f=n.parameters)==null?void 0:f.docs)==null?void 0:x.source}}};var z,T,D;l.parameters={...l.parameters,docs:{...(z=l.parameters)==null?void 0:z.docs,source:{originalSource:`{
  name: 'slot text is the message',
  parameters: {
    controls: {
      disable: true
    }
  },
  render: () => ({
    template: '<div><m-no-data>No tickets found</m-no-data><m-data-error>Failed to load tickets</m-data-error></div>'
  }),
  play: async ({
    canvasElement
  }) => {
    const canvas = within(canvasElement);
    expect(canvas.getByText('No tickets found')).toBeTruthy();
    expect(canvas.getByText('Failed to load tickets')).toBeTruthy();
    expect(canvas.getByAltText('No Data')).toBeTruthy();
    expect(canvas.getByAltText('Error Loading')).toBeTruthy();
    expect(canvas.getByAltText('No Data').src).not.toBe(canvas.getByAltText('Error Loading').src);
  }
}`,...(D=(T=l.parameters)==null?void 0:T.docs)==null?void 0:D.source}}};var B,S,N;d.parameters={...d.parameters,docs:{...(B=d.parameters)==null?void 0:B.docs,source:{originalSource:`{
  name: 'size sets the ant-empty size class',
  parameters: {
    controls: {
      disable: true
    }
  },
  render: () => ({
    template: \`
      <div>
        <m-no-data id="a">A</m-no-data>
        <m-no-data id="b" size="small">B</m-no-data>
        <m-data-error id="c" size="normal">C</m-data-error>
      </div>\`
  }),
  play: async ({
    canvasElement
  }) => {
    expect(canvasElement.querySelector('#a')).toHaveClass('ant-empty-default');
    expect(canvasElement.querySelector('#b')).toHaveClass('ant-empty-small');
    expect(canvasElement.querySelector('#c')).toHaveClass('ant-empty-normal');
  }
}`,...(N=(S=d.parameters)==null?void 0:S.docs)==null?void 0:N.source}}};export{r as AllVariants,o as DataError,s as NoData,d as SizeChangesClass,l as SlotTextIsShown,n as Small,M as __namedExportsOrder,C as default};
