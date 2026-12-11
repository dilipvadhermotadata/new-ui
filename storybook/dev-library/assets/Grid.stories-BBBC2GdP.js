import{h as Q,i as X}from"./iframe-B4WXaHM8.js";import"./preload-helper-C1FmrZbK.js";const{expect:l,within:r}=__STORYBOOK_MODULE_TEST__,i="background: var(--color-primary, #111c2c); color: #fff; padding: 12px; text-align: center; border-radius: 4px",le={title:"Layout/Grid",component:X,subcomponents:{MCol:Q},tags:["autodocs"],parameters:{docs:{description:{component:"12-column grid. `MCol` sizes (`size`, `offset`, `xs`…`xxl`) are doubled onto the 24-column ant grid.\n\nIt does not arrange a single row or column of items with a gap (that is **Flex** or **Stack**) and it does not cap the page width (that is **Container**).\n\n**Behaviour**\n- Static output: it has no events, no v-model and no states.\n- `MRow` is a flex row that wraps. `MCol` `size` is a share of 12: size 6 is half the row, 4 a third, 3 a quarter. A row holds 12; a column that does not fit moves to the next line.\n- `offset`, `push`, `pull` and `order` use the same 12-column scale; `offset` leaves empty columns before this one.\n- `xs`, `sm`, `md`, `lg`, `xl` and `xxl` set the size from that window width up and replace `size` there (Ant's breakpoints: 576, 768, 992, 1200 and 1600px). They follow the window width, not the width of the parent. Each takes a number, or an object with `span`, `offset`, `push` and `pull`, on the same 12-column scale.\n- A column without `size` shares the free space with the other such columns. `autoSize` makes it only as wide as its content.\n- `gutter` on `MRow` is the horizontal gap in px between columns (a number, or an object keyed by breakpoint; the default is xs 8, sm 24, md 12, lg 12). `align` sets vertical alignment (`center` is mapped to `middle`) and `justify` sets how the columns spread when the row is not full.\n- `MRow` declares `type` but does not use it, and `size` is not an `MRow` prop.\n\n**Rules**\n- Put `MCol` directly inside `MRow`, and keep the sizes in a row adding up to 12.\n- Use the grid for page and form layouts that must line up across rows; use Flex for a single toolbar or button row.\n- Set sizes for the smallest window first and add `sm` to `xxl` only where the layout must change.\n- Do not use `span` on `MCol`; it is an Ant prop on the 24-column scale and is not doubled. Use `size`.\n- Use the same `gutter` for every row in one form."}}},argTypes:{align:{control:"select",options:[void 0,"top","center","bottom"],description:"MRow: vertical alignment of the columns. center is mapped to middle."},justify:{control:"select",options:[void 0,"start","end","center","space-around","space-between"],description:"MRow: how the columns are spread along the row when it is not full."},gutter:{control:"number",description:"MRow: horizontal gap between columns in px, or an object per breakpoint. Default is xs 8, sm 24, md 12, lg 12."},type:{control:!1,description:'MRow: declared for compatibility with the old API ("flex") but not read; it changes nothing.'},size:{control:!1,description:"MCol: width as a share of 12 columns (6 is half the row). Replaced by a breakpoint prop at its width."},offset:{control:!1,description:"MCol: empty columns to leave before this column, on the 12-column scale."},push:{control:!1,description:"MCol: shifts the column to the right by this many columns, without moving the others."},pull:{control:!1,description:"MCol: shifts the column to the left by this many columns, without moving the others."},order:{control:!1,description:"MCol: visual order in the row; lower numbers come first."},xs:{control:!1,description:"MCol: size from the xs breakpoint (0px and up). A number of 12 columns, or an object such as { span, offset }."},sm:{control:!1,description:"MCol: size from 576px up. Number or object."},md:{control:!1,description:"MCol: size from 768px up. Number or object."},lg:{control:!1,description:"MCol: size from 992px up. Number or object."},xl:{control:!1,description:"MCol: size from 1200px up. Number or object."},xxl:{control:!1,description:"MCol: size from 1600px up. Number or object."},autoSize:{control:!1,description:"MCol: size to the content instead of sharing the free space. Default off."}},args:{gutter:16},render:e=>({setup:()=>({args:e,cell:i}),template:`
      <m-row v-bind="args">
        <m-col :size="4"><div :style="cell">size 4</div></m-col>
        <m-col :size="4"><div :style="cell">size 4</div></m-col>
        <m-col :size="4"><div :style="cell">size 4</div></m-col>
      </m-row>`})},a={},n={name:"All variants",parameters:{controls:{disable:!0}},render:()=>({setup:()=>({cell:i,tall:`${i}; height: 64px`,aligns:["top","center","bottom"],justifies:["start","end","center","space-around","space-between"],gutters:[0,8,12,16,24,28]}),template:`
      <div>
        <sb-variants title="MCol size" note="12-column scale" column>
          <m-row v-for="n in [12, 6, 4, 3, 2, 1]" :key="n" :gutter="8">
            <m-col v-for="i in Math.floor(12 / n)" :key="i" :size="n" style="margin-bottom: 8px"><div :style="cell">{{ n }}</div></m-col>
          </m-row>
        </sb-variants>
        <sb-variants title="MCol size, uneven splits" note="the other splits the product uses" column>
          <sb-cell v-for="p in [[8, 4], [10, 2], [9, 3], [7, 5]]" :key="p[0]" :label="p[0] + ' + ' + p[1]"><m-row :gutter="8"><m-col :size="p[0]"><div :style="cell">{{ p[0] }}</div></m-col><m-col :size="p[1]"><div :style="cell">{{ p[1] }}</div></m-col></m-row></sb-cell>
        </sb-variants>
        <sb-variants title="MCol breakpoints" note="sm ×173, lg ×116, xl ×24, xxl ×18, md ×15. Also a 12-column scale, and they replace size at that width; resize the window to see them change" column>
          <sb-cell label=":sm=6 :lg=4"><m-row :gutter="8"><m-col v-for="i in 3" :key="i" :sm="6" :lg="4"><div :style="cell" style="margin-bottom: 8px">sm 6 / lg 4</div></m-col></m-row></sb-cell>
          <sb-cell label=":size=12 :md=6 :xl=4"><m-row :gutter="8"><m-col v-for="i in 3" :key="i" :size="12" :md="6" :xl="4"><div :style="cell" style="margin-bottom: 8px">size 12 / md 6 / xl 4</div></m-col></m-row></sb-cell>
          <sb-cell label=":lg=6 :xxl=3"><m-row :gutter="8"><m-col v-for="i in 4" :key="i" :lg="6" :xxl="3"><div :style="cell" style="margin-bottom: 8px">lg 6 / xxl 3</div></m-col></m-row></sb-cell>
        </sb-variants>
        <sb-variants title="MCol span" note="span ×79 is not an MCol prop. It reaches ant through $attrs, so it is on ant's 24-column scale and is not doubled" column>
          <sb-cell label=":span=12 is half a row"><m-row :gutter="8"><m-col :span="12"><div :style="cell">span 12</div></m-col></m-row></sb-cell>
          <sb-cell label=":size=12 is a full row"><m-row :gutter="8"><m-col :size="12"><div :style="cell">size 12</div></m-col></m-row></sb-cell>
        </sb-variants>
        <sb-variants title="Product styles" note="class on MCol, with how many templates use it" column>
          <sb-cell label="m-align-button ×72: pushes a column's buttons to the right"><m-row :gutter="8"><m-col :size="6" class="m-align-button"><m-button variant="default" class="mr-2">Cancel</m-button><m-button>Save</m-button></m-col></m-row></sb-cell>
        </sb-variants>
        <sb-variants title="MCol placement" column>
          <sb-cell label="offset 3"><m-row :gutter="8"><m-col :size="6" :offset="3"><div :style="cell">6</div></m-col></m-row></sb-cell>
          <sb-cell label="push / pull"><m-row :gutter="8"><m-col :size="8" :push="4"><div :style="cell">8, push 4</div></m-col><m-col :size="4" :pull="8"><div :style="cell">4, pull 8</div></m-col></m-row></sb-cell>
          <sb-cell label="order"><m-row :gutter="8"><m-col :size="4" :order="3"><div :style="cell">first, order 3</div></m-col><m-col :size="4" :order="1"><div :style="cell">second, order 1</div></m-col><m-col :size="4" :order="2"><div :style="cell">third, order 2</div></m-col></m-row></sb-cell>
          <sb-cell label="auto-size"><m-row :gutter="8"><m-col auto-size><div :style="cell">auto-size</div></m-col><m-col><div :style="cell">fills remaining</div></m-col></m-row></sb-cell>
        </sb-variants>
        <sb-variants title="MRow gutter" column>
          <sb-cell label="not set: xs 8, sm 24, md and lg 12"><m-row><m-col v-for="i in 4" :key="i" :size="3"><div :style="cell">3</div></m-col></m-row></sb-cell>
          <sb-cell v-for="g in gutters" :key="g" :label="String(g)"><m-row :gutter="g"><m-col v-for="i in 4" :key="i" :size="3"><div :style="cell">3</div></m-col></m-row></sb-cell>
          <sb-cell label="[12, 12]: horizontal, vertical ×16"><m-row :gutter="[12, 12]"><m-col v-for="i in 4" :key="i" :size="6"><div :style="cell">6</div></m-col></m-row></sb-cell>
        </sb-variants>
        <sb-variants title="MRow justify" column>
          <sb-cell v-for="j in justifies" :key="j" :label="j"><m-row :justify="j" :gutter="8"><m-col v-for="i in 3" :key="i" :size="2"><div :style="cell">2</div></m-col></m-row></sb-cell>
        </sb-variants>
        <sb-variants title="MRow align" column>
          <sb-cell v-for="a in aligns" :key="a" :label="a"><m-row :align="a" :gutter="8"><m-col :size="3"><div :style="tall">tall</div></m-col><m-col :size="3"><div :style="cell">short</div></m-col></m-row></sb-cell>
          <sb-cell label="middle ×10: same as center, which MRow maps to middle"><m-row align="middle" :gutter="8"><m-col :size="3"><div :style="tall">tall</div></m-col><m-col :size="3"><div :style="cell">short</div></m-col></m-row></sb-cell>
        </sb-variants>
        <sb-variants title="MRow, no visible effect" note="used in the product, but they change nothing: MRow declares type and never reads it, and size is not an MRow prop" column>
          <sb-cell label="type=flex ×3"><m-row type="flex" :gutter="8"><m-col :size="6"><div :style="cell">6</div></m-col><m-col :size="6"><div :style="cell">6</div></m-col></m-row></sb-cell>
          <sb-cell label=":size=12 ×13"><m-row :size="12" :gutter="8"><m-col :size="6"><div :style="cell">6</div></m-col><m-col :size="6"><div :style="cell">6</div></m-col></m-row></sb-cell>
        </sb-variants>
      </div>`})},c={render:e=>({setup:()=>({args:e,cell:i}),template:`
      <div style="display: flex; flex-direction: column; gap: 12px">
        <m-row v-bind="args">
          <m-col :size="6"><div :style="cell">6</div></m-col>
          <m-col :size="6"><div :style="cell">6</div></m-col>
        </m-row>
        <m-row v-bind="args">
          <m-col :size="3"><div :style="cell">3</div></m-col>
          <m-col :size="6" :offset="3"><div :style="cell">6, offset 3</div></m-col>
        </m-row>
        <m-row v-bind="args">
          <m-col auto-size><div :style="cell">auto-size</div></m-col>
          <m-col><div :style="cell">fills remaining</div></m-col>
        </m-row>
      </div>`})},m={render:e=>({setup:()=>({args:e,cell:i}),template:`
      <m-row v-bind="args">
        <m-col v-for="i in 4" :key="i" :xs="12" :md="6" :lg="3">
          <div :style="cell" style="margin-bottom: 8px">xs 12 / md 6 / lg 3</div>
        </m-col>
      </m-row>`})},d={name:"Form layout",parameters:{controls:{disable:!0}},render:()=>({template:`
      <div style="max-width: 672px">
        <m-form layout="vertical">
          <m-row :gutter="16">
            <m-col :size="12"><m-form-item :required="false" label="Full name"><m-input placeholder="John Doe" /></m-form-item></m-col>
          </m-row>
          <m-row :gutter="16">
            <m-col :size="6"><m-form-item :required="false" label="Email"><m-input placeholder="john@example.com" /></m-form-item></m-col>
            <m-col :size="6"><m-form-item :required="false" label="Phone"><m-input placeholder="+1 (555) 000-0000" /></m-form-item></m-col>
          </m-row>
          <m-row :gutter="16">
            <m-col :size="12"><m-form-item :required="false" label="Address"><m-input placeholder="123 Main St" /></m-form-item></m-col>
          </m-row>
          <m-row :gutter="16">
            <m-col :size="6"><m-form-item :required="false" label="City"><m-input placeholder="New York" /></m-form-item></m-col>
            <m-col :size="6"><m-form-item :required="false" label="Zip code"><m-input placeholder="10001" /></m-form-item></m-col>
          </m-row>
          <template #submit><span /></template>
        </m-form>
      </div>`})},o=(e,t)=>e.querySelector(`[data-col="${t}"]`).getBoundingClientRect(),s=e=>({parameters:{controls:{disable:!0}},render:()=>({template:`<div style="width: 600px">${e}</div>`})}),u={name:"size is a share of 12 columns",...s('<m-row :gutter="0" data-testid="row"><m-col :size="6" data-col="half">6</m-col><m-col :size="3" data-col="quarter">3</m-col><m-col :size="3" data-col="quarter2">3</m-col></m-row>'),play:async({canvasElement:e})=>{const t=r(e).getByTestId("row").getBoundingClientRect().width;await l(o(e,"half").width).toBe(t/2),await l(o(e,"quarter").width).toBe(t/4),await l(o(e,"quarter2").left).toBe(o(e,"quarter").right)}},p={name:"columns that do not fit wrap to the next line",...s('<m-row :gutter="0"><m-col :size="8" data-col="a">8</m-col><m-col :size="8" data-col="b">8</m-col></m-row>'),play:async({canvasElement:e})=>{await l(o(e,"b").top).toBeGreaterThan(o(e,"a").top)}},w={name:"offset leaves empty columns",...s('<m-row :gutter="0" data-testid="row"><m-col :size="3" :offset="3" data-col="c">3</m-col></m-row>'),play:async({canvasElement:e})=>{const t=r(e).getByTestId("row").getBoundingClientRect();await l(o(e,"c").left-t.left).toBe(t.width/4)}},v={name:"xl replaces size from 1200px up",...s('<m-row :gutter="0" data-testid="row"><m-col :size="12" :xl="6" data-col="c">12 / xl 6</m-col></m-row>'),play:async({canvasElement:e})=>{const t=r(e).getByTestId("row").getBoundingClientRect().width,H=window.innerWidth>=1200?t/2:t;await l(o(e,"c").width).toBe(H)}},g={name:"gutter pads each column",...s('<m-row :gutter="16" data-testid="row"><m-col :size="6" data-col="c">6</m-col></m-row>'),play:async({canvasElement:e})=>{await l(getComputedStyle(e.querySelector('[data-col="c"]')).paddingLeft).toBe("8px"),await l(getComputedStyle(r(e).getByTestId("row")).marginLeft).toBe("-8px")}},b={name:"justify and align place the columns",...s('<m-row :gutter="0" justify="end" align="center" data-testid="row" style="height: 100px"><m-col :size="3" data-col="c"><div style="height: 20px">3</div></m-col></m-row>'),play:async({canvasElement:e})=>{const t=r(e).getByTestId("row");await l(getComputedStyle(t).justifyContent).toBe("flex-end"),await l(getComputedStyle(t).alignItems).toBe("center"),await l(Math.round(o(e,"c").right)).toBe(Math.round(t.getBoundingClientRect().right))}},oe=["Playground","AllVariants","Mixed","Responsive","FormLayout","SizeIsAShareOfTwelve","ColumnsWrapPastTwelve","OffsetLeavesEmptyColumns","BreakpointReplacesSize","GutterIsPaddingPerColumn","JustifyAndAlign"];var h,f,y;a.parameters={...a.parameters,docs:{...(h=a.parameters)==null?void 0:h.docs,source:{originalSource:"{}",...(y=(f=a.parameters)==null?void 0:f.docs)==null?void 0:y.source}}};var z,x,M;n.parameters={...n.parameters,docs:{...(z=n.parameters)==null?void 0:z.docs,source:{originalSource:`{
  name: 'All variants',
  parameters: {
    controls: {
      disable: true
    }
  },
  render: () => ({
    setup: () => ({
      cell,
      tall: \`\${cell}; height: 64px\`,
      aligns: ['top', 'center', 'bottom'],
      justifies: ['start', 'end', 'center', 'space-around', 'space-between'],
      gutters: [0, 8, 12, 16, 24, 28]
    }),
    template: \`
      <div>
        <sb-variants title="MCol size" note="12-column scale" column>
          <m-row v-for="n in [12, 6, 4, 3, 2, 1]" :key="n" :gutter="8">
            <m-col v-for="i in Math.floor(12 / n)" :key="i" :size="n" style="margin-bottom: 8px"><div :style="cell">{{ n }}</div></m-col>
          </m-row>
        </sb-variants>
        <sb-variants title="MCol size, uneven splits" note="the other splits the product uses" column>
          <sb-cell v-for="p in [[8, 4], [10, 2], [9, 3], [7, 5]]" :key="p[0]" :label="p[0] + ' + ' + p[1]"><m-row :gutter="8"><m-col :size="p[0]"><div :style="cell">{{ p[0] }}</div></m-col><m-col :size="p[1]"><div :style="cell">{{ p[1] }}</div></m-col></m-row></sb-cell>
        </sb-variants>
        <sb-variants title="MCol breakpoints" note="sm ×173, lg ×116, xl ×24, xxl ×18, md ×15. Also a 12-column scale, and they replace size at that width; resize the window to see them change" column>
          <sb-cell label=":sm=6 :lg=4"><m-row :gutter="8"><m-col v-for="i in 3" :key="i" :sm="6" :lg="4"><div :style="cell" style="margin-bottom: 8px">sm 6 / lg 4</div></m-col></m-row></sb-cell>
          <sb-cell label=":size=12 :md=6 :xl=4"><m-row :gutter="8"><m-col v-for="i in 3" :key="i" :size="12" :md="6" :xl="4"><div :style="cell" style="margin-bottom: 8px">size 12 / md 6 / xl 4</div></m-col></m-row></sb-cell>
          <sb-cell label=":lg=6 :xxl=3"><m-row :gutter="8"><m-col v-for="i in 4" :key="i" :lg="6" :xxl="3"><div :style="cell" style="margin-bottom: 8px">lg 6 / xxl 3</div></m-col></m-row></sb-cell>
        </sb-variants>
        <sb-variants title="MCol span" note="span ×79 is not an MCol prop. It reaches ant through $attrs, so it is on ant's 24-column scale and is not doubled" column>
          <sb-cell label=":span=12 is half a row"><m-row :gutter="8"><m-col :span="12"><div :style="cell">span 12</div></m-col></m-row></sb-cell>
          <sb-cell label=":size=12 is a full row"><m-row :gutter="8"><m-col :size="12"><div :style="cell">size 12</div></m-col></m-row></sb-cell>
        </sb-variants>
        <sb-variants title="Product styles" note="class on MCol, with how many templates use it" column>
          <sb-cell label="m-align-button ×72: pushes a column's buttons to the right"><m-row :gutter="8"><m-col :size="6" class="m-align-button"><m-button variant="default" class="mr-2">Cancel</m-button><m-button>Save</m-button></m-col></m-row></sb-cell>
        </sb-variants>
        <sb-variants title="MCol placement" column>
          <sb-cell label="offset 3"><m-row :gutter="8"><m-col :size="6" :offset="3"><div :style="cell">6</div></m-col></m-row></sb-cell>
          <sb-cell label="push / pull"><m-row :gutter="8"><m-col :size="8" :push="4"><div :style="cell">8, push 4</div></m-col><m-col :size="4" :pull="8"><div :style="cell">4, pull 8</div></m-col></m-row></sb-cell>
          <sb-cell label="order"><m-row :gutter="8"><m-col :size="4" :order="3"><div :style="cell">first, order 3</div></m-col><m-col :size="4" :order="1"><div :style="cell">second, order 1</div></m-col><m-col :size="4" :order="2"><div :style="cell">third, order 2</div></m-col></m-row></sb-cell>
          <sb-cell label="auto-size"><m-row :gutter="8"><m-col auto-size><div :style="cell">auto-size</div></m-col><m-col><div :style="cell">fills remaining</div></m-col></m-row></sb-cell>
        </sb-variants>
        <sb-variants title="MRow gutter" column>
          <sb-cell label="not set: xs 8, sm 24, md and lg 12"><m-row><m-col v-for="i in 4" :key="i" :size="3"><div :style="cell">3</div></m-col></m-row></sb-cell>
          <sb-cell v-for="g in gutters" :key="g" :label="String(g)"><m-row :gutter="g"><m-col v-for="i in 4" :key="i" :size="3"><div :style="cell">3</div></m-col></m-row></sb-cell>
          <sb-cell label="[12, 12]: horizontal, vertical ×16"><m-row :gutter="[12, 12]"><m-col v-for="i in 4" :key="i" :size="6"><div :style="cell">6</div></m-col></m-row></sb-cell>
        </sb-variants>
        <sb-variants title="MRow justify" column>
          <sb-cell v-for="j in justifies" :key="j" :label="j"><m-row :justify="j" :gutter="8"><m-col v-for="i in 3" :key="i" :size="2"><div :style="cell">2</div></m-col></m-row></sb-cell>
        </sb-variants>
        <sb-variants title="MRow align" column>
          <sb-cell v-for="a in aligns" :key="a" :label="a"><m-row :align="a" :gutter="8"><m-col :size="3"><div :style="tall">tall</div></m-col><m-col :size="3"><div :style="cell">short</div></m-col></m-row></sb-cell>
          <sb-cell label="middle ×10: same as center, which MRow maps to middle"><m-row align="middle" :gutter="8"><m-col :size="3"><div :style="tall">tall</div></m-col><m-col :size="3"><div :style="cell">short</div></m-col></m-row></sb-cell>
        </sb-variants>
        <sb-variants title="MRow, no visible effect" note="used in the product, but they change nothing: MRow declares type and never reads it, and size is not an MRow prop" column>
          <sb-cell label="type=flex ×3"><m-row type="flex" :gutter="8"><m-col :size="6"><div :style="cell">6</div></m-col><m-col :size="6"><div :style="cell">6</div></m-col></m-row></sb-cell>
          <sb-cell label=":size=12 ×13"><m-row :size="12" :gutter="8"><m-col :size="6"><div :style="cell">6</div></m-col><m-col :size="6"><div :style="cell">6</div></m-col></m-row></sb-cell>
        </sb-variants>
      </div>\`
  })
}`,...(M=(x=n.parameters)==null?void 0:x.docs)==null?void 0:M.source}}};var C,S,k;c.parameters={...c.parameters,docs:{...(C=c.parameters)==null?void 0:C.docs,source:{originalSource:`{
  render: args => ({
    setup: () => ({
      args,
      cell
    }),
    template: \`
      <div style="display: flex; flex-direction: column; gap: 12px">
        <m-row v-bind="args">
          <m-col :size="6"><div :style="cell">6</div></m-col>
          <m-col :size="6"><div :style="cell">6</div></m-col>
        </m-row>
        <m-row v-bind="args">
          <m-col :size="3"><div :style="cell">3</div></m-col>
          <m-col :size="6" :offset="3"><div :style="cell">6, offset 3</div></m-col>
        </m-row>
        <m-row v-bind="args">
          <m-col auto-size><div :style="cell">auto-size</div></m-col>
          <m-col><div :style="cell">fills remaining</div></m-col>
        </m-row>
      </div>\`
  })
}`,...(k=(S=c.parameters)==null?void 0:S.docs)==null?void 0:k.source}}};var B,R,j;m.parameters={...m.parameters,docs:{...(B=m.parameters)==null?void 0:B.docs,source:{originalSource:`{
  render: args => ({
    setup: () => ({
      args,
      cell
    }),
    template: \`
      <m-row v-bind="args">
        <m-col v-for="i in 4" :key="i" :xs="12" :md="6" :lg="3">
          <div :style="cell" style="margin-bottom: 8px">xs 12 / md 6 / lg 3</div>
        </m-col>
      </m-row>\`
  })
}`,...(j=(R=m.parameters)==null?void 0:R.docs)==null?void 0:j.source}}};var q,A,T;d.parameters={...d.parameters,docs:{...(q=d.parameters)==null?void 0:q.docs,source:{originalSource:`{
  name: 'Form layout',
  parameters: {
    controls: {
      disable: true
    }
  },
  render: () => ({
    template: \`
      <div style="max-width: 672px">
        <m-form layout="vertical">
          <m-row :gutter="16">
            <m-col :size="12"><m-form-item :required="false" label="Full name"><m-input placeholder="John Doe" /></m-form-item></m-col>
          </m-row>
          <m-row :gutter="16">
            <m-col :size="6"><m-form-item :required="false" label="Email"><m-input placeholder="john@example.com" /></m-form-item></m-col>
            <m-col :size="6"><m-form-item :required="false" label="Phone"><m-input placeholder="+1 (555) 000-0000" /></m-form-item></m-col>
          </m-row>
          <m-row :gutter="16">
            <m-col :size="12"><m-form-item :required="false" label="Address"><m-input placeholder="123 Main St" /></m-form-item></m-col>
          </m-row>
          <m-row :gutter="16">
            <m-col :size="6"><m-form-item :required="false" label="City"><m-input placeholder="New York" /></m-form-item></m-col>
            <m-col :size="6"><m-form-item :required="false" label="Zip code"><m-input placeholder="10001" /></m-form-item></m-col>
          </m-row>
          <template #submit><span /></template>
        </m-form>
      </div>\`
  })
}`,...(T=(A=d.parameters)==null?void 0:A.docs)==null?void 0:T.source}}};var E,I,O;u.parameters={...u.parameters,docs:{...(E=u.parameters)==null?void 0:E.docs,source:{originalSource:`{
  name: 'size is a share of 12 columns',
  ...gridStory('<m-row :gutter="0" data-testid="row"><m-col :size="6" data-col="half">6</m-col><m-col :size="3" data-col="quarter">3</m-col><m-col :size="3" data-col="quarter2">3</m-col></m-row>'),
  play: async ({
    canvasElement
  }) => {
    const row = within(canvasElement).getByTestId('row').getBoundingClientRect().width;
    await expect(cellOf(canvasElement, 'half').width).toBe(row / 2);
    await expect(cellOf(canvasElement, 'quarter').width).toBe(row / 4);
    await expect(cellOf(canvasElement, 'quarter2').left).toBe(cellOf(canvasElement, 'quarter').right);
  }
}`,...(O=(I=u.parameters)==null?void 0:I.docs)==null?void 0:O.source}}};var D,P,_;p.parameters={...p.parameters,docs:{...(D=p.parameters)==null?void 0:D.docs,source:{originalSource:`{
  name: 'columns that do not fit wrap to the next line',
  ...gridStory('<m-row :gutter="0"><m-col :size="8" data-col="a">8</m-col><m-col :size="8" data-col="b">8</m-col></m-row>'),
  play: async ({
    canvasElement
  }) => {
    await expect(cellOf(canvasElement, 'b').top).toBeGreaterThan(cellOf(canvasElement, 'a').top);
  }
}`,...(_=(P=p.parameters)==null?void 0:P.docs)==null?void 0:_.source}}};var L,F,N;w.parameters={...w.parameters,docs:{...(L=w.parameters)==null?void 0:L.docs,source:{originalSource:`{
  name: 'offset leaves empty columns',
  ...gridStory('<m-row :gutter="0" data-testid="row"><m-col :size="3" :offset="3" data-col="c">3</m-col></m-row>'),
  play: async ({
    canvasElement
  }) => {
    const row = within(canvasElement).getByTestId('row').getBoundingClientRect();
    await expect(cellOf(canvasElement, 'c').left - row.left).toBe(row.width / 4);
  }
}`,...(N=(F=w.parameters)==null?void 0:F.docs)==null?void 0:N.source}}};var G,$,J;v.parameters={...v.parameters,docs:{...(G=v.parameters)==null?void 0:G.docs,source:{originalSource:`{
  name: 'xl replaces size from 1200px up',
  ...gridStory('<m-row :gutter="0" data-testid="row"><m-col :size="12" :xl="6" data-col="c">12 / xl 6</m-col></m-row>'),
  play: async ({
    canvasElement
  }) => {
    const row = within(canvasElement).getByTestId('row').getBoundingClientRect().width;
    // Ant reads the window width, so the expected share depends on where this story runs
    const expected = window.innerWidth >= 1200 ? row / 2 : row;
    await expect(cellOf(canvasElement, 'c').width).toBe(expected);
  }
}`,...(J=($=v.parameters)==null?void 0:$.docs)==null?void 0:J.source}}};var U,W,Y;g.parameters={...g.parameters,docs:{...(U=g.parameters)==null?void 0:U.docs,source:{originalSource:`{
  name: 'gutter pads each column',
  ...gridStory('<m-row :gutter="16" data-testid="row"><m-col :size="6" data-col="c">6</m-col></m-row>'),
  play: async ({
    canvasElement
  }) => {
    await expect(getComputedStyle(canvasElement.querySelector('[data-col="c"]')).paddingLeft).toBe('8px');
    // the row pulls itself out by the same amount so the content still lines up with the parent
    await expect(getComputedStyle(within(canvasElement).getByTestId('row')).marginLeft).toBe('-8px');
  }
}`,...(Y=(W=g.parameters)==null?void 0:W.docs)==null?void 0:Y.source}}};var V,Z,K;b.parameters={...b.parameters,docs:{...(V=b.parameters)==null?void 0:V.docs,source:{originalSource:`{
  name: 'justify and align place the columns',
  ...gridStory('<m-row :gutter="0" justify="end" align="center" data-testid="row" style="height: 100px"><m-col :size="3" data-col="c"><div style="height: 20px">3</div></m-col></m-row>'),
  play: async ({
    canvasElement
  }) => {
    const row = within(canvasElement).getByTestId('row');
    await expect(getComputedStyle(row).justifyContent).toBe('flex-end');
    await expect(getComputedStyle(row).alignItems).toBe('center');
    await expect(Math.round(cellOf(canvasElement, 'c').right)).toBe(Math.round(row.getBoundingClientRect().right));
  }
}`,...(K=(Z=b.parameters)==null?void 0:Z.docs)==null?void 0:K.source}}};export{n as AllVariants,v as BreakpointReplacesSize,p as ColumnsWrapPastTwelve,d as FormLayout,g as GutterIsPaddingPerColumn,b as JustifyAndAlign,c as Mixed,w as OffsetLeavesEmptyColumns,a as Playground,m as Responsive,u as SizeIsAShareOfTwelve,oe as __namedExportsOrder,le as default};
