import{ag as $,ah as K,ai as Y,r as H}from"./iframe-B4WXaHM8.js";import"./preload-helper-C1FmrZbK.js";const{expect:a,userEvent:Q,waitFor:u,within:h}=__STORYBOOK_MODULE_TEST__,ee={title:"Data Display/Card",component:Y,subcomponents:{MCardGrid:K,MCardMeta:$},tags:["autodocs"],parameters:{docs:{description:{component:'A bordered container that groups related content under an optional title, with slots for extra header content, a cover image and a footer action bar.\n\nIt does not open, close or collapse; it is always visible. A card that opens over the page is Modal, and one that slides in from the edge is Drawer. It is also not a list row; a set of similar rows is List.\n\n**Behaviour**\n- Static container: no events and no v-model. Put interactive content inside it.\n- `#header` is the title, `#extra` sits at the right of the header, `#cover` goes above the body, `#actions` is a footer bar. A slot that is not given draws nothing.\n- `loading` replaces the body with a skeleton until it is turned off.\n- `hoverable` lifts the card on pointer hover. `bordered=false` removes the border. `shadow` adds the `card-shadow` class.\n- `MCardMeta` (avatar, title, description) and `MCardGrid` (tiles inside a card) are the supported children.\n\n**Rules**\n- One card is one topic. Nest a card inside another only with `type="inner"`.\n- Use `#header` for the title and `#extra` for one secondary action, not for several.\n- Use `loading` while the data arrives instead of drawing an empty card.\n- Do not use `hoverable` unless something inside or around the card reacts to hover or click.'}}},argTypes:{type:{control:"select",options:[void 0,"inner"],description:"Set to `inner` for the smaller card used inside another card. Default is the normal card."},shadow:{description:"Adds the `card-shadow` class, a soft drop shadow. Default false."},bordered:{description:"Draws a border around the card. Default true."},hoverable:{description:"Lifts the card when the pointer is over it. Default false."},loading:{description:"Shows a placeholder skeleton instead of the body. Default false."},headStyle:{control:"object",description:"Inline style object for the header area."},bodyStyle:{control:"object",description:"Inline style object for the body area."}},args:{bordered:!0,shadow:!1,hoverable:!1,loading:!1},render:e=>({setup:()=>({args:e}),template:`
      <m-card v-bind="args" style="max-width: 360px">
        <template #header>Incident summary</template>
        <template #extra><a href="javascript:;">More</a></template>
        <p>12 open incidents</p>
        <p>3 breaching SLA</p>
      </m-card>`})},r={},n={name:"All variants",parameters:{controls:{disable:!0}},render:()=>({setup:()=>({cards:[{label:"bordered (default)",props:{}},{label:":bordered=false",props:{bordered:!1}},{label:"shadow",props:{shadow:!0,bordered:!1}},{label:"hoverable",props:{hoverable:!0}},{label:"type=inner",props:{type:"inner"}},{label:"loading",props:{loading:!0}}]}),template:`
      <div>
        <sb-variants title="Style">
          <sb-cell v-for="c in cards" :key="c.label" :label="c.label" width="260px">
            <m-card v-bind="c.props">
              <template #header>Incident summary</template>
              <template #extra><a href="javascript:;">More</a></template>
              12 open incidents
            </m-card>
          </sb-cell>
        </sb-variants>
        <sb-variants title="Product styles" note="class on MCard, with how many templates use it">
          <sb-cell label="card-shadow ×3" width="260px"><m-card class="rounded-lg card-shadow" :bordered="false">12 open incidents</m-card></sb-cell>
          <sb-cell label="overview-card overview-stat ×6" width="260px"><m-card class="overview-card overview-stat">12 open incidents</m-card></sb-cell>
          <sb-cell label="pii-card knowledge-card ×7" width="260px"><m-card class="relative cursor-pointer pii-card knowledge-card">12 open incidents</m-card></sb-cell>
          <sb-cell label="m-interactive-card" width="260px"><m-card class="m-interactive-card" :hoverable="false">12 open incidents</m-card></sb-cell>
          <sb-cell label="m-interactive-card is-highlighted ×2" width="260px"><m-card class="m-interactive-card is-highlighted" :hoverable="false">12 open incidents</m-card></sb-cell>
          <sb-cell label="m-interactive-card is-flat ×1" width="260px"><m-card class="m-interactive-card is-flat" :bordered="false">12 open incidents</m-card></sb-cell>
          <sb-cell label="manage-pii-card ×5: no visible effect, its only rule is commented out" width="260px"><m-card class="manage-pii-card">12 open incidents</m-card></sb-cell>
        </sb-variants>
        <sb-variants title="Slots">
          <sb-cell label="no header" width="260px"><m-card>Body only</m-card></sb-cell>
          <sb-cell label="#actions" width="260px">
            <m-card>
              <template #header>Asset</template>
              Laptop · Assigned
              <template #actions><m-icon name="pencil" /><m-icon name="trash-alt" /></template>
            </m-card>
          </sb-cell>
          <sb-cell label="MCardMeta" width="260px">
            <m-card>
              <m-card-meta>
                <template #avatar><m-avatar :size="32"><template #icon>JC</template></m-avatar></template>
                <template #header>Jane Cooper</template>
                IT Support
              </m-card-meta>
            </m-card>
          </sb-cell>
        </sb-variants>
      </div>`})},s={args:{shadow:!0,bordered:!1}},l={args:{loading:!0}},o={render:e=>({setup:()=>({args:e}),template:`
      <m-card v-bind="args" style="max-width: 360px">
        <template #cover>
          <img alt="cover" src="https://picsum.photos/seed/motadata/360/160" />
        </template>
        <template #actions>
          <m-icon name="pen" />
          <m-icon name="trash" />
        </template>
        <m-card-meta avatar="https://i.pravatar.cc/100?img=5">
          <template #header>Card title</template>
          Short description of the card content.
        </m-card-meta>
      </m-card>`})},d={render:e=>({setup:()=>({args:e}),template:`
      <m-card v-bind="args">
        <template #header>Card grid</template>
        <m-card-grid v-for="i in 6" :key="i" style="width: 33.33%; text-align: center">Item {{ i }}</m-card-grid>
      </m-card>`})},c={name:"Behaviour: loading swaps the body for a skeleton",parameters:{controls:{disable:!0}},render:()=>({setup:()=>({loading:H(!0)}),template:`
      <div>
        <button data-testid="toggle" @click="loading = !loading">toggle</button>
        <m-card :loading="loading" style="max-width: 300px">
          <template #header>Summary</template>
          <p>12 open incidents</p>
        </m-card>
      </div>`}),play:async({canvasElement:e})=>{const t=h(e);await u(()=>a(e.querySelector(".ant-skeleton")).not.toBeNull()),a(t.queryByText("12 open incidents")).toBeNull(),await Q.click(t.getByTestId("toggle")),await u(()=>a(t.getByText("12 open incidents")).toBeTruthy()),a(e.querySelector(".ant-skeleton")).toBeNull()}},i={name:"Behaviour: bordered, hoverable and shadow change the card",parameters:{controls:{disable:!0}},render:()=>({template:`
      <div style="display: flex; gap: 12px">
        <m-card data-testid="plain">plain</m-card>
        <m-card data-testid="flags" hoverable shadow :bordered="false">flags</m-card>
      </div>`}),play:async({canvasElement:e})=>{const t=h(e),b=await t.findByTestId("plain"),v=await t.findByTestId("flags");a(b.classList.contains("ant-card-bordered")).toBe(!0),a(b.classList.contains("ant-card-hoverable")).toBe(!1),a(v.classList.contains("ant-card-bordered")).toBe(!1),a(v.classList.contains("ant-card-hoverable")).toBe(!0),a(v.classList.contains("card-shadow")).toBe(!0)}},p={name:"Behaviour: header, extra, cover and actions slots render",parameters:{controls:{disable:!0}},render:()=>({template:`
      <m-card style="max-width: 320px">
        <template #header>Asset</template>
        <template #extra><a href="javascript:;">More</a></template>
        <template #cover><div data-testid="cover" style="height: 40px; background: #dee5ed" /></template>
        <template #actions><span>Edit</span><span>Delete</span></template>
        Laptop
      </m-card>`}),play:async({canvasElement:e})=>{const t=h(e);a(await t.findByText("Asset")).toBeTruthy(),a(e.querySelector(".ant-card-head-title").textContent).toBe("Asset"),a(e.querySelector(".ant-card-extra").textContent).toBe("More"),a(e.querySelector('.ant-card-cover [data-testid="cover"]')).not.toBeNull(),a(e.querySelectorAll(".ant-card-actions li").length).toBe(2),a(t.getByText("Laptop")).toBeTruthy()}},m={name:"Behaviour: MCardMeta draws avatar, title and description",parameters:{controls:{disable:!0}},render:()=>({template:`
      <m-card style="max-width: 320px">
        <m-card-meta avatar="data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 4 4'%3E%3Crect width='4' height='4' fill='%2364748b'/%3E%3C/svg%3E">
          <template #header>Jane Cooper</template>
          IT Support
        </m-card-meta>
      </m-card>`}),play:async({canvasElement:e})=>{const t=h(e);a(await t.findByText("Jane Cooper")).toBeTruthy(),a(t.getByText("IT Support")).toBeTruthy(),a(e.querySelector(".ant-card-meta-avatar img")).not.toBeNull()}},ae=["Basic","AllVariants","Shadow","Loading","WithMeta","Grid","LoadingTogglesSkeleton","FlagsChangeClasses","SlotsRender","MetaShowsAvatarAndText"];var g,w,y;r.parameters={...r.parameters,docs:{...(g=r.parameters)==null?void 0:g.docs,source:{originalSource:"{}",...(y=(w=r.parameters)==null?void 0:w.docs)==null?void 0:y.source}}};var x,f,B;n.parameters={...n.parameters,docs:{...(x=n.parameters)==null?void 0:x.docs,source:{originalSource:`{
  name: 'All variants',
  parameters: {
    controls: {
      disable: true
    }
  },
  render: () => ({
    setup: () => ({
      cards: [{
        label: 'bordered (default)',
        props: {}
      }, {
        label: ':bordered=false',
        props: {
          bordered: false
        }
      }, {
        label: 'shadow',
        props: {
          shadow: true,
          bordered: false
        }
      }, {
        label: 'hoverable',
        props: {
          hoverable: true
        }
      }, {
        label: 'type=inner',
        props: {
          type: 'inner'
        }
      }, {
        label: 'loading',
        props: {
          loading: true
        }
      }]
    }),
    template: \`
      <div>
        <sb-variants title="Style">
          <sb-cell v-for="c in cards" :key="c.label" :label="c.label" width="260px">
            <m-card v-bind="c.props">
              <template #header>Incident summary</template>
              <template #extra><a href="javascript:;">More</a></template>
              12 open incidents
            </m-card>
          </sb-cell>
        </sb-variants>
        <sb-variants title="Product styles" note="class on MCard, with how many templates use it">
          <sb-cell label="card-shadow ×3" width="260px"><m-card class="rounded-lg card-shadow" :bordered="false">12 open incidents</m-card></sb-cell>
          <sb-cell label="overview-card overview-stat ×6" width="260px"><m-card class="overview-card overview-stat">12 open incidents</m-card></sb-cell>
          <sb-cell label="pii-card knowledge-card ×7" width="260px"><m-card class="relative cursor-pointer pii-card knowledge-card">12 open incidents</m-card></sb-cell>
          <sb-cell label="m-interactive-card" width="260px"><m-card class="m-interactive-card" :hoverable="false">12 open incidents</m-card></sb-cell>
          <sb-cell label="m-interactive-card is-highlighted ×2" width="260px"><m-card class="m-interactive-card is-highlighted" :hoverable="false">12 open incidents</m-card></sb-cell>
          <sb-cell label="m-interactive-card is-flat ×1" width="260px"><m-card class="m-interactive-card is-flat" :bordered="false">12 open incidents</m-card></sb-cell>
          <sb-cell label="manage-pii-card ×5: no visible effect, its only rule is commented out" width="260px"><m-card class="manage-pii-card">12 open incidents</m-card></sb-cell>
        </sb-variants>
        <sb-variants title="Slots">
          <sb-cell label="no header" width="260px"><m-card>Body only</m-card></sb-cell>
          <sb-cell label="#actions" width="260px">
            <m-card>
              <template #header>Asset</template>
              Laptop · Assigned
              <template #actions><m-icon name="pencil" /><m-icon name="trash-alt" /></template>
            </m-card>
          </sb-cell>
          <sb-cell label="MCardMeta" width="260px">
            <m-card>
              <m-card-meta>
                <template #avatar><m-avatar :size="32"><template #icon>JC</template></m-avatar></template>
                <template #header>Jane Cooper</template>
                IT Support
              </m-card-meta>
            </m-card>
          </sb-cell>
        </sb-variants>
      </div>\`
  })
}`,...(B=(f=n.parameters)==null?void 0:f.docs)==null?void 0:B.source}}};var S,T,C;s.parameters={...s.parameters,docs:{...(S=s.parameters)==null?void 0:S.docs,source:{originalSource:`{
  args: {
    shadow: true,
    bordered: false
  }
}`,...(C=(T=s.parameters)==null?void 0:T.docs)==null?void 0:C.source}}};var M,k,A;l.parameters={...l.parameters,docs:{...(M=l.parameters)==null?void 0:M.docs,source:{originalSource:`{
  args: {
    loading: true
  }
}`,...(A=(k=l.parameters)==null?void 0:k.docs)==null?void 0:A.source}}};var L,E,I;o.parameters={...o.parameters,docs:{...(L=o.parameters)==null?void 0:L.docs,source:{originalSource:`{
  render: args => ({
    setup: () => ({
      args
    }),
    template: \`
      <m-card v-bind="args" style="max-width: 360px">
        <template #cover>
          <img alt="cover" src="https://picsum.photos/seed/motadata/360/160" />
        </template>
        <template #actions>
          <m-icon name="pen" />
          <m-icon name="trash" />
        </template>
        <m-card-meta avatar="https://i.pravatar.cc/100?img=5">
          <template #header>Card title</template>
          Short description of the card content.
        </m-card-meta>
      </m-card>\`
  })
}`,...(I=(E=o.parameters)==null?void 0:E.docs)==null?void 0:I.source}}};var D,q,_;d.parameters={...d.parameters,docs:{...(D=d.parameters)==null?void 0:D.docs,source:{originalSource:`{
  render: args => ({
    setup: () => ({
      args
    }),
    template: \`
      <m-card v-bind="args">
        <template #header>Card grid</template>
        <m-card-grid v-for="i in 6" :key="i" style="width: 33.33%; text-align: center">Item {{ i }}</m-card-grid>
      </m-card>\`
  })
}`,...(_=(q=d.parameters)==null?void 0:q.docs)==null?void 0:_.source}}};var N,j,J;c.parameters={...c.parameters,docs:{...(N=c.parameters)==null?void 0:N.docs,source:{originalSource:`{
  name: 'Behaviour: loading swaps the body for a skeleton',
  parameters: {
    controls: {
      disable: true
    }
  },
  render: () => ({
    setup: () => ({
      loading: ref(true)
    }),
    template: \`
      <div>
        <button data-testid="toggle" @click="loading = !loading">toggle</button>
        <m-card :loading="loading" style="max-width: 300px">
          <template #header>Summary</template>
          <p>12 open incidents</p>
        </m-card>
      </div>\`
  }),
  play: async ({
    canvasElement
  }) => {
    const canvas = within(canvasElement);
    await waitFor(() => expect(canvasElement.querySelector('.ant-skeleton')).not.toBeNull());
    expect(canvas.queryByText('12 open incidents')).toBeNull();
    await userEvent.click(canvas.getByTestId('toggle'));
    await waitFor(() => expect(canvas.getByText('12 open incidents')).toBeTruthy());
    expect(canvasElement.querySelector('.ant-skeleton')).toBeNull();
  }
}`,...(J=(j=c.parameters)==null?void 0:j.docs)==null?void 0:J.source}}};var O,F,G;i.parameters={...i.parameters,docs:{...(O=i.parameters)==null?void 0:O.docs,source:{originalSource:`{
  name: 'Behaviour: bordered, hoverable and shadow change the card',
  parameters: {
    controls: {
      disable: true
    }
  },
  render: () => ({
    template: \`
      <div style="display: flex; gap: 12px">
        <m-card data-testid="plain">plain</m-card>
        <m-card data-testid="flags" hoverable shadow :bordered="false">flags</m-card>
      </div>\`
  }),
  play: async ({
    canvasElement
  }) => {
    const canvas = within(canvasElement);
    const plain = await canvas.findByTestId('plain');
    const flags = await canvas.findByTestId('flags');
    expect(plain.classList.contains('ant-card-bordered')).toBe(true);
    expect(plain.classList.contains('ant-card-hoverable')).toBe(false);
    expect(flags.classList.contains('ant-card-bordered')).toBe(false);
    expect(flags.classList.contains('ant-card-hoverable')).toBe(true);
    expect(flags.classList.contains('card-shadow')).toBe(true);
  }
}`,...(G=(F=i.parameters)==null?void 0:F.docs)==null?void 0:G.source}}};var R,P,U;p.parameters={...p.parameters,docs:{...(R=p.parameters)==null?void 0:R.docs,source:{originalSource:`{
  name: 'Behaviour: header, extra, cover and actions slots render',
  parameters: {
    controls: {
      disable: true
    }
  },
  render: () => ({
    template: \`
      <m-card style="max-width: 320px">
        <template #header>Asset</template>
        <template #extra><a href="javascript:;">More</a></template>
        <template #cover><div data-testid="cover" style="height: 40px; background: #dee5ed" /></template>
        <template #actions><span>Edit</span><span>Delete</span></template>
        Laptop
      </m-card>\`
  }),
  play: async ({
    canvasElement
  }) => {
    const canvas = within(canvasElement);
    expect(await canvas.findByText('Asset')).toBeTruthy();
    expect(canvasElement.querySelector('.ant-card-head-title').textContent).toBe('Asset');
    expect(canvasElement.querySelector('.ant-card-extra').textContent).toBe('More');
    expect(canvasElement.querySelector('.ant-card-cover [data-testid="cover"]')).not.toBeNull();
    expect(canvasElement.querySelectorAll('.ant-card-actions li').length).toBe(2);
    expect(canvas.getByText('Laptop')).toBeTruthy();
  }
}`,...(U=(P=p.parameters)==null?void 0:P.docs)==null?void 0:U.source}}};var z,V,W;m.parameters={...m.parameters,docs:{...(z=m.parameters)==null?void 0:z.docs,source:{originalSource:`{
  name: 'Behaviour: MCardMeta draws avatar, title and description',
  parameters: {
    controls: {
      disable: true
    }
  },
  render: () => ({
    template: \`
      <m-card style="max-width: 320px">
        <m-card-meta avatar="data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 4 4'%3E%3Crect width='4' height='4' fill='%2364748b'/%3E%3C/svg%3E">
          <template #header>Jane Cooper</template>
          IT Support
        </m-card-meta>
      </m-card>\`
  }),
  play: async ({
    canvasElement
  }) => {
    const canvas = within(canvasElement);
    expect(await canvas.findByText('Jane Cooper')).toBeTruthy();
    expect(canvas.getByText('IT Support')).toBeTruthy();
    expect(canvasElement.querySelector('.ant-card-meta-avatar img')).not.toBeNull();
  }
}`,...(W=(V=m.parameters)==null?void 0:V.docs)==null?void 0:W.source}}};export{n as AllVariants,r as Basic,i as FlagsChangeClasses,d as Grid,l as Loading,c as LoadingTogglesSkeleton,m as MetaShowsAvatarAndText,s as Shadow,p as SlotsRender,o as WithMeta,ae as __namedExportsOrder,ee as default};
