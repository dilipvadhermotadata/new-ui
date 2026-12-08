import{af as H}from"./iframe-B4WXaHM8.js";import"./preload-helper-C1FmrZbK.js";const{expect:e,waitFor:K,within:W}=__STORYBOOK_MODULE_TEST__,j="display: inline-block; width: 42px; height: 42px; border-radius: 4px; background: #dee5ed",V={title:"Data Display/Badge",component:H,tags:["autodocs"],parameters:{docs:{description:{component:"A small count, dot or status marker attached to another element (a bell, an avatar, a menu item) or shown on its own next to text.\n\nIt does not hold or format the data behind the number, and it is not a label or chip. A removable or clickable label is Tag.\n\n**Behaviour**\n- Static output: no events and no state. The props decide what is drawn.\n- `count` draws the number in a corner of the slot content. Above `overflow-count` (default 99) it draws `99+`.\n- A count of 0 draws nothing and only renders the slot, unless `show-zero` is set.\n- `dot` draws a small dot instead of a number. `status` with `text` draws a coloured dot beside the text and needs no slot content.\n- Extra attributes such as `color` are forwarded to Ant's badge.\n\n**Rules**\n- Use a count for things the user can act on (unread, pending). Use a dot when the number does not matter.\n- Do not show a zero count. Leave `show-zero` off unless zero is the information.\n- Use `status` for state next to a name or row, not for a count.\n- Keep counts short. Set `overflow-count` to the largest number that still fits."}}},argTypes:{count:{control:"text",description:"Number or text shown in the badge. 0 hides the badge unless `showZero` is set."},dot:{description:"Show a small dot instead of a number. Default false."},offset:{control:"object",description:"Moves the badge from its corner as `[x, y]` pixels, for example `[-6, 6]`."},overflowCount:{description:"Largest number shown as is. A bigger count shows as `<value>+`. Default 99."},showZero:{description:"Show the badge when the count is 0. Default false."},status:{control:"select",options:[void 0,"success","processing","default","error","warning"],description:"Draws a coloured status dot beside `text` instead of a count."},text:{control:"text",description:"Label shown beside the status dot. Setting it also makes the badge render."},numberStyle:{control:"object",description:"Inline style object applied to the number bubble."},title:{control:"text",description:"Tooltip text of the number. Defaults to the count."}},args:{count:5,dot:!1,overflowCount:99,showZero:!1},render:t=>({setup:()=>({args:t,box:j}),template:'<m-badge v-bind="args"><span :style="box" /></m-badge>'})},r={},l={name:"All variants",parameters:{controls:{disable:!0}},render:()=>({setup:()=>({box:j,statuses:["success","processing","default","error","warning"]}),template:`
      <div>
        <sb-variants title="count">
          <sb-cell label="5"><m-badge :count="5"><span :style="box" /></m-badge></sb-cell>
          <sb-cell label="120, overflow 99"><m-badge :count="120"><span :style="box" /></m-badge></sb-cell>
          <sb-cell label="120, overflow 10"><m-badge :count="120" :overflow-count="10"><span :style="box" /></m-badge></sb-cell>
          <sb-cell label="0, show-zero"><m-badge :count="0" show-zero><span :style="box" /></m-badge></sb-cell>
          <sb-cell label="standalone"><m-badge :count="25" /></sb-cell>
        </sb-variants>
        <sb-variants title="dot">
          <sb-cell label="dot"><m-badge dot><span :style="box" /></m-badge></sb-cell>
          <sb-cell label="offset [-6, 6]"><m-badge :count="5" :offset="[-6, 6]"><span :style="box" /></m-badge></sb-cell>
          <sb-cell label="color #108ee9"><m-badge :count="5" color="#108ee9"><span :style="box" /></m-badge></sb-cell>
        </sb-variants>
        <sb-variants title="status">
          <sb-cell v-for="s in statuses" :key="s" :label="s"><m-badge :status="s" :text="s" /></sb-cell>
        </sb-variants>
      </div>`})},d={args:{count:120}},c={args:{count:0,showZero:!0},parameters:{docs:{description:{story:"With `showZero: false` a zero count renders the slot only."}}}},i={args:{count:void 0,dot:!0}},u={render:()=>({template:`
      <div style="display: flex; flex-direction: column; gap: 8px">
        <m-badge status="success" text="Success" />
        <m-badge status="processing" text="Processing" />
        <m-badge status="default" text="Default" />
        <m-badge status="error" text="Error" />
        <m-badge status="warning" text="Warning" />
      </div>`})},n='<span class="box" style="display: inline-block; width: 42px; height: 42px; background: #dee5ed" />',b={name:"Behaviour: a count over overflow-count shows 99+",parameters:{controls:{disable:!0}},render:()=>({template:`
      <div style="display: flex; gap: 24px">
        <m-badge :count="120">${n}</m-badge>
        <m-badge :count="120" :overflow-count="10">${n}</m-badge>
        <m-badge :count="7">${n}</m-badge>
      </div>`}),play:async({canvasElement:t})=>{await K(()=>e(t.querySelectorAll(".ant-scroll-number").length).toBe(3));const[s,o,a]=t.querySelectorAll(".ant-scroll-number");e(s.textContent).toBe("99+"),e(o.textContent).toBe("10+"),e(a.getAttribute("title")).toBe("7"),e(a.textContent).not.toContain("+")}},m={name:"Behaviour: zero is hidden unless show-zero is set",parameters:{controls:{disable:!0}},render:()=>({template:`
      <div style="display: flex; gap: 24px">
        <div data-testid="hidden"><m-badge :count="0">${n}</m-badge></div>
        <div data-testid="shown"><m-badge :count="0" show-zero>${n}</m-badge></div>
      </div>`}),play:async({canvasElement:t})=>{const s=W(t),o=await s.findByTestId("hidden"),a=await s.findByTestId("shown");e(o.querySelector(".box")).not.toBeNull(),e(o.querySelector(".ant-scroll-number")).toBeNull(),e(a.querySelector(".ant-scroll-number").getAttribute("title")).toBe("0")}},p={name:"Behaviour: dot and status draw markers without a number",parameters:{controls:{disable:!0}},render:()=>({template:`
      <div style="display: flex; gap: 24px; align-items: center">
        <div data-testid="dot"><m-badge dot>${n}</m-badge></div>
        <div data-testid="status"><m-badge status="error" text="Failed" /></div>
      </div>`}),play:async({canvasElement:t})=>{const s=W(t),o=await s.findByTestId("dot");e(o.querySelector(".ant-scroll-number.ant-badge-dot")).not.toBeNull();const a=await s.findByTestId("status");e(a.querySelector(".ant-badge-status-error")).not.toBeNull(),e(a.textContent).toContain("Failed")}},Y=["Count","AllVariants","Overflow","Zero","Dot","Status","OverflowShowsPlus","ZeroHidden","DotAndStatus"];var g,h,v;r.parameters={...r.parameters,docs:{...(g=r.parameters)==null?void 0:g.docs,source:{originalSource:"{}",...(v=(h=r.parameters)==null?void 0:h.docs)==null?void 0:v.source}}};var x,w,f;l.parameters={...l.parameters,docs:{...(x=l.parameters)==null?void 0:x.docs,source:{originalSource:`{
  name: 'All variants',
  parameters: {
    controls: {
      disable: true
    }
  },
  render: () => ({
    setup: () => ({
      box,
      statuses: ['success', 'processing', 'default', 'error', 'warning']
    }),
    template: \`
      <div>
        <sb-variants title="count">
          <sb-cell label="5"><m-badge :count="5"><span :style="box" /></m-badge></sb-cell>
          <sb-cell label="120, overflow 99"><m-badge :count="120"><span :style="box" /></m-badge></sb-cell>
          <sb-cell label="120, overflow 10"><m-badge :count="120" :overflow-count="10"><span :style="box" /></m-badge></sb-cell>
          <sb-cell label="0, show-zero"><m-badge :count="0" show-zero><span :style="box" /></m-badge></sb-cell>
          <sb-cell label="standalone"><m-badge :count="25" /></sb-cell>
        </sb-variants>
        <sb-variants title="dot">
          <sb-cell label="dot"><m-badge dot><span :style="box" /></m-badge></sb-cell>
          <sb-cell label="offset [-6, 6]"><m-badge :count="5" :offset="[-6, 6]"><span :style="box" /></m-badge></sb-cell>
          <sb-cell label="color #108ee9"><m-badge :count="5" color="#108ee9"><span :style="box" /></m-badge></sb-cell>
        </sb-variants>
        <sb-variants title="status">
          <sb-cell v-for="s in statuses" :key="s" :label="s"><m-badge :status="s" :text="s" /></sb-cell>
        </sb-variants>
      </div>\`
  })
}`,...(f=(w=l.parameters)==null?void 0:w.docs)==null?void 0:f.source}}};var y,B,S;d.parameters={...d.parameters,docs:{...(y=d.parameters)==null?void 0:y.docs,source:{originalSource:`{
  args: {
    count: 120
  }
}`,...(S=(B=d.parameters)==null?void 0:B.docs)==null?void 0:S.source}}};var A,z,C;c.parameters={...c.parameters,docs:{...(A=c.parameters)==null?void 0:A.docs,source:{originalSource:`{
  args: {
    count: 0,
    showZero: true
  },
  parameters: {
    docs: {
      description: {
        story: 'With \`showZero: false\` a zero count renders the slot only.'
      }
    }
  }
}`,...(C=(z=c.parameters)==null?void 0:z.docs)==null?void 0:C.source}}};var D,T,q;i.parameters={...i.parameters,docs:{...(D=i.parameters)==null?void 0:D.docs,source:{originalSource:`{
  args: {
    count: undefined,
    dot: true
  }
}`,...(q=(T=i.parameters)==null?void 0:T.docs)==null?void 0:q.source}}};var E,$,k;u.parameters={...u.parameters,docs:{...(E=u.parameters)==null?void 0:E.docs,source:{originalSource:`{
  render: () => ({
    template: \`
      <div style="display: flex; flex-direction: column; gap: 8px">
        <m-badge status="success" text="Success" />
        <m-badge status="processing" text="Processing" />
        <m-badge status="default" text="Default" />
        <m-badge status="error" text="Error" />
        <m-badge status="warning" text="Warning" />
      </div>\`
  })
}`,...(k=($=u.parameters)==null?void 0:$.docs)==null?void 0:k.source}}};var Z,_,I;b.parameters={...b.parameters,docs:{...(Z=b.parameters)==null?void 0:Z.docs,source:{originalSource:`{
  name: 'Behaviour: a count over overflow-count shows 99+',
  parameters: {
    controls: {
      disable: true
    }
  },
  render: () => ({
    template: \`
      <div style="display: flex; gap: 24px">
        <m-badge :count="120">\${slotBox}</m-badge>
        <m-badge :count="120" :overflow-count="10">\${slotBox}</m-badge>
        <m-badge :count="7">\${slotBox}</m-badge>
      </div>\`
  }),
  play: async ({
    canvasElement
  }) => {
    await waitFor(() => expect(canvasElement.querySelectorAll('.ant-scroll-number').length).toBe(3));
    const [over, small, plain] = canvasElement.querySelectorAll('.ant-scroll-number');
    expect(over.textContent).toBe('99+');
    expect(small.textContent).toBe('10+');
    expect(plain.getAttribute('title')).toBe('7');
    expect(plain.textContent).not.toContain('+');
  }
}`,...(I=(_=b.parameters)==null?void 0:_.docs)==null?void 0:I.source}}};var N,O,F;m.parameters={...m.parameters,docs:{...(N=m.parameters)==null?void 0:N.docs,source:{originalSource:`{
  name: 'Behaviour: zero is hidden unless show-zero is set',
  parameters: {
    controls: {
      disable: true
    }
  },
  render: () => ({
    template: \`
      <div style="display: flex; gap: 24px">
        <div data-testid="hidden"><m-badge :count="0">\${slotBox}</m-badge></div>
        <div data-testid="shown"><m-badge :count="0" show-zero>\${slotBox}</m-badge></div>
      </div>\`
  }),
  play: async ({
    canvasElement
  }) => {
    const canvas = within(canvasElement);
    const hidden = await canvas.findByTestId('hidden');
    const shown = await canvas.findByTestId('shown');
    expect(hidden.querySelector('.box')).not.toBeNull();
    expect(hidden.querySelector('.ant-scroll-number')).toBeNull();
    expect(shown.querySelector('.ant-scroll-number').getAttribute('title')).toBe('0');
  }
}`,...(F=(O=m.parameters)==null?void 0:O.docs)==null?void 0:F.source}}};var L,P,U;p.parameters={...p.parameters,docs:{...(L=p.parameters)==null?void 0:L.docs,source:{originalSource:`{
  name: 'Behaviour: dot and status draw markers without a number',
  parameters: {
    controls: {
      disable: true
    }
  },
  render: () => ({
    template: \`
      <div style="display: flex; gap: 24px; align-items: center">
        <div data-testid="dot"><m-badge dot>\${slotBox}</m-badge></div>
        <div data-testid="status"><m-badge status="error" text="Failed" /></div>
      </div>\`
  }),
  play: async ({
    canvasElement
  }) => {
    const canvas = within(canvasElement);
    const dot = await canvas.findByTestId('dot');
    expect(dot.querySelector('.ant-scroll-number.ant-badge-dot')).not.toBeNull();
    const status = await canvas.findByTestId('status');
    expect(status.querySelector('.ant-badge-status-error')).not.toBeNull();
    expect(status.textContent).toContain('Failed');
  }
}`,...(U=(P=p.parameters)==null?void 0:P.docs)==null?void 0:U.source}}};export{l as AllVariants,r as Count,i as Dot,p as DotAndStatus,d as Overflow,b as OverflowShowsPlus,u as Status,c as Zero,m as ZeroHidden,Y as __namedExportsOrder,V as default};
