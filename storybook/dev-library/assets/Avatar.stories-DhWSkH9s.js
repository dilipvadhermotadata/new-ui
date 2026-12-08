import{ae as R}from"./iframe-B4WXaHM8.js";import"./preload-helper-C1FmrZbK.js";const{expect:e,waitFor:G,within:L}=__STORYBOOK_MODULE_TEST__,F={title:"Data Display/Avatar",component:R,tags:["autodocs"],parameters:{docs:{description:{component:"A small picture or text badge that stands for a person or an entity: an image, an icon, or initials.\n\nIt does not open a profile, show a menu or react to clicks. Use a Dropdown or a link around it for that. It also does not show a count or status; that is Badge.\n\n**Behaviour**\n- Static output: it has no events and no state. A prop change only changes what is drawn.\n- With `src` it draws the image. If the image fails to load, it falls back to the `#icon` slot content (for example initials).\n- `shape` and `size` change the shape and the width and height. A number size is pixels.\n- MAvatar always fills the `#icon` slot of Ant's avatar, which hides the default slot. Put initials and icons in `#icon`.\n\n**Rules**\n- Always give initials or an icon in `#icon` as the fallback for a user image.\n- Use `alt` to name the person when the image carries meaning.\n- Keep one shape per list. Do not mix circle and square.\n- Pick sizes from the set already used in the product (24, 32, 40, 50, 64) instead of ad hoc values."}}},argTypes:{shape:{control:"inline-radio",options:["circle","square"],description:"Outline of the avatar: `circle` or `square`. Default `circle`."},size:{control:"number",description:"Width and height. A number is pixels; Ant size keywords as a string also work. Default 50."},src:{control:"text",description:"Image URL. When it fails to load the avatar shows the `#icon` slot instead."},icon:{control:"text",description:"Passed straight to Ant's avatar `icon` prop. The `#icon` slot is the usual way to give an icon or initials."},alt:{control:"text",description:"Alternative text for the image. Default `Avatar`."}},args:{shape:"circle",size:50,alt:"Avatar"},render:a=>({setup:()=>({args:a}),template:'<m-avatar v-bind="args"><template #icon>KP</template></m-avatar>'})},n={},O="data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 40 40'%3E%3Crect width='40' height='40' fill='%2364748b'/%3E%3Ccircle cx='20' cy='15' r='7' fill='%23fff'/%3E%3Crect x='8' y='25' width='24' height='15' rx='7' fill='%23fff'/%3E%3C/svg%3E",r={name:"All variants",parameters:{controls:{disable:!0}},render:()=>({setup:()=>({image:O,sizes:[24,32,40,50,64],shapes:["circle","square"]}),template:`
      <div>
        <sb-variants title="shape × content">
          <template v-for="s in shapes" :key="s">
            <sb-cell :label="s + ' initials'"><m-avatar :shape="s" :size="40"><template #icon>KP</template></m-avatar></sb-cell>
            <sb-cell :label="s + ' icon'"><m-avatar :shape="s" :size="40"><template #icon><m-icon name="user" /></template></m-avatar></sb-cell>
            <sb-cell :label="s + ' image'"><m-avatar :shape="s" :size="40" :src="image" /></sb-cell>
          </template>
        </sb-variants>
        <sb-variants title="size">
          <sb-cell v-for="n in sizes" :key="n" :label="String(n)"><m-avatar :size="n"><template #icon>KP</template></m-avatar></sb-cell>
        </sb-variants>
      </div>`})},i={args:{src:"https://i.pravatar.cc/100?img=12"},render:a=>({setup:()=>({args:a}),template:'<m-avatar v-bind="args" />'})},l={render:a=>({setup:()=>({args:a}),template:`
      <m-avatar v-bind="args">
        <template #icon><m-icon name="user" /></template>
      </m-avatar>`})},o={render:a=>({setup:()=>({args:a}),template:`
      <div style="display: flex; gap: 12px; align-items: center">
        <m-avatar v-bind="args" shape="circle"><template #icon>C</template></m-avatar>
        <m-avatar v-bind="args" shape="square"><template #icon>S</template></m-avatar>
        <m-avatar v-bind="args" :size="32"><template #icon>32</template></m-avatar>
        <m-avatar v-bind="args" :size="64"><template #icon>64</template></m-avatar>
      </div>`})},c={name:"Behaviour: falls back to initials when the image fails",parameters:{controls:{disable:!0}},render:()=>({template:'<m-avatar src="/this-image-does-not-exist.png"><template #icon>KP</template></m-avatar>'}),play:async({canvasElement:a})=>{await G(()=>{const t=a.querySelector(".ant-avatar");e(t.textContent).toContain("KP"),e(t.querySelector("img")).toBeNull()})}},m={name:"Behaviour: draws the image when src loads",parameters:{controls:{disable:!0}},render:()=>({setup:()=>({image:O}),template:'<m-avatar :src="image" alt="Kenil"><template #icon>KP</template></m-avatar>'}),play:async({canvasElement:a})=>{const s=await L(a).findByAltText("Kenil");e(s.tagName).toBe("IMG"),e(a.querySelector(".ant-avatar").textContent).not.toContain("KP")}},p={name:"Behaviour: shape and size change the output",parameters:{controls:{disable:!0}},render:()=>({template:`
      <div style="display: flex; gap: 12px">
        <m-avatar data-testid="circle" :size="32"><template #icon>C</template></m-avatar>
        <m-avatar data-testid="square" shape="square" :size="64"><template #icon>S</template></m-avatar>
      </div>`}),play:async({canvasElement:a})=>{const t=L(a),s=await t.findByTestId("circle"),d=await t.findByTestId("square");e(s.classList.contains("ant-avatar-circle")).toBe(!0),e(d.classList.contains("ant-avatar-square")).toBe(!0),e(s.style.width).toBe("32px"),e(d.style.width).toBe("64px")}},N=["Initials","AllVariants","Image","WithIcon","Shapes","FallsBackToInitials","ShowsImage","ShapeAndSize"];var v,u,h;n.parameters={...n.parameters,docs:{...(v=n.parameters)==null?void 0:v.docs,source:{originalSource:"{}",...(h=(u=n.parameters)==null?void 0:u.docs)==null?void 0:h.source}}};var g,b,y;r.parameters={...r.parameters,docs:{...(g=r.parameters)==null?void 0:g.docs,source:{originalSource:`{
  name: 'All variants',
  parameters: {
    controls: {
      disable: true
    }
  },
  render: () => ({
    setup: () => ({
      image: AVATAR_IMAGE,
      sizes: [24, 32, 40, 50, 64],
      shapes: ['circle', 'square']
    }),
    template: \`
      <div>
        <sb-variants title="shape × content">
          <template v-for="s in shapes" :key="s">
            <sb-cell :label="s + ' initials'"><m-avatar :shape="s" :size="40"><template #icon>KP</template></m-avatar></sb-cell>
            <sb-cell :label="s + ' icon'"><m-avatar :shape="s" :size="40"><template #icon><m-icon name="user" /></template></m-avatar></sb-cell>
            <sb-cell :label="s + ' image'"><m-avatar :shape="s" :size="40" :src="image" /></sb-cell>
          </template>
        </sb-variants>
        <sb-variants title="size">
          <sb-cell v-for="n in sizes" :key="n" :label="String(n)"><m-avatar :size="n"><template #icon>KP</template></m-avatar></sb-cell>
        </sb-variants>
      </div>\`
  })
}`,...(y=(b=r.parameters)==null?void 0:b.docs)==null?void 0:y.source}}};var f,w,x;i.parameters={...i.parameters,docs:{...(f=i.parameters)==null?void 0:f.docs,source:{originalSource:`{
  args: {
    src: 'https://i.pravatar.cc/100?img=12'
  },
  render: args => ({
    setup: () => ({
      args
    }),
    template: '<m-avatar v-bind="args" />'
  })
}`,...(x=(w=i.parameters)==null?void 0:w.docs)==null?void 0:x.source}}};var A,z,S;l.parameters={...l.parameters,docs:{...(A=l.parameters)==null?void 0:A.docs,source:{originalSource:`{
  render: args => ({
    setup: () => ({
      args
    }),
    template: \`
      <m-avatar v-bind="args">
        <template #icon><m-icon name="user" /></template>
      </m-avatar>\`
  })
}`,...(S=(z=l.parameters)==null?void 0:z.docs)==null?void 0:S.source}}};var B,q,I;o.parameters={...o.parameters,docs:{...(B=o.parameters)==null?void 0:B.docs,source:{originalSource:`{
  render: args => ({
    setup: () => ({
      args
    }),
    template: \`
      <div style="display: flex; gap: 12px; align-items: center">
        <m-avatar v-bind="args" shape="circle"><template #icon>C</template></m-avatar>
        <m-avatar v-bind="args" shape="square"><template #icon>S</template></m-avatar>
        <m-avatar v-bind="args" :size="32"><template #icon>32</template></m-avatar>
        <m-avatar v-bind="args" :size="64"><template #icon>64</template></m-avatar>
      </div>\`
  })
}`,...(I=(q=o.parameters)==null?void 0:q.docs)==null?void 0:I.source}}};var K,C,E;c.parameters={...c.parameters,docs:{...(K=c.parameters)==null?void 0:K.docs,source:{originalSource:`{
  name: 'Behaviour: falls back to initials when the image fails',
  parameters: {
    controls: {
      disable: true
    }
  },
  render: () => ({
    template: '<m-avatar src="/this-image-does-not-exist.png"><template #icon>KP</template></m-avatar>'
  }),
  play: async ({
    canvasElement
  }) => {
    await waitFor(() => {
      const avatar = canvasElement.querySelector('.ant-avatar');
      expect(avatar.textContent).toContain('KP');
      expect(avatar.querySelector('img')).toBeNull();
    });
  }
}`,...(E=(C=c.parameters)==null?void 0:C.docs)==null?void 0:E.source}}};var P,T,k;m.parameters={...m.parameters,docs:{...(P=m.parameters)==null?void 0:P.docs,source:{originalSource:`{
  name: 'Behaviour: draws the image when src loads',
  parameters: {
    controls: {
      disable: true
    }
  },
  render: () => ({
    setup: () => ({
      image: AVATAR_IMAGE
    }),
    template: '<m-avatar :src="image" alt="Kenil"><template #icon>KP</template></m-avatar>'
  }),
  play: async ({
    canvasElement
  }) => {
    const canvas = within(canvasElement);
    const img = await canvas.findByAltText('Kenil');
    expect(img.tagName).toBe('IMG');
    expect(canvasElement.querySelector('.ant-avatar').textContent).not.toContain('KP');
  }
}`,...(k=(T=m.parameters)==null?void 0:T.docs)==null?void 0:k.source}}};var _,D,M;p.parameters={...p.parameters,docs:{...(_=p.parameters)==null?void 0:_.docs,source:{originalSource:`{
  name: 'Behaviour: shape and size change the output',
  parameters: {
    controls: {
      disable: true
    }
  },
  render: () => ({
    template: \`
      <div style="display: flex; gap: 12px">
        <m-avatar data-testid="circle" :size="32"><template #icon>C</template></m-avatar>
        <m-avatar data-testid="square" shape="square" :size="64"><template #icon>S</template></m-avatar>
      </div>\`
  }),
  play: async ({
    canvasElement
  }) => {
    const canvas = within(canvasElement);
    const circle = await canvas.findByTestId('circle');
    const square = await canvas.findByTestId('square');
    expect(circle.classList.contains('ant-avatar-circle')).toBe(true);
    expect(square.classList.contains('ant-avatar-square')).toBe(true);
    expect(circle.style.width).toBe('32px');
    expect(square.style.width).toBe('64px');
  }
}`,...(M=(D=p.parameters)==null?void 0:D.docs)==null?void 0:M.source}}};export{r as AllVariants,c as FallsBackToInitials,i as Image,n as Initials,p as ShapeAndSize,o as Shapes,m as ShowsImage,l as WithIcon,N as __namedExportsOrder,F as default};
