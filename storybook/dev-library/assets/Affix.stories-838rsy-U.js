import{D as _,r as A}from"./iframe-B4WXaHM8.js";import"./preload-helper-C1FmrZbK.js";const{expect:o,fn:D,waitFor:n,within:d}=__STORYBOOK_MODULE_TEST__,q={title:"Navigation/Affix",component:_,tags:["autodocs"],parameters:{docs:{description:{component:"Pins its content to the edge of a scroll area once the user scrolls past it, so a toolbar, summary or action bar stays visible. Built on Ant's affix.\n\nIt does not scroll the page and it does not show or hide its content: the content is always there, it only stops moving when it reaches the offset. For a button that floats over the whole page, use **FloatButton**.\n\n**Behaviour**\n- Before the scroll reaches it, the content sits in normal flow. Once the scroll area moves it past `offsetTop` from the top, it becomes fixed at that distance from the top of the scroll area. With `offsetBottom` it fixes to the bottom edge the same way.\n- `change` fires with `true` when it becomes fixed and `false` when it goes back to normal flow.\n- Which scroll area it watches: `getAffixContainer` if given, otherwise the first element found among `.__panel`, `.ps-container` and `.main-detail-scroll`, otherwise `document.body`.\n- If neither offset is set, `offsetTop` is 0.\n\n**Rules**\n- Give a scroll container a fixed height and `overflow: auto` when you pass `getAffixContainer`, and return that same element from the function.\n- Set `offsetTop` to the height of any sticky header above the content, so the two do not overlap.\n- Use either `offsetTop` or `offsetBottom`, not both.\n- Keep affixed content small; it covers whatever scrolls under it."}}},argTypes:{offsetTop:{control:"number",description:"Distance in px from the top of the scroll area at which the content becomes fixed. Defaults to 0 when no offset is set."},offsetBottom:{control:"number",description:"Distance in px from the bottom of the scroll area at which the content becomes fixed. Use instead of offsetTop to pin to the bottom."},getAffixContainer:{control:!1,description:"Function returning the scroll element to watch. Default: the first of .__panel, .ps-container, .main-detail-scroll found on the page, else document.body."},onChange:{control:!1,description:"Event: fired with true when the content becomes fixed and false when it returns to normal flow."}},args:{offsetTop:0,onChange:D()}},i={render:t=>({setup:()=>({args:t,container:()=>document.getElementById("affix-container")}),template:`
      <div id="affix-container" style="height: 240px; overflow: auto; border: 1px solid #dee5ed">
        <div style="height: 80px; padding: 8px">Scroll down…</div>
        <m-affix v-bind="args" :get-affix-container="container">
          <m-button>Affixed to top of container</m-button>
        </m-affix>
        <div style="height: 800px"></div>
      </div>`})},s={name:"All variants",parameters:{controls:{disable:!0}},render:()=>({setup:()=>({topZero:()=>document.getElementById("affix-top-0"),topGap:()=>document.getElementById("affix-top-24"),bottom:()=>document.getElementById("affix-bottom-0"),frame:"height: 180px; overflow: auto; border: 1px solid var(--neutral-lighter, #dee5ed)"}),template:`
      <sb-variants title="Offset" note="scroll each box">
        <sb-cell label=":offset-top=0" width="240px">
          <div id="affix-top-0" :style="frame">
            <div style="height: 60px"></div>
            <m-affix :offset-top="0" :get-affix-container="topZero"><m-button>Top 0</m-button></m-affix>
            <div style="height: 500px"></div>
          </div>
        </sb-cell>
        <sb-cell label=":offset-top=24" width="240px">
          <div id="affix-top-24" :style="frame">
            <div style="height: 60px"></div>
            <m-affix :offset-top="24" :get-affix-container="topGap"><m-button>Top 24</m-button></m-affix>
            <div style="height: 500px"></div>
          </div>
        </sb-cell>
        <sb-cell label=":offset-bottom=0" width="240px">
          <div id="affix-bottom-0" :style="frame">
            <div style="height: 500px"></div>
            <m-affix :offset-bottom="0" :get-affix-container="bottom"><m-button>Bottom 0</m-button></m-affix>
            <div style="height: 60px"></div>
          </div>
        </sb-cell>
      </sb-variants>`})},p=(t,{lead:e=80}={})=>({parameters:{controls:{disable:!0}},render:()=>({setup:()=>({container:()=>document.getElementById("affix-behaviour"),state:A("none")}),template:`
      <div>
        <div id="affix-behaviour" data-testid="scroller" style="height: 240px; overflow: auto; border: 1px solid #dee5ed; position: relative">
          <div style="height: ${e}px; padding: 8px">Scroll down…</div>
          <m-affix ${t} :get-affix-container="container" @change="(v) => (state = String(v))"><button data-testid="pinned">Pinned</button></m-affix>
          <div style="height: 800px"></div>
        </div>
        <p><small>change: <b data-testid="state">{{ state }}</b></small></p>
      </div>`})}),c=async(t,e)=>{t.scrollTop=e,t.dispatchEvent(new Event("scroll"))},r={name:"Stays in flow until the scroll reaches it",...p(':offset-top="0"'),play:async({canvasElement:t})=>{const e=d(t);await n(()=>o(e.getByTestId("pinned")).toBeInTheDocument()),await c(e.getByTestId("scroller"),20),await o(t.querySelector(".ant-affix")).toBeNull(),await o(e.getByTestId("state")).toHaveTextContent("none")}},l={name:"Fixes at offsetTop once scrolled past",...p(':offset-top="24"'),play:async({canvasElement:t})=>{const e=d(t),a=e.getByTestId("scroller");await n(()=>o(e.getByTestId("pinned")).toBeInTheDocument()),await c(a,200),await n(()=>o(t.querySelector(".ant-affix")).not.toBeNull());const m=t.querySelector(".ant-affix");await o(getComputedStyle(m).position).toBe("fixed"),await o(Math.round(m.getBoundingClientRect().top-a.getBoundingClientRect().top)).toBe(24),await n(()=>o(e.getByTestId("state")).toHaveTextContent("true"))}},f={name:"Releases when scrolled back, change fires false",...p(':offset-top="0"'),play:async({canvasElement:t})=>{const e=d(t),a=e.getByTestId("scroller");await n(()=>o(e.getByTestId("pinned")).toBeInTheDocument()),await c(a,200),await n(()=>o(e.getByTestId("state")).toHaveTextContent("true")),await c(a,0),await n(()=>o(e.getByTestId("state")).toHaveTextContent("false")),await n(()=>o(t.querySelector(".ant-affix")).toBeNull())}},H=["ScrollContainer","AllVariants","StaysInFlowUntilScrolled","FixesAtTheOffsetWhenScrolled","ReleasesWhenScrolledBack"];var h,x,u;i.parameters={...i.parameters,docs:{...(h=i.parameters)==null?void 0:h.docs,source:{originalSource:`{
  render: args => ({
    setup: () => ({
      args,
      container: () => document.getElementById('affix-container')
    }),
    template: \`
      <div id="affix-container" style="height: 240px; overflow: auto; border: 1px solid #dee5ed">
        <div style="height: 80px; padding: 8px">Scroll down…</div>
        <m-affix v-bind="args" :get-affix-container="container">
          <m-button>Affixed to top of container</m-button>
        </m-affix>
        <div style="height: 800px"></div>
      </div>\`
  })
}`,...(u=(x=i.parameters)==null?void 0:x.docs)==null?void 0:u.source}}};var g,v,y;s.parameters={...s.parameters,docs:{...(g=s.parameters)==null?void 0:g.docs,source:{originalSource:`{
  name: 'All variants',
  parameters: {
    controls: {
      disable: true
    }
  },
  render: () => ({
    setup: () => ({
      topZero: () => document.getElementById('affix-top-0'),
      topGap: () => document.getElementById('affix-top-24'),
      bottom: () => document.getElementById('affix-bottom-0'),
      frame: 'height: 180px; overflow: auto; border: 1px solid var(--neutral-lighter, #dee5ed)'
    }),
    template: \`
      <sb-variants title="Offset" note="scroll each box">
        <sb-cell label=":offset-top=0" width="240px">
          <div id="affix-top-0" :style="frame">
            <div style="height: 60px"></div>
            <m-affix :offset-top="0" :get-affix-container="topZero"><m-button>Top 0</m-button></m-affix>
            <div style="height: 500px"></div>
          </div>
        </sb-cell>
        <sb-cell label=":offset-top=24" width="240px">
          <div id="affix-top-24" :style="frame">
            <div style="height: 60px"></div>
            <m-affix :offset-top="24" :get-affix-container="topGap"><m-button>Top 24</m-button></m-affix>
            <div style="height: 500px"></div>
          </div>
        </sb-cell>
        <sb-cell label=":offset-bottom=0" width="240px">
          <div id="affix-bottom-0" :style="frame">
            <div style="height: 500px"></div>
            <m-affix :offset-bottom="0" :get-affix-container="bottom"><m-button>Bottom 0</m-button></m-affix>
            <div style="height: 60px"></div>
          </div>
        </sb-cell>
      </sb-variants>\`
  })
}`,...(y=(v=s.parameters)==null?void 0:v.docs)==null?void 0:y.source}}};var w,b,B;r.parameters={...r.parameters,docs:{...(w=r.parameters)==null?void 0:w.docs,source:{originalSource:`{
  name: 'Stays in flow until the scroll reaches it',
  ...affixStory(':offset-top="0"'),
  play: async ({
    canvasElement
  }) => {
    const c = within(canvasElement);
    await waitFor(() => expect(c.getByTestId('pinned')).toBeInTheDocument());
    await scrollTo(c.getByTestId('scroller'), 20);
    await expect(canvasElement.querySelector('.ant-affix')).toBeNull();
    await expect(c.getByTestId('state')).toHaveTextContent('none');
  }
}`,...(B=(b=r.parameters)==null?void 0:b.docs)==null?void 0:B.source}}};var T,I,S;l.parameters={...l.parameters,docs:{...(T=l.parameters)==null?void 0:T.docs,source:{originalSource:`{
  name: 'Fixes at offsetTop once scrolled past',
  ...affixStory(':offset-top="24"'),
  play: async ({
    canvasElement
  }) => {
    const c = within(canvasElement);
    const scroller = c.getByTestId('scroller');
    await waitFor(() => expect(c.getByTestId('pinned')).toBeInTheDocument());
    await scrollTo(scroller, 200);
    await waitFor(() => expect(canvasElement.querySelector('.ant-affix')).not.toBeNull());
    const affix = canvasElement.querySelector('.ant-affix');
    await expect(getComputedStyle(affix).position).toBe('fixed');
    await expect(Math.round(affix.getBoundingClientRect().top - scroller.getBoundingClientRect().top)).toBe(24);
    await waitFor(() => expect(c.getByTestId('state')).toHaveTextContent('true'));
  }
}`,...(S=(I=l.parameters)==null?void 0:I.docs)==null?void 0:S.source}}};var C,E,F;f.parameters={...f.parameters,docs:{...(C=f.parameters)==null?void 0:C.docs,source:{originalSource:`{
  name: 'Releases when scrolled back, change fires false',
  ...affixStory(':offset-top="0"'),
  play: async ({
    canvasElement
  }) => {
    const c = within(canvasElement);
    const scroller = c.getByTestId('scroller');
    await waitFor(() => expect(c.getByTestId('pinned')).toBeInTheDocument());
    await scrollTo(scroller, 200);
    await waitFor(() => expect(c.getByTestId('state')).toHaveTextContent('true'));
    await scrollTo(scroller, 0);
    await waitFor(() => expect(c.getByTestId('state')).toHaveTextContent('false'));
    await waitFor(() => expect(canvasElement.querySelector('.ant-affix')).toBeNull());
  }
}`,...(F=(E=f.parameters)==null?void 0:E.docs)==null?void 0:F.source}}};export{s as AllVariants,l as FixesAtTheOffsetWhenScrolled,f as ReleasesWhenScrolledBack,i as ScrollContainer,r as StaysInFlowUntilScrolled,H as __namedExportsOrder,q as default};
