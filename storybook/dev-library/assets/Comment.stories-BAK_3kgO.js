import{al as _,r as k}from"./iframe-B4WXaHM8.js";import"./preload-helper-C1FmrZbK.js";const{expect:a,userEvent:q,within:l}=__STORYBOOK_MODULE_TEST__,O={title:"Data Display/Comment",component:_,tags:["autodocs"],parameters:{docs:{description:{component:'One entry in a discussion: avatar, author, time, the message, and a row of actions. Replies nest by putting another MComment inside it.\n\nIt does not post, edit or store comments, and it has no text box. The input that writes a comment is Input (a textarea) with your own Button. It does not format dates either; pass the text you want shown.\n\n**Behaviour**\n- Static output: it has no events and no v-model. Actions are your own elements in `#actions`, so their clicks are yours to handle.\n- `author`, `datetime` and `avatar-src` are plain text and an image URL. Each has a slot (`#author`, `#datetime`, `#avatar`) that replaces it.\n- `#content` is the message body. Anything in the default slot is drawn below it, indented, which is how replies nest.\n- `#actions` is drawn only when you give the slot. There is no default Reply link.\n- Without `avatar-src` and without `#avatar`, the avatar area is empty.\n\n**Rules**\n- Show the time as text the reader understands ("2 hours ago"); format it before you pass it in.\n- Nest replies one or two levels. Deeper threads should link to a thread view.\n- Keep `#actions` to a few short links such as Reply.\n- Use the `#avatar` slot with initials when the user has no picture.'}}},argTypes:{avatarSrc:{control:"text",description:"Image URL for the avatar. Use the `#avatar` slot for initials or an icon."},author:{control:"text",description:"Name of the person who wrote the comment. The `#author` slot replaces it."},datetime:{control:"text",description:"Time text shown next to the author, drawn as given. The `#datetime` slot replaces it."}},args:{author:"Jane Cooper",datetime:"2 hours ago",avatarSrc:"https://i.pravatar.cc/100?img=32"},render:e=>({setup:()=>({args:e}),template:`
      <m-comment v-bind="args">
        <template #content>
          <p>Restarted the mail service; the queue is draining now.</p>
        </template>
        <template #actions>
          <a href="javascript:;">Reply</a>
        </template>
      </m-comment>`})},n={},o={name:"All variants",parameters:{controls:{disable:!0}},render:()=>({template:`
      <sb-variants title="Content" column>
        <sb-cell label="author + datetime + actions">
          <m-comment author="Jane Cooper" datetime="2 hours ago">
            <template #content><p>Restarted the mail service.</p></template>
            <template #actions><a href="javascript:;">Reply</a></template>
          </m-comment>
        </sb-cell>
        <sb-cell label="#avatar slot">
          <m-comment author="Jane Cooper" datetime="2 hours ago">
            <template #avatar><m-avatar :size="32"><template #icon>JC</template></m-avatar></template>
            <template #content><p>Restarted the mail service.</p></template>
          </m-comment>
        </sb-cell>
        <sb-cell label="nested">
          <m-comment author="Jane Cooper" datetime="2 hours ago">
            <template #content><p>Can someone confirm the fix?</p></template>
            <m-comment author="Wade Warren" datetime="1 hour ago"><template #content><p>Confirmed.</p></template></m-comment>
          </m-comment>
        </sb-cell>
      </sb-variants>`})},r={render:e=>({setup:()=>({args:e}),template:`
      <m-comment v-bind="args">
        <template #content><p>Can someone confirm the fix?</p></template>
        <m-comment author="Kenil" datetime="1 hour ago" avatar-src="https://i.pravatar.cc/100?img=8">
          <template #content><p>Confirmed, all green.</p></template>
        </m-comment>
      </m-comment>`})},m={name:"Behaviour: draws author, time, content and avatar",parameters:{controls:{disable:!0}},render:()=>({template:`
      <m-comment author="Jane Cooper" datetime="2 hours ago" avatar-src="data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 4 4'%3E%3Crect width='4' height='4' fill='%2364748b'/%3E%3C/svg%3E">
        <template #content><p>Restarted the mail service.</p></template>
      </m-comment>`}),play:async({canvasElement:e})=>{const t=l(e);a(await t.findByText("Jane Cooper")).toBeTruthy(),a(t.getByText("2 hours ago")).toBeTruthy(),a(t.getByText("Restarted the mail service.")).toBeTruthy(),a(e.querySelector(".ant-comment-avatar img")).not.toBeNull()}},s={name:"Behaviour: clicking an action runs your handler",parameters:{controls:{disable:!0}},render:()=>({setup:()=>({replies:k(0)}),template:`
      <m-comment author="Jane Cooper">
        <template #content><p>Can someone confirm?</p></template>
        <template #actions><a href="javascript:;" @click="replies++">Reply</a><span data-testid="count">{{ replies }}</span></template>
      </m-comment>`}),play:async({canvasElement:e})=>{const t=l(e);a(await t.findByTestId("count")).toHaveTextContent("0"),await q.click(t.getByText("Reply")),a(t.getByTestId("count")).toHaveTextContent("1")}},c={name:"Behaviour: no actions slot and no avatar leave those areas empty",parameters:{controls:{disable:!0}},render:()=>({template:'<m-comment author="Jane Cooper"><template #content><p>Hello</p></template></m-comment>'}),play:async({canvasElement:e})=>{await l(e).findByText("Hello"),a(e.querySelector(".ant-comment-actions")).toBeNull(),a(e.querySelector(".ant-comment-avatar").children.length).toBe(0)}},i={name:"Behaviour: a comment inside a comment is drawn as a reply",parameters:{controls:{disable:!0}},render:()=>({template:`
      <m-comment author="Jane Cooper">
        <template #content><p>Can someone confirm the fix?</p></template>
        <m-comment author="Wade Warren"><template #content><p>Confirmed.</p></template></m-comment>
      </m-comment>`}),play:async({canvasElement:e})=>{await l(e).findByText("Confirmed.");const t=e.querySelector(".ant-comment-nested");a(t).not.toBeNull(),a(t.textContent).toContain("Wade Warren")}},j=["Basic","AllVariants","Nested","RendersParts","ActionsAreYours","NoActionsNoAvatar","RepliesNest"];var p,d,h;n.parameters={...n.parameters,docs:{...(p=n.parameters)==null?void 0:p.docs,source:{originalSource:"{}",...(h=(d=n.parameters)==null?void 0:d.docs)==null?void 0:h.source}}};var u,v,y;o.parameters={...o.parameters,docs:{...(u=o.parameters)==null?void 0:u.docs,source:{originalSource:`{
  name: 'All variants',
  parameters: {
    controls: {
      disable: true
    }
  },
  render: () => ({
    template: \`
      <sb-variants title="Content" column>
        <sb-cell label="author + datetime + actions">
          <m-comment author="Jane Cooper" datetime="2 hours ago">
            <template #content><p>Restarted the mail service.</p></template>
            <template #actions><a href="javascript:;">Reply</a></template>
          </m-comment>
        </sb-cell>
        <sb-cell label="#avatar slot">
          <m-comment author="Jane Cooper" datetime="2 hours ago">
            <template #avatar><m-avatar :size="32"><template #icon>JC</template></m-avatar></template>
            <template #content><p>Restarted the mail service.</p></template>
          </m-comment>
        </sb-cell>
        <sb-cell label="nested">
          <m-comment author="Jane Cooper" datetime="2 hours ago">
            <template #content><p>Can someone confirm the fix?</p></template>
            <m-comment author="Wade Warren" datetime="1 hour ago"><template #content><p>Confirmed.</p></template></m-comment>
          </m-comment>
        </sb-cell>
      </sb-variants>\`
  })
}`,...(y=(v=o.parameters)==null?void 0:v.docs)==null?void 0:y.source}}};var g,w,x;r.parameters={...r.parameters,docs:{...(g=r.parameters)==null?void 0:g.docs,source:{originalSource:`{
  render: args => ({
    setup: () => ({
      args
    }),
    template: \`
      <m-comment v-bind="args">
        <template #content><p>Can someone confirm the fix?</p></template>
        <m-comment author="Kenil" datetime="1 hour ago" avatar-src="https://i.pravatar.cc/100?img=8">
          <template #content><p>Confirmed, all green.</p></template>
        </m-comment>
      </m-comment>\`
  })
}`,...(x=(w=r.parameters)==null?void 0:w.docs)==null?void 0:x.source}}};var C,f,B;m.parameters={...m.parameters,docs:{...(C=m.parameters)==null?void 0:C.docs,source:{originalSource:`{
  name: 'Behaviour: draws author, time, content and avatar',
  parameters: {
    controls: {
      disable: true
    }
  },
  render: () => ({
    template: \`
      <m-comment author="Jane Cooper" datetime="2 hours ago" avatar-src="data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 4 4'%3E%3Crect width='4' height='4' fill='%2364748b'/%3E%3C/svg%3E">
        <template #content><p>Restarted the mail service.</p></template>
      </m-comment>\`
  }),
  play: async ({
    canvasElement
  }) => {
    const canvas = within(canvasElement);
    expect(await canvas.findByText('Jane Cooper')).toBeTruthy();
    expect(canvas.getByText('2 hours ago')).toBeTruthy();
    expect(canvas.getByText('Restarted the mail service.')).toBeTruthy();
    expect(canvasElement.querySelector('.ant-comment-avatar img')).not.toBeNull();
  }
}`,...(B=(f=m.parameters)==null?void 0:f.docs)==null?void 0:B.source}}};var b,T,R;s.parameters={...s.parameters,docs:{...(b=s.parameters)==null?void 0:b.docs,source:{originalSource:`{
  name: 'Behaviour: clicking an action runs your handler',
  parameters: {
    controls: {
      disable: true
    }
  },
  render: () => ({
    setup: () => ({
      replies: ref(0)
    }),
    template: \`
      <m-comment author="Jane Cooper">
        <template #content><p>Can someone confirm?</p></template>
        <template #actions><a href="javascript:;" @click="replies++">Reply</a><span data-testid="count">{{ replies }}</span></template>
      </m-comment>\`
  }),
  play: async ({
    canvasElement
  }) => {
    const canvas = within(canvasElement);
    expect(await canvas.findByTestId('count')).toHaveTextContent('0');
    await userEvent.click(canvas.getByText('Reply'));
    expect(canvas.getByTestId('count')).toHaveTextContent('1');
  }
}`,...(R=(T=s.parameters)==null?void 0:T.docs)==null?void 0:R.source}}};var S,E,J;c.parameters={...c.parameters,docs:{...(S=c.parameters)==null?void 0:S.docs,source:{originalSource:`{
  name: 'Behaviour: no actions slot and no avatar leave those areas empty',
  parameters: {
    controls: {
      disable: true
    }
  },
  render: () => ({
    template: '<m-comment author="Jane Cooper"><template #content><p>Hello</p></template></m-comment>'
  }),
  play: async ({
    canvasElement
  }) => {
    await within(canvasElement).findByText('Hello');
    expect(canvasElement.querySelector('.ant-comment-actions')).toBeNull();
    expect(canvasElement.querySelector('.ant-comment-avatar').children.length).toBe(0);
  }
}`,...(J=(E=c.parameters)==null?void 0:E.docs)==null?void 0:J.source}}};var N,A,W;i.parameters={...i.parameters,docs:{...(N=i.parameters)==null?void 0:N.docs,source:{originalSource:`{
  name: 'Behaviour: a comment inside a comment is drawn as a reply',
  parameters: {
    controls: {
      disable: true
    }
  },
  render: () => ({
    template: \`
      <m-comment author="Jane Cooper">
        <template #content><p>Can someone confirm the fix?</p></template>
        <m-comment author="Wade Warren"><template #content><p>Confirmed.</p></template></m-comment>
      </m-comment>\`
  }),
  play: async ({
    canvasElement
  }) => {
    await within(canvasElement).findByText('Confirmed.');
    const nested = canvasElement.querySelector('.ant-comment-nested');
    expect(nested).not.toBeNull();
    expect(nested.textContent).toContain('Wade Warren');
  }
}`,...(W=(A=i.parameters)==null?void 0:A.docs)==null?void 0:W.source}}};export{s as ActionsAreYours,o as AllVariants,n as Basic,r as Nested,c as NoActionsNoAvatar,m as RendersParts,i as RepliesNest,j as __namedExportsOrder,O as default};
