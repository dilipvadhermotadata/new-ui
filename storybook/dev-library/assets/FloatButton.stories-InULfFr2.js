import{a as $,b as j,r as o}from"./iframe-B4WXaHM8.js";import"./preload-helper-C1FmrZbK.js";const{expect:n,fireEvent:L,fn:z,userEvent:f,waitFor:y,within:l}=__STORYBOOK_MODULE_TEST__,a="position: relative; height: 280px; transform: translateZ(0); border: 1px dashed var(--neutral-lighter, #dee5ed)",X={title:"General/FloatButton",component:j,subcomponents:{MFloatButtonGroup:$},tags:["autodocs"],parameters:{docs:{description:{component:'A round or square button that floats over the page in a fixed corner, for the one action that should always be within reach, such as creating a request. Built on Ant\'s float button. MFloatButtonGroup folds several of them into one button that opens a menu.\n\nIt does not open a form or navigate by itself: it only fires `click`, and your page does the rest. It is not a toolbar button; use **Button** for actions inside content.\n\n**Behaviour**\n- Clicking a button fires `click`. Give it an icon in the `icon` slot; `tooltip` shows a hint on hover.\n- `type` is `default` or `primary`. `shape` is `circle` or `square`; it is a circle unless there is a `description`, which makes it a square.\n- `description` shows text under the icon. All other attributes, such as `href`, `badge` and `style`, reach the Ant button.\n- `MFloatButtonGroup` with `trigger="click"` opens its buttons when the main button is clicked and closes them on the next click. `v-model:open` carries the state and `open` is false at first.\n- Pressing Escape closes an open group. Clicking elsewhere on the page also closes it.\n- `backdrop` dims the page while the group is open.\n\n**Rules**\n- Use one floating action per page, or one group; do not stack several loose buttons.\n- Always add a `tooltip` or `description` when the icon alone does not say what it does.\n- Keep it clear of content people need to reach; it covers whatever is under it.\n- Put the choices in a group when there are two or more related actions, and keep the group to three or four buttons.'}}},argTypes:{type:{control:"inline-radio",options:["default","primary"],description:"Visual style: default or primary. Default default."},shape:{control:"inline-radio",options:[void 0,"circle","square"],description:"circle or square. Default circle, or square when a description is set."},tooltip:{control:"text",description:"Text shown in a tooltip when the button is hovered."},description:{control:"text",description:"Text shown under the icon. Makes the button square."},onClick:{control:!1,description:"Event: fired when the button is clicked."},trigger:{control:!1,description:"MFloatButtonGroup: how the group opens, click or hover. Set click to control it with open."},open:{control:!1,description:"MFloatButtonGroup (v-model:open): whether the group is open. Default false."},backdrop:{control:!1,description:"MFloatButtonGroup: dim the page behind an open group. Default off."}},args:{type:"primary",tooltip:"Create request",onClick:z()},render:t=>({setup:()=>({args:t,frame:a}),template:`
      <div :style="frame">
        <m-float-button v-bind="args">
          <template #icon><m-icon name="plus" /></template>
        </m-float-button>
      </div>`})},i={},s={name:"All variants",parameters:{controls:{disable:!0}},render:()=>({setup:()=>({small:"position: relative; width: 120px; height: 100px; transform: translateZ(0); border: 1px dashed var(--neutral-lighter, #dee5ed)",tall:"position: relative; width: 120px; height: 240px; transform: translateZ(0); border: 1px dashed var(--neutral-lighter, #dee5ed)",types:["default","primary"],shapes:["circle","square"]}),template:`
      <div>
        <sb-variants title="type × shape">
          <template v-for="t in types" :key="t">
            <sb-cell v-for="s in shapes" :key="s" :label="t + ' ' + s">
              <div :style="small"><m-float-button :type="t" :shape="s" style="position: absolute"><template #icon><m-icon name="plus" /></template></m-float-button></div>
            </sb-cell>
          </template>
        </sb-variants>
        <sb-variants title="description">
          <sb-cell label="square + description">
            <div :style="small"><m-float-button type="primary" shape="square" description="New" style="position: absolute"><template #icon><m-icon name="plus" /></template></m-float-button></div>
          </sb-cell>
        </sb-variants>
        <sb-variants title="MFloatButtonGroup">
          <sb-cell label="open, trigger=click">
            <div :style="tall">
              <m-float-button-group :open="true" trigger="click" type="primary" style="position: absolute">
                <template #icon><m-icon name="plus" /></template>
                <m-float-button><template #icon><m-icon name="bug" /></template></m-float-button>
                <m-float-button><template #icon><m-icon name="sync" /></template></m-float-button>
              </m-float-button-group>
            </div>
          </sb-cell>
          <sb-cell label="#closeIcon ×1">
            <div :style="tall">
              <m-float-button-group :open="true" trigger="click" type="primary" style="position: absolute">
                <template #icon><m-icon name="plus" /></template>
                <template #closeIcon><m-icon name="chevron-down" /></template>
                <m-float-button><template #icon><m-icon name="bug" /></template></m-float-button>
              </m-float-button-group>
            </div>
          </sb-cell>
        </sb-variants>
      </div>`})},r={args:{description:"New",tooltip:void 0}},c={render:t=>({setup:()=>({args:t,frame:a,open:o(!1)}),template:`
      <div :style="frame">
        <m-float-button-group v-model:open="open" trigger="click" type="primary" backdrop>
          <template #icon><m-icon name="plus" /></template>
          <m-float-button tooltip="Request" @click="args.onClick"><template #icon><m-icon name="ticket" /></template></m-float-button>
          <m-float-button tooltip="Problem" @click="args.onClick"><template #icon><m-icon name="bug" /></template></m-float-button>
          <m-float-button tooltip="Change" @click="args.onClick"><template #icon><m-icon name="sync" /></template></m-float-button>
        </m-float-button-group>
      </div>`})},g=t=>t.querySelector(".ant-float-btn"),v=t=>!!t&&t.getClientRects().length>0&&getComputedStyle(t).display!=="none"&&getComputedStyle(t).visibility!=="hidden",p={name:"Click fires",parameters:{controls:{disable:!0}},render:()=>({setup:()=>({frame:a,count:o(0)}),template:`
      <div>
        <div :style="frame"><m-float-button type="primary" @click="count++"><template #icon><m-icon name="plus" /></template></m-float-button></div>
        <p><small>clicks: <b data-testid="count">{{ count }}</b></small></p>
      </div>`}),play:async({canvasElement:t})=>{const e=l(t).getByTestId("count");await n(e).toHaveTextContent("0"),await f.click(g(t)),await n(e).toHaveTextContent("1"),await f.click(g(t)),await n(e).toHaveTextContent("2")}},m={name:"description makes it square",parameters:{controls:{disable:!0}},render:()=>({setup:()=>({frame:a}),template:`
      <div :style="frame">
        <m-float-button type="primary" data-testid="plain" style="position: absolute; right: 100px"><template #icon><m-icon name="plus" /></template></m-float-button>
        <m-float-button type="primary" description="New" data-testid="labelled" style="position: absolute; right: 24px"><template #icon><m-icon name="plus" /></template></m-float-button>
      </div>`}),play:async({canvasElement:t})=>{const e=l(t);await n(e.getByTestId("plain")).toHaveClass("ant-float-btn-circle"),await n(e.getByTestId("labelled")).toHaveClass("ant-float-btn-square","m-float-btn-labelled"),await n(l(e.getByTestId("labelled")).getByText("New")).toBeInTheDocument()}},u={name:"Group opens on click and closes on the next",parameters:{controls:{disable:!0}},render:()=>({setup:()=>({frame:a,open:o(!1),clicked:o("none")}),template:`
      <div>
        <div :style="frame">
          <m-float-button-group v-model:open="open" trigger="click" type="primary">
            <template #icon><m-icon name="plus" /></template>
            <m-float-button data-testid="child" @click="clicked = 'request'"><template #icon><m-icon name="ticket" /></template></m-float-button>
          </m-float-button-group>
        </div>
        <p><small>open: <b data-testid="open">{{ open }}</b>, clicked: <b data-testid="clicked">{{ clicked }}</b></small></p>
      </div>`}),play:async({canvasElement:t})=>{const e=l(t),Y=()=>t.querySelector(".ant-float-btn-group");await n(e.getByTestId("open")).toHaveTextContent("false"),await n(v(e.queryByTestId("child"))).toBe(!1),await f.click(Y().querySelector(":scope > .ant-float-btn")),await y(()=>n(e.getByTestId("open")).toHaveTextContent("true")),await y(()=>n(v(e.queryByTestId("child"))).toBe(!0)),await f.click(e.getByTestId("child")),await n(e.getByTestId("clicked")).toHaveTextContent("request")}},d={name:"Escape closes the group",parameters:{controls:{disable:!0}},render:()=>({setup:()=>({frame:a,open:o(!0)}),template:`
      <div>
        <div :style="frame">
          <m-float-button-group v-model:open="open" trigger="click" type="primary">
            <template #icon><m-icon name="plus" /></template>
            <m-float-button><template #icon><m-icon name="ticket" /></template></m-float-button>
          </m-float-button-group>
        </div>
        <p><small>open: <b data-testid="open">{{ open }}</b></small></p>
      </div>`}),play:async({canvasElement:t})=>{const e=l(t);await n(e.getByTestId("open")).toHaveTextContent("true"),await L.keyDown(document.body,{key:"Escape",code:"Escape",keyCode:27}),await y(()=>n(e.getByTestId("open")).toHaveTextContent("false"))}},b={name:"backdrop dims the page while open",parameters:{controls:{disable:!0}},render:()=>({setup:()=>({frame:a,open:o(!0)}),template:`
      <div :style="frame">
        <m-float-button-group v-model:open="open" trigger="click" type="primary" backdrop>
          <template #icon><m-icon name="plus" /></template>
          <m-float-button><template #icon><m-icon name="ticket" /></template></m-float-button>
        </m-float-button-group>
      </div>`}),play:async({canvasElement:t})=>{await n(t.querySelector(".m-float-btn-backdrop")).not.toBeNull(),await L.keyDown(document.body,{key:"Escape",code:"Escape",keyCode:27}),await y(()=>n(t.querySelector(".m-float-btn-backdrop")).toBeNull())}},tt=["Basic","AllVariants","WithDescription","Group","ClickFires","DescriptionMakesItSquare","GroupOpensOnClick","EscapeClosesTheGroup","BackdropShowsWhileOpen"];var h,k,w;i.parameters={...i.parameters,docs:{...(h=i.parameters)==null?void 0:h.docs,source:{originalSource:"{}",...(w=(k=i.parameters)==null?void 0:k.docs)==null?void 0:w.source}}};var x,B,T;s.parameters={...s.parameters,docs:{...(x=s.parameters)==null?void 0:x.docs,source:{originalSource:`{
  name: 'All variants',
  parameters: {
    controls: {
      disable: true
    }
  },
  render: () => ({
    setup: () => ({
      small: 'position: relative; width: 120px; height: 100px; transform: translateZ(0); border: 1px dashed var(--neutral-lighter, #dee5ed)',
      tall: 'position: relative; width: 120px; height: 240px; transform: translateZ(0); border: 1px dashed var(--neutral-lighter, #dee5ed)',
      types: ['default', 'primary'],
      shapes: ['circle', 'square']
    }),
    template: \`
      <div>
        <sb-variants title="type × shape">
          <template v-for="t in types" :key="t">
            <sb-cell v-for="s in shapes" :key="s" :label="t + ' ' + s">
              <div :style="small"><m-float-button :type="t" :shape="s" style="position: absolute"><template #icon><m-icon name="plus" /></template></m-float-button></div>
            </sb-cell>
          </template>
        </sb-variants>
        <sb-variants title="description">
          <sb-cell label="square + description">
            <div :style="small"><m-float-button type="primary" shape="square" description="New" style="position: absolute"><template #icon><m-icon name="plus" /></template></m-float-button></div>
          </sb-cell>
        </sb-variants>
        <sb-variants title="MFloatButtonGroup">
          <sb-cell label="open, trigger=click">
            <div :style="tall">
              <m-float-button-group :open="true" trigger="click" type="primary" style="position: absolute">
                <template #icon><m-icon name="plus" /></template>
                <m-float-button><template #icon><m-icon name="bug" /></template></m-float-button>
                <m-float-button><template #icon><m-icon name="sync" /></template></m-float-button>
              </m-float-button-group>
            </div>
          </sb-cell>
          <sb-cell label="#closeIcon ×1">
            <div :style="tall">
              <m-float-button-group :open="true" trigger="click" type="primary" style="position: absolute">
                <template #icon><m-icon name="plus" /></template>
                <template #closeIcon><m-icon name="chevron-down" /></template>
                <m-float-button><template #icon><m-icon name="bug" /></template></m-float-button>
              </m-float-button-group>
            </div>
          </sb-cell>
        </sb-variants>
      </div>\`
  })
}`,...(T=(B=s.parameters)==null?void 0:B.docs)==null?void 0:T.source}}};var C,q,E;r.parameters={...r.parameters,docs:{...(C=r.parameters)==null?void 0:C.docs,source:{originalSource:`{
  args: {
    description: 'New',
    tooltip: undefined
  }
}`,...(E=(q=r.parameters)==null?void 0:q.docs)==null?void 0:E.source}}};var I,S,H;c.parameters={...c.parameters,docs:{...(I=c.parameters)==null?void 0:I.docs,source:{originalSource:`{
  render: args => ({
    setup: () => ({
      args,
      frame,
      open: ref(false)
    }),
    template: \`
      <div :style="frame">
        <m-float-button-group v-model:open="open" trigger="click" type="primary" backdrop>
          <template #icon><m-icon name="plus" /></template>
          <m-float-button tooltip="Request" @click="args.onClick"><template #icon><m-icon name="ticket" /></template></m-float-button>
          <m-float-button tooltip="Problem" @click="args.onClick"><template #icon><m-icon name="bug" /></template></m-float-button>
          <m-float-button tooltip="Change" @click="args.onClick"><template #icon><m-icon name="sync" /></template></m-float-button>
        </m-float-button-group>
      </div>\`
  })
}`,...(H=(S=c.parameters)==null?void 0:S.docs)==null?void 0:H.source}}};var G,D,F;p.parameters={...p.parameters,docs:{...(G=p.parameters)==null?void 0:G.docs,source:{originalSource:`{
  name: 'Click fires',
  parameters: {
    controls: {
      disable: true
    }
  },
  render: () => ({
    setup: () => ({
      frame,
      count: ref(0)
    }),
    template: \`
      <div>
        <div :style="frame"><m-float-button type="primary" @click="count++"><template #icon><m-icon name="plus" /></template></m-float-button></div>
        <p><small>clicks: <b data-testid="count">{{ count }}</b></small></p>
      </div>\`
  }),
  play: async ({
    canvasElement
  }) => {
    const count = within(canvasElement).getByTestId('count');
    await expect(count).toHaveTextContent('0');
    await userEvent.click(btn(canvasElement));
    await expect(count).toHaveTextContent('1');
    await userEvent.click(btn(canvasElement));
    await expect(count).toHaveTextContent('2');
  }
}`,...(F=(D=p.parameters)==null?void 0:D.docs)==null?void 0:F.source}}};var _,M,N;m.parameters={...m.parameters,docs:{...(_=m.parameters)==null?void 0:_.docs,source:{originalSource:`{
  name: 'description makes it square',
  parameters: {
    controls: {
      disable: true
    }
  },
  render: () => ({
    setup: () => ({
      frame
    }),
    template: \`
      <div :style="frame">
        <m-float-button type="primary" data-testid="plain" style="position: absolute; right: 100px"><template #icon><m-icon name="plus" /></template></m-float-button>
        <m-float-button type="primary" description="New" data-testid="labelled" style="position: absolute; right: 24px"><template #icon><m-icon name="plus" /></template></m-float-button>
      </div>\`
  }),
  play: async ({
    canvasElement
  }) => {
    const c = within(canvasElement);
    await expect(c.getByTestId('plain')).toHaveClass('ant-float-btn-circle');
    await expect(c.getByTestId('labelled')).toHaveClass('ant-float-btn-square', 'm-float-btn-labelled');
    await expect(within(c.getByTestId('labelled')).getByText('New')).toBeInTheDocument();
  }
}`,...(N=(M=m.parameters)==null?void 0:M.docs)==null?void 0:N.source}}};var O,A,R;u.parameters={...u.parameters,docs:{...(O=u.parameters)==null?void 0:O.docs,source:{originalSource:`{
  name: 'Group opens on click and closes on the next',
  parameters: {
    controls: {
      disable: true
    }
  },
  render: () => ({
    setup: () => ({
      frame,
      open: ref(false),
      clicked: ref('none')
    }),
    template: \`
      <div>
        <div :style="frame">
          <m-float-button-group v-model:open="open" trigger="click" type="primary">
            <template #icon><m-icon name="plus" /></template>
            <m-float-button data-testid="child" @click="clicked = 'request'"><template #icon><m-icon name="ticket" /></template></m-float-button>
          </m-float-button-group>
        </div>
        <p><small>open: <b data-testid="open">{{ open }}</b>, clicked: <b data-testid="clicked">{{ clicked }}</b></small></p>
      </div>\`
  }),
  play: async ({
    canvasElement
  }) => {
    const c = within(canvasElement);
    const main = () => canvasElement.querySelector('.ant-float-btn-group');
    await expect(c.getByTestId('open')).toHaveTextContent('false');
    await expect(visible(c.queryByTestId('child'))).toBe(false);
    await userEvent.click(main().querySelector(':scope > .ant-float-btn'));
    await waitFor(() => expect(c.getByTestId('open')).toHaveTextContent('true'));
    await waitFor(() => expect(visible(c.queryByTestId('child'))).toBe(true));
    await userEvent.click(c.getByTestId('child'));
    await expect(c.getByTestId('clicked')).toHaveTextContent('request');
  }
}`,...(R=(A=u.parameters)==null?void 0:A.docs)==null?void 0:R.source}}};var Z,P,W;d.parameters={...d.parameters,docs:{...(Z=d.parameters)==null?void 0:Z.docs,source:{originalSource:`{
  name: 'Escape closes the group',
  parameters: {
    controls: {
      disable: true
    }
  },
  render: () => ({
    setup: () => ({
      frame,
      open: ref(true)
    }),
    template: \`
      <div>
        <div :style="frame">
          <m-float-button-group v-model:open="open" trigger="click" type="primary">
            <template #icon><m-icon name="plus" /></template>
            <m-float-button><template #icon><m-icon name="ticket" /></template></m-float-button>
          </m-float-button-group>
        </div>
        <p><small>open: <b data-testid="open">{{ open }}</b></small></p>
      </div>\`
  }),
  play: async ({
    canvasElement
  }) => {
    const c = within(canvasElement);
    await expect(c.getByTestId('open')).toHaveTextContent('true');
    await fireEvent.keyDown(document.body, {
      key: 'Escape',
      code: 'Escape',
      keyCode: 27
    });
    await waitFor(() => expect(c.getByTestId('open')).toHaveTextContent('false'));
  }
}`,...(W=(P=d.parameters)==null?void 0:P.docs)==null?void 0:W.source}}};var V,K,U;b.parameters={...b.parameters,docs:{...(V=b.parameters)==null?void 0:V.docs,source:{originalSource:`{
  name: 'backdrop dims the page while open',
  parameters: {
    controls: {
      disable: true
    }
  },
  render: () => ({
    setup: () => ({
      frame,
      open: ref(true)
    }),
    template: \`
      <div :style="frame">
        <m-float-button-group v-model:open="open" trigger="click" type="primary" backdrop>
          <template #icon><m-icon name="plus" /></template>
          <m-float-button><template #icon><m-icon name="ticket" /></template></m-float-button>
        </m-float-button-group>
      </div>\`
  }),
  play: async ({
    canvasElement
  }) => {
    await expect(canvasElement.querySelector('.m-float-btn-backdrop')).not.toBeNull();
    await fireEvent.keyDown(document.body, {
      key: 'Escape',
      code: 'Escape',
      keyCode: 27
    });
    await waitFor(() => expect(canvasElement.querySelector('.m-float-btn-backdrop')).toBeNull());
  }
}`,...(U=(K=b.parameters)==null?void 0:K.docs)==null?void 0:U.source}}};export{s as AllVariants,b as BackdropShowsWhileOpen,i as Basic,p as ClickFires,m as DescriptionMakesItSquare,d as EscapeClosesTheGroup,c as Group,u as GroupOpensOnClick,r as WithDescription,tt as __namedExportsOrder,X as default};
