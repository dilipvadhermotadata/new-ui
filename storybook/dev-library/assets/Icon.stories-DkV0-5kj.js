import{d as J}from"./iframe-B4WXaHM8.js";import"./preload-helper-C1FmrZbK.js";const{expect:n,within:x}=__STORYBOOK_MODULE_TEST__,v=["xs","sm","md","lg","xl","2x","3x","5x"],ne={title:"General/Icon",component:J,tags:["autodocs"],parameters:{docs:{description:{component:'Draws one icon by name. Font Awesome wrapper. Defaults to the Pro `fal` (light) set registered by the host app via `MIconLibrary.add(...)`; Storybook maps the free solid/regular sets onto `fal` for previews. A name that is also registered with `MLucideLibrary` is drawn from Lucide instead.\n\nIt does not make anything clickable or add a tooltip. Wrap it in **Button** or give the parent an event handler for that. It does not colour itself: it takes the text colour of its parent, so set colour with a class.\n\n**Behaviour**\n- Static output: no events, no v-model and no states. It renders an `<i class="anticon">` holding one svg.\n- Lookup order: with `type="fal"` (the default), a name found in the Lucide registry renders as Lucide. Any other name, or any other `type` (`far`, `fas`), renders from Font Awesome.\n- `size` sets the glyph size: xs 0.75rem, sm 0.875rem, md 1rem (default), lg 1.25em, xl 1.5em, then 2x to 10x in em. For Font Awesome the same names map to its own sizes (md renders as lg there).\n- `rotate` and `flip` turn or mirror the glyph on both libraries. `strokeWidth` applies to Lucide only. `spin`, `pulse`, `border`, `fixedWidth` and `transform` apply to Font Awesome only.\n- No `name` renders an empty `<i>` with no svg, with no error. A `tabindex` passed to it is dropped; other attributes such as `class` and `style` land on the `<i>`.\n\n**Rules**\n- Use the size names, not font-size overrides, so icons stay aligned across the app.\n- Give an icon-only control a text label for assistive tech; the icon itself carries none.\n- Colour with a text-colour class on the icon or its parent; keep one icon weight (`fal`) across a screen.\n- Use `spin` only on Font Awesome icons such as spinner-third; Lucide icons ignore it.'}}},argTypes:{name:{control:"text",description:"Icon name, such as user or lucide-plus. Required for anything to be drawn; with no name the icon is empty."},type:{control:"inline-radio",options:["fal","far","fas"],description:"Font Awesome weight: fal (light), far (regular) or fas (solid). Only fal can resolve to a Lucide icon. Default fal."},size:{control:"select",options:v,description:"Glyph size: xs, sm, md, lg, xl, 2x, 3x, 5x, 7x or 10x. Default md (1rem)."},fixedWidth:{control:"boolean",description:"Give every icon the same width so they line up in a list. Font Awesome only. Default off."},rotate:{control:"select",options:[void 0,"90","180","270"],description:"Rotate the glyph by this many degrees."},flip:{control:"select",options:[void 0,"horizontal","vertical","both"],description:"Mirror the glyph horizontally, vertically or both."},border:{control:"boolean",description:"Draw a border around the glyph. Font Awesome only. Default off."},spin:{control:"boolean",description:"Rotate continuously, for a loading indicator. Font Awesome only. Default off."},pulse:{control:"boolean",description:"Rotate in eight steps instead of smoothly. Font Awesome only. Default off."},transform:{control:"text",description:"Font Awesome transform string or object, such as shrink-6 left-4. Font Awesome only."},strokeWidth:{control:"number",description:"Line thickness of a Lucide icon. Default 2. Lucide only."}},args:{name:"user",type:"fal",size:"lg",fixedWidth:!1,border:!1,spin:!1,pulse:!1},render:e=>({setup:()=>({args:e}),template:'<m-icon v-bind="args" />'})},i={},l={name:"All variants",parameters:{controls:{disable:!0}},render:()=>({setup:()=>({sizes:v,common:["pencil","trash-alt","sync","plus-circle","copy","download","filter","eye","file-export","ellipsis-v","search","plus","info-circle","history","check-circle","exclamation-triangle","unlock-alt","arrows","spinner","undo"],lucide:[{name:"lucide-square-pen",n:42},{name:"lucide-plus",n:27},{name:"lucide-search",n:26},{name:"lucide-x",n:14},{name:"lucide-pin",n:14},{name:"lucide-maximize2",n:9},{name:"lucide-chevron-down",n:8},{name:"lucide-check",n:8}],looseSizes:[{s:"small",n:4},{s:"1x",n:20},{s:"2xl",n:5},{s:"4x",n:4}]}),template:`
      <div>
        <sb-variants title="size" note="md renders the same as lg">
          <sb-cell v-for="s in sizes" :key="s" :label="s"><m-icon name="user" :size="s" /></sb-cell>
        </sb-variants>
        <sb-variants title="Other sizes in the product" note="small is sm. 1x, 2xl and 4x are not in MIcon's size map: Font Awesome uses them as its own sizes, while a Lucide icon falls back to 1rem. type=fas forces Font Awesome here">
          <template v-for="x in looseSizes" :key="x.s">
            <sb-cell :label="x.s + ' ×' + x.n + ' Font Awesome'"><m-icon name="user" type="fas" :size="x.s" /></sb-cell>
            <sb-cell :label="x.s + ' Lucide'"><m-icon name="lucide-square-pen" :size="x.s" /></sb-cell>
          </template>
        </sb-variants>
        <sb-variants title="Lucide names" note="lucide-* names used directly, with how many templates use them">
          <sb-cell v-for="i in lucide" :key="i.name" :label="i.name + ' ×' + i.n" width="170px"><m-icon :name="i.name" size="lg" /></sb-cell>
        </sb-variants>
        <sb-variants title="stroke-width" note="Lucide icons only">
          <sb-cell label="2 (default)"><m-icon name="lucide-square-pen" size="2x" /></sb-cell>
          <sb-cell label="2.75 ×1"><m-icon name="lucide-square-pen" size="2x" stroke-width="2.75" /></sb-cell>
        </sb-variants>
        <sb-variants title="No visible effect" note="used in the product, but they change nothing. variant and disabled are not MIcon props; spin only reaches Font Awesome icons">
          <sb-cell label="variant=default ×16"><m-icon name="pencil" variant="default" size="lg" /></sb-cell>
          <sb-cell label="disabled ×4"><m-icon name="pencil" disabled size="lg" /></sb-cell>
          <sb-cell label="spin on a Lucide icon"><m-icon name="lucide-square-pen" spin size="lg" /></sb-cell>
        </sb-variants>
        <sb-variants title="type" note="applies to Font Awesome icons; Lucide icons ignore it">
          <sb-cell v-for="t in ['fal', 'far', 'fas']" :key="t" :label="t"><m-icon name="star" :type="t" size="2x" /></sb-cell>
        </sb-variants>
        <sb-variants title="rotate">
          <sb-cell v-for="r in [90, 180, 270]" :key="r" :label="String(r)"><m-icon name="chevron-right" :rotate="String(r)" size="2x" /></sb-cell>
        </sb-variants>
        <sb-variants title="flip">
          <sb-cell v-for="f in ['horizontal', 'vertical', 'both']" :key="f" :label="f"><m-icon name="reply" :flip="f" size="2x" /></sb-cell>
        </sb-variants>
        <sb-variants title="Flags" note="fixed-width and border apply to Font Awesome icons">
          <sb-cell label="fixed-width"><m-icon name="star" fixed-width size="2x" /></sb-cell>
          <sb-cell label="border"><m-icon name="star" border size="2x" /></sb-cell>
          <sb-cell label="spin"><m-icon name="spinner-third" spin size="2x" /></sb-cell>
          <sb-cell label="pulse"><m-icon name="spinner-third" pulse size="2x" /></sb-cell>
        </sb-variants>
        <sb-variants title="Product colours" note="class on MIcon, with how many templates use it">
          <sb-cell v-for="c in [
            { cls: 'text-primary', n: 242 },
            { cls: 'text-secondary-red', n: 147 },
            { cls: 'text-neutral-light', n: 100 },
            { cls: 'text-secondary-green', n: 34 },
            { cls: 'text-neutral', n: 21 },
            { cls: 'text-secondary-orange', n: 17 },
            { cls: 'text-neutral-darker', n: 12 },
            { cls: 'text-muted', n: 6 },
            { cls: 'text-secondary-yellow', n: 5 },
          ]" :key="c.cls" :label="c.cls + ' ×' + c.n" width="150px"><m-icon name="user" size="lg" :class="c.cls" /></sb-cell>
        </sb-variants>
        <sb-variants title="Product styles">
          <sb-cell label="action-menu-icon ×201" width="150px"><m-icon name="eye" class="action-menu-icon" /></sb-cell>
          <sb-cell label="sidebar-v2-panel-card-icon ×27" width="190px"><m-icon name="user" class="sidebar-v2-panel-card-icon" /></sb-cell>
          <sb-cell label="sidebar-v2-panel-search-icon ×16" width="210px"><m-icon name="search" class="sidebar-v2-panel-search-icon" /></sb-cell>
          <sb-cell label="fa-spin ×19" width="150px"><m-icon name="spinner-third" class="fa-spin" /></sb-cell>
          <sb-cell label="md-text-lg ×14" width="150px"><m-icon name="pencil" size="1x" class="md-text-lg" /></sb-cell>
          <sb-cell label="md-text-base ×10" width="150px"><m-icon name="pencil" size="1x" class="md-text-base" /></sb-cell>
          <sb-cell label="md-text-regular ×6" width="150px"><m-icon name="pencil" size="1x" class="md-text-regular" /></sb-cell>
          <sb-cell label="detail-text-muted ×11" width="150px"><m-icon name="clock" class="detail-text-muted" /></sb-cell>
        </sb-variants>
        <sb-variants title="Most used in the product">
          <sb-cell v-for="n in common" :key="n" :label="n" width="76px"><m-icon :name="n" size="lg" /></sb-cell>
        </sb-variants>
      </div>`})},o={render:e=>({setup:()=>({args:e,sizes:v}),template:`
      <div style="display: flex; align-items: end; gap: 16px">
        <div v-for="s in sizes" :key="s" style="text-align: center">
          <m-icon v-bind="args" :size="s" />
          <div><small>{{ s }}</small></div>
        </div>
      </div>`})},r={render:()=>({setup:()=>({names:["user","check","times","plus","search","trash","pen","clock","calendar-alt","chevron-down","chevron-right","exclamation-circle","info-circle-outline","times-circle","bell","cog","envelope","star"]}),template:`
      <div style="display: grid; grid-template-columns: repeat(auto-fill, minmax(120px, 1fr)); gap: 16px">
        <div v-for="n in names" :key="n" style="text-align: center">
          <m-icon :name="n" size="2x" />
          <div><small>{{ n }}</small></div>
        </div>
      </div>`})},c={args:{name:"spinner-third",spin:!0,size:"2x"}},t=e=>({parameters:{controls:{disable:!0}},render:()=>({template:`<div style="font-size: 16px">${e}</div>`})}),a=(e,s="i")=>e.querySelector(`[data-testid="${s}"] svg`),d={name:"name renders one svg",...t('<m-icon name="lucide-plus" data-testid="i" /><m-icon name="star" type="fas" data-testid="fa" />'),play:async({canvasElement:e})=>{const s=x(e);await n(s.getByTestId("i").tagName).toBe("I"),await n(s.getByTestId("i")).toHaveClass("anticon"),await n(s.getByTestId("i").querySelectorAll("svg").length).toBe(1),await n(a(e)).toHaveClass("lucide"),await n(a(e,"fa")).toHaveClass("svg-inline--fa")}},m={name:"size changes the glyph size",...t(`<m-icon v-for="s in ['xs', 'sm', 'md', '2x']" :key="s" name="lucide-plus" :size="s" :data-testid="'i-' + s" />`),play:async({canvasElement:e})=>{const s=Y=>Math.round(a(e,`i-${Y}`).getBoundingClientRect().width);await n(s("xs")).toBe(12),await n(s("sm")).toBe(14),await n(s("md")).toBe(16),await n(s("2x")).toBe(32)}},p={name:"No name renders no svg and no error",...t('<m-icon data-testid="i" />'),play:async({canvasElement:e})=>{const s=x(e).getByTestId("i");await n(s).toHaveClass("anticon"),await n(s.querySelector("svg")).toBeNull()}},u={name:"rotate and flip turn a Lucide glyph",...t('<m-icon name="lucide-plus" rotate="90" data-testid="r" /><m-icon name="lucide-plus" flip="horizontal" data-testid="f" />'),play:async({canvasElement:e})=>{await n(a(e,"r").style.transform).toBe("rotate(90deg)"),await n(a(e,"f").style.transform).toBe("scaleX(-1)")}},b={name:"spin applies to Font Awesome only",...t('<m-icon name="star" type="fas" spin data-testid="fa" /><m-icon name="lucide-plus" spin data-testid="lu" />'),play:async({canvasElement:e})=>{await n(a(e,"fa")).toHaveClass("fa-spin"),await n(a(e,"lu")).not.toHaveClass("fa-spin")}},h={name:"tabindex is dropped, other attributes pass through",...t('<m-icon name="lucide-plus" tabindex="0" title="Add" data-testid="i" />'),play:async({canvasElement:e})=>{const s=x(e).getByTestId("i");await n(s.hasAttribute("tabindex")).toBe(!1),await n(s.getAttribute("title")).toBe("Add")}},se=["Playground","AllVariants","Sizes","Gallery","Spin","NameRendersAnSvg","SizeChangesTheGlyph","NoNameRendersNoSvg","RotateAndFlipTransformLucide","SpinReachesFontAwesomeOnly","TabindexIsDropped"];var y,f,g;i.parameters={...i.parameters,docs:{...(y=i.parameters)==null?void 0:y.docs,source:{originalSource:"{}",...(g=(f=i.parameters)==null?void 0:f.docs)==null?void 0:g.source}}};var w,z,S;l.parameters={...l.parameters,docs:{...(w=l.parameters)==null?void 0:w.docs,source:{originalSource:`{
  name: 'All variants',
  parameters: {
    controls: {
      disable: true
    }
  },
  render: () => ({
    setup: () => ({
      sizes: SIZES,
      common: ['pencil', 'trash-alt', 'sync', 'plus-circle', 'copy', 'download', 'filter', 'eye', 'file-export', 'ellipsis-v', 'search', 'plus', 'info-circle', 'history', 'check-circle', 'exclamation-triangle', 'unlock-alt', 'arrows', 'spinner', 'undo'],
      lucide: [{
        name: 'lucide-square-pen',
        n: 42
      }, {
        name: 'lucide-plus',
        n: 27
      }, {
        name: 'lucide-search',
        n: 26
      }, {
        name: 'lucide-x',
        n: 14
      }, {
        name: 'lucide-pin',
        n: 14
      }, {
        name: 'lucide-maximize2',
        n: 9
      }, {
        name: 'lucide-chevron-down',
        n: 8
      }, {
        name: 'lucide-check',
        n: 8
      }],
      looseSizes: [{
        s: 'small',
        n: 4
      }, {
        s: '1x',
        n: 20
      }, {
        s: '2xl',
        n: 5
      }, {
        s: '4x',
        n: 4
      }]
    }),
    template: \`
      <div>
        <sb-variants title="size" note="md renders the same as lg">
          <sb-cell v-for="s in sizes" :key="s" :label="s"><m-icon name="user" :size="s" /></sb-cell>
        </sb-variants>
        <sb-variants title="Other sizes in the product" note="small is sm. 1x, 2xl and 4x are not in MIcon's size map: Font Awesome uses them as its own sizes, while a Lucide icon falls back to 1rem. type=fas forces Font Awesome here">
          <template v-for="x in looseSizes" :key="x.s">
            <sb-cell :label="x.s + ' ×' + x.n + ' Font Awesome'"><m-icon name="user" type="fas" :size="x.s" /></sb-cell>
            <sb-cell :label="x.s + ' Lucide'"><m-icon name="lucide-square-pen" :size="x.s" /></sb-cell>
          </template>
        </sb-variants>
        <sb-variants title="Lucide names" note="lucide-* names used directly, with how many templates use them">
          <sb-cell v-for="i in lucide" :key="i.name" :label="i.name + ' ×' + i.n" width="170px"><m-icon :name="i.name" size="lg" /></sb-cell>
        </sb-variants>
        <sb-variants title="stroke-width" note="Lucide icons only">
          <sb-cell label="2 (default)"><m-icon name="lucide-square-pen" size="2x" /></sb-cell>
          <sb-cell label="2.75 ×1"><m-icon name="lucide-square-pen" size="2x" stroke-width="2.75" /></sb-cell>
        </sb-variants>
        <sb-variants title="No visible effect" note="used in the product, but they change nothing. variant and disabled are not MIcon props; spin only reaches Font Awesome icons">
          <sb-cell label="variant=default ×16"><m-icon name="pencil" variant="default" size="lg" /></sb-cell>
          <sb-cell label="disabled ×4"><m-icon name="pencil" disabled size="lg" /></sb-cell>
          <sb-cell label="spin on a Lucide icon"><m-icon name="lucide-square-pen" spin size="lg" /></sb-cell>
        </sb-variants>
        <sb-variants title="type" note="applies to Font Awesome icons; Lucide icons ignore it">
          <sb-cell v-for="t in ['fal', 'far', 'fas']" :key="t" :label="t"><m-icon name="star" :type="t" size="2x" /></sb-cell>
        </sb-variants>
        <sb-variants title="rotate">
          <sb-cell v-for="r in [90, 180, 270]" :key="r" :label="String(r)"><m-icon name="chevron-right" :rotate="String(r)" size="2x" /></sb-cell>
        </sb-variants>
        <sb-variants title="flip">
          <sb-cell v-for="f in ['horizontal', 'vertical', 'both']" :key="f" :label="f"><m-icon name="reply" :flip="f" size="2x" /></sb-cell>
        </sb-variants>
        <sb-variants title="Flags" note="fixed-width and border apply to Font Awesome icons">
          <sb-cell label="fixed-width"><m-icon name="star" fixed-width size="2x" /></sb-cell>
          <sb-cell label="border"><m-icon name="star" border size="2x" /></sb-cell>
          <sb-cell label="spin"><m-icon name="spinner-third" spin size="2x" /></sb-cell>
          <sb-cell label="pulse"><m-icon name="spinner-third" pulse size="2x" /></sb-cell>
        </sb-variants>
        <sb-variants title="Product colours" note="class on MIcon, with how many templates use it">
          <sb-cell v-for="c in [
            { cls: 'text-primary', n: 242 },
            { cls: 'text-secondary-red', n: 147 },
            { cls: 'text-neutral-light', n: 100 },
            { cls: 'text-secondary-green', n: 34 },
            { cls: 'text-neutral', n: 21 },
            { cls: 'text-secondary-orange', n: 17 },
            { cls: 'text-neutral-darker', n: 12 },
            { cls: 'text-muted', n: 6 },
            { cls: 'text-secondary-yellow', n: 5 },
          ]" :key="c.cls" :label="c.cls + ' ×' + c.n" width="150px"><m-icon name="user" size="lg" :class="c.cls" /></sb-cell>
        </sb-variants>
        <sb-variants title="Product styles">
          <sb-cell label="action-menu-icon ×201" width="150px"><m-icon name="eye" class="action-menu-icon" /></sb-cell>
          <sb-cell label="sidebar-v2-panel-card-icon ×27" width="190px"><m-icon name="user" class="sidebar-v2-panel-card-icon" /></sb-cell>
          <sb-cell label="sidebar-v2-panel-search-icon ×16" width="210px"><m-icon name="search" class="sidebar-v2-panel-search-icon" /></sb-cell>
          <sb-cell label="fa-spin ×19" width="150px"><m-icon name="spinner-third" class="fa-spin" /></sb-cell>
          <sb-cell label="md-text-lg ×14" width="150px"><m-icon name="pencil" size="1x" class="md-text-lg" /></sb-cell>
          <sb-cell label="md-text-base ×10" width="150px"><m-icon name="pencil" size="1x" class="md-text-base" /></sb-cell>
          <sb-cell label="md-text-regular ×6" width="150px"><m-icon name="pencil" size="1x" class="md-text-regular" /></sb-cell>
          <sb-cell label="detail-text-muted ×11" width="150px"><m-icon name="clock" class="detail-text-muted" /></sb-cell>
        </sb-variants>
        <sb-variants title="Most used in the product">
          <sb-cell v-for="n in common" :key="n" :label="n" width="76px"><m-icon :name="n" size="lg" /></sb-cell>
        </sb-variants>
      </div>\`
  })
}`,...(S=(z=l.parameters)==null?void 0:z.docs)==null?void 0:S.source}}};var k,A,B;o.parameters={...o.parameters,docs:{...(k=o.parameters)==null?void 0:k.docs,source:{originalSource:`{
  render: args => ({
    setup: () => ({
      args,
      sizes: SIZES
    }),
    template: \`
      <div style="display: flex; align-items: end; gap: 16px">
        <div v-for="s in sizes" :key="s" style="text-align: center">
          <m-icon v-bind="args" :size="s" />
          <div><small>{{ s }}</small></div>
        </div>
      </div>\`
  })
}`,...(B=(A=o.parameters)==null?void 0:A.docs)==null?void 0:B.source}}};var F,I,L;r.parameters={...r.parameters,docs:{...(F=r.parameters)==null?void 0:F.docs,source:{originalSource:`{
  render: () => ({
    setup: () => ({
      names: ['user', 'check', 'times', 'plus', 'search', 'trash', 'pen', 'clock', 'calendar-alt', 'chevron-down', 'chevron-right', 'exclamation-circle', 'info-circle-outline', 'times-circle', 'bell', 'cog', 'envelope', 'star']
    }),
    template: \`
      <div style="display: grid; grid-template-columns: repeat(auto-fill, minmax(120px, 1fr)); gap: 16px">
        <div v-for="n in names" :key="n" style="text-align: center">
          <m-icon :name="n" size="2x" />
          <div><small>{{ n }}</small></div>
        </div>
      </div>\`
  })
}`,...(L=(I=r.parameters)==null?void 0:I.docs)==null?void 0:L.source}}};var D,T,E;c.parameters={...c.parameters,docs:{...(D=c.parameters)==null?void 0:D.docs,source:{originalSource:`{
  args: {
    name: 'spinner-third',
    spin: true,
    size: '2x'
  }
}`,...(E=(T=c.parameters)==null?void 0:T.docs)==null?void 0:E.source}}};var O,C,N;d.parameters={...d.parameters,docs:{...(O=d.parameters)==null?void 0:O.docs,source:{originalSource:`{
  name: 'name renders one svg',
  ...iconStory('<m-icon name="lucide-plus" data-testid="i" /><m-icon name="star" type="fas" data-testid="fa" />'),
  play: async ({
    canvasElement
  }) => {
    const c = within(canvasElement);
    await expect(c.getByTestId('i').tagName).toBe('I');
    await expect(c.getByTestId('i')).toHaveClass('anticon');
    await expect(c.getByTestId('i').querySelectorAll('svg').length).toBe(1);
    await expect(svgOf(canvasElement)).toHaveClass('lucide');
    // a Font Awesome icon is a different svg
    await expect(svgOf(canvasElement, 'fa')).toHaveClass('svg-inline--fa');
  }
}`,...(N=(C=d.parameters)==null?void 0:C.docs)==null?void 0:N.source}}};var q,R,M;m.parameters={...m.parameters,docs:{...(q=m.parameters)==null?void 0:q.docs,source:{originalSource:`{
  name: 'size changes the glyph size',
  ...iconStory('<m-icon v-for="s in [\\'xs\\', \\'sm\\', \\'md\\', \\'2x\\']" :key="s" name="lucide-plus" :size="s" :data-testid="\\'i-\\' + s" />'),
  play: async ({
    canvasElement
  }) => {
    const w = s => Math.round(svgOf(canvasElement, \`i-\${s}\`).getBoundingClientRect().width);
    await expect(w('xs')).toBe(12);
    await expect(w('sm')).toBe(14);
    await expect(w('md')).toBe(16);
    await expect(w('2x')).toBe(32);
  }
}`,...(M=(R=m.parameters)==null?void 0:R.docs)==null?void 0:M.source}}};var H,_,G;p.parameters={...p.parameters,docs:{...(H=p.parameters)==null?void 0:H.docs,source:{originalSource:`{
  name: 'No name renders no svg and no error',
  ...iconStory('<m-icon data-testid="i" />'),
  play: async ({
    canvasElement
  }) => {
    const i = within(canvasElement).getByTestId('i');
    await expect(i).toHaveClass('anticon');
    await expect(i.querySelector('svg')).toBeNull();
  }
}`,...(G=(_=p.parameters)==null?void 0:_.docs)==null?void 0:G.source}}};var P,W,$;u.parameters={...u.parameters,docs:{...(P=u.parameters)==null?void 0:P.docs,source:{originalSource:`{
  name: 'rotate and flip turn a Lucide glyph',
  ...iconStory('<m-icon name="lucide-plus" rotate="90" data-testid="r" /><m-icon name="lucide-plus" flip="horizontal" data-testid="f" />'),
  play: async ({
    canvasElement
  }) => {
    await expect(svgOf(canvasElement, 'r').style.transform).toBe('rotate(90deg)');
    await expect(svgOf(canvasElement, 'f').style.transform).toBe('scaleX(-1)');
  }
}`,...($=(W=u.parameters)==null?void 0:W.docs)==null?void 0:$.source}}};var U,Z,V;b.parameters={...b.parameters,docs:{...(U=b.parameters)==null?void 0:U.docs,source:{originalSource:`{
  name: 'spin applies to Font Awesome only',
  ...iconStory('<m-icon name="star" type="fas" spin data-testid="fa" /><m-icon name="lucide-plus" spin data-testid="lu" />'),
  play: async ({
    canvasElement
  }) => {
    await expect(svgOf(canvasElement, 'fa')).toHaveClass('fa-spin');
    await expect(svgOf(canvasElement, 'lu')).not.toHaveClass('fa-spin');
  }
}`,...(V=(Z=b.parameters)==null?void 0:Z.docs)==null?void 0:V.source}}};var X,j,K;h.parameters={...h.parameters,docs:{...(X=h.parameters)==null?void 0:X.docs,source:{originalSource:`{
  name: 'tabindex is dropped, other attributes pass through',
  ...iconStory('<m-icon name="lucide-plus" tabindex="0" title="Add" data-testid="i" />'),
  play: async ({
    canvasElement
  }) => {
    const i = within(canvasElement).getByTestId('i');
    await expect(i.hasAttribute('tabindex')).toBe(false);
    await expect(i.getAttribute('title')).toBe('Add');
  }
}`,...(K=(j=h.parameters)==null?void 0:j.docs)==null?void 0:K.source}}};export{l as AllVariants,r as Gallery,d as NameRendersAnSvg,p as NoNameRendersNoSvg,i as Playground,u as RotateAndFlipTransformLucide,m as SizeChangesTheGlyph,o as Sizes,c as Spin,b as SpinReachesFontAwesomeOnly,h as TabindexIsDropped,se as __namedExportsOrder,ne as default};
