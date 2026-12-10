import{r as i,X as le,Y as ce}from"./iframe-B4WXaHM8.js";import"./preload-helper-C1FmrZbK.js";const{fn:de,expect:t,userEvent:n,waitFor:o,within:x}=__STORYBOOK_MODULE_TEST__,T=24*60*60*1e3,we={title:"Data Entry/DatePicker",component:ce,subcomponents:{MTimePicker:le},tags:["autodocs"],parameters:{docs:{description:{component:"\nMDatePicker is the field for choosing a date, or a date and time. It is the product's own picker (built on vue-datepicker-next, `mx-datepicker`), not Ant's date picker, so its popup has a calendar, an optional time panel and a footer with Now and OK. Its value is a timestamp in milliseconds. MTimePicker, shown as a subcomponent, picks a time of day only.\n\nIt does not pick a date range, and it does not accept typed text: the input is read-only and the date comes from the calendar.\n\n**Behaviour**\n\n- Clicking the field opens the calendar.\n- Clicking a day previews it in the field, but nothing is emitted yet. OK commits it: `v-model` gets the timestamp, `change` fires once with `(timestamp, Date)` and the calendar closes.\n- Closing the calendar without OK (click outside) discards the choice: the field goes back to the previous value and no `change` is emitted.\n- The clear icon empties the field and sets `v-model` to `undefined`.\n- A disabled picker does not open and its input is disabled.\n- With `min-date` and `max-date`, days outside the range are disabled and clicking them changes nothing.\n\n**Rules**\n\n- `v-model` is epoch milliseconds (a number). It also accepts a date string, a Date or a moment as input.\n- `show-time` is on by default, so the popup has a time panel and the default display is `DD/MM/YYYY hh:mm A`. Pass `:show-time=\"false\"` for a date-only field; the committed value is then set to the start of that day.\n- Use `date-format` to change the text shown in the field. `format` does not set the display text.\n- Use `min-date` and `max-date` to limit the days, and `disabled-time` for times. The footer Now button commits the current moment and is disabled when today is out of range.\n- For a 12-hour clock pass `show-time` as `{ use12Hours: true, format: 'hh:mm A' }`.\n- MTimePicker is not a v-model component: pass the time text as `value` and read `change`, which carries the formatted string (default `hh:mm A`) and a moment.\n"}}},argTypes:{modelValue:{description:"MDatePicker: the committed date, as epoch milliseconds. Bound with `v-model`. Also accepts a date string, Date or moment."},defaultValue:{description:"MDatePicker: the date the calendar page shows when nothing is selected. It does not fill the field. MTimePicker: passed to the picker as its default time."},defaultPickerValue:{description:"MDatePicker: the date the calendar page opens on when there is no value."},minDate:{control:"date",description:"Earliest selectable day. Days before it are disabled. Compared by day, not by time."},maxDate:{control:"date",description:"Latest selectable day. Days after it are disabled. Compared by day, not by time."},showTime:{description:"Adds the time panel and the \"Select Time\" button. `false` gives a date-only field; an object such as `{ use12Hours: true, format: 'hh:mm A' }` sets the clock. Default `{ use12Hours: false, format: 'HH:mm' }`, which is on."},dateFormat:{description:"The text format shown in the field (moment tokens). Default `DD/MM/YYYY`, or `DD/MM/YYYY hh:mm A` with time."},format:{description:"MDatePicker: does not set the display text (use `dateFormat`); any value only switches the field to the date-and-time format. MTimePicker: the time text format, default `hh:mm A`."},timeFormat:{description:"MDatePicker: decides the 12-hour clock only. A string containing `A` or `a`, or an object with `use12Hours: true`, turns it on. Default 24-hour."},disabledTime:{description:"MDatePicker: function `(date) => boolean` that returns true for times that cannot be chosen."},placeholder:{description:"Hint text shown while empty. Default `Select...`."},allowClear:{description:"Shows a clear icon when a value is set. Default on."},disabled:{description:"Blocks opening and changing the field. Default off."},getPopupContainer:{description:"Function returning the element the popup is rendered into. By default `.__panel` if present, else the page body."},open:{description:"When set, the parent controls whether the popup is open and the picker no longer opens or closes itself. It is read once, when the picker mounts."},defaultOpen:{description:"Opens the popup when the picker mounts."},placement:{description:"Declared in the shared props but not used by the picker."},cancelText:{description:"Declared in the shared props but not used by the picker."},okText:{description:"Declared in the shared props but not used by the picker; the footer button always reads OK."},okType:{description:"Declared in the shared props but not used by the picker."},overlayStyle:{description:"Declared in the shared props but not used by the picker."},value:{description:"MTimePicker: the current time, as text in `format`, a number, a Date or a moment."},use12Hours:{description:"MTimePicker: uses a 12-hour clock with AM/PM. Default on."},autoFocus:{description:"MTimePicker: focuses the input on mount. Default off."},size:{description:"MTimePicker: declared but not applied."},disabledHours:{description:"MTimePicker: function returning the hours (0 to 23) that cannot be chosen."},disabledMinutes:{description:"MTimePicker: function `(hour) => number[]` returning the minutes that cannot be chosen for that hour."}},args:{placeholder:"Select…",allowClear:!0,disabled:!1,showTime:!1,onChange:de()},render:e=>({setup:()=>({args:e,value:i()}),template:`
      <div style="max-width: 320px">
        <m-date-picker v-bind="args" v-model="value" />
        <p style="margin-top: 8px"><small>v-model (epoch ms): {{ value }}</small></p>
      </div>`})},c={},d={name:"All variants",parameters:{controls:{disable:!0}},render:()=>({setup:()=>({date:i(new Date(2026,9,22,9,30).getTime()),time:i("09:30 AM")}),template:`
      <div>
        <sb-variants title="MDatePicker">
          <sb-cell label="empty" width="240px"><m-date-picker placeholder="Select date" /></sb-cell>
          <sb-cell label="with value" width="240px"><m-date-picker v-model="date" /></sb-cell>
          <sb-cell label="show-time" width="240px"><m-date-picker v-model="date" :show-time="{ use12Hours: true, format: 'hh:mm A' }" /></sb-cell>
          <sb-cell label="disabled" width="240px"><m-date-picker v-model="date" disabled /></sb-cell>
          <sb-cell label=":allow-clear=false" width="240px"><m-date-picker v-model="date" :allow-clear="false" /></sb-cell>
          <sb-cell label="date-format=DD/MM/YYYY ×1" width="240px"><m-date-picker v-model="date" date-format="DD/MM/YYYY" /></sb-cell>
        </sb-variants>
        <sb-variants title="MTimePicker">
          <sb-cell label="with value" width="240px"><m-time-picker :value="time" @change="time = $event" /></sb-cell>
          <sb-cell label="disabled" width="240px"><m-time-picker :value="time" disabled /></sb-cell>
        </sb-variants>
      </div>`})},m={args:{showTime:{use12Hours:!0,format:"hh:mm A"}}},p={args:{minDate:Date.now()-3*T,maxDate:Date.now()+7*T},parameters:{docs:{description:{story:"Only dates from 3 days ago to 7 days ahead are selectable."}}}},u={args:{disabled:!0}},h={render:e=>({setup:()=>{const a=i("09:30 AM");return{value:a,onChange:D=>{a.value=D,e.onChange(D)}}},template:`
      <div style="max-width: 320px">
        <m-time-picker :value="value" @change="onChange" />
        <p style="margin-top: 8px"><small>value: {{ value }}</small></p>
      </div>`})},C=new Date(2026,9,15).getTime(),r=()=>document.querySelector(".mx-datepicker-popup"),s=e=>document.querySelector(`.mx-datepicker-popup td.cell[title="2026-10-${String(e).padStart(2,"0")}"]`),l=(e="",a="undefined")=>({parameters:{controls:{disable:!0}},render:()=>({setup:()=>({value:i(a==="undefined"?void 0:C),changes:i(0),OCT:C}),template:`<div style="max-width: 320px"><m-date-picker v-model="value" ${e} @change="changes++" /><p><small>value: <b data-testid="value">{{ value === undefined ? 'none' : new Date(value).toDateString() }}</b> · changes: <b data-testid="changes">{{ changes }}</b></small></p></div>`})}),f=async e=>{await n.click(e.querySelector(".mx-input")),await o(()=>t(r()).not.toBeNull())},w={name:"Click opens the calendar",...l("","oct"),play:async({canvasElement:e})=>{await t(r()).toBeNull(),await f(e),await t(r()).toHaveTextContent("2026")}},me=()=>document.querySelector(".mx-datepicker-popup .mx-btn-primary"),v={name:"Picking a day previews it, OK commits it and closes",...l("","oct"),play:async({canvasElement:e})=>{const a=x(e);await f(e),await n.click(s(20)),await t(e.querySelector(".mx-input").value).toContain("20/10/2026"),await t(a.getByTestId("changes")).toHaveTextContent("0"),await n.click(me()),await o(()=>t(a.getByTestId("value")).toHaveTextContent("Tue Oct 20 2026")),await t(a.getByTestId("changes")).toHaveTextContent("1"),await o(()=>t(r()).toBeNull(),{timeout:3e3})}},b={name:"Closing without OK discards the choice",...l("","oct"),play:async({canvasElement:e})=>{const a=x(e);await f(e),await n.click(s(20)),await n.click(document.body),await o(()=>t(r()).toBeNull(),{timeout:3e3}),await t(a.getByTestId("value")).toHaveTextContent("Thu Oct 15 2026"),await t(a.getByTestId("changes")).toHaveTextContent("0"),await o(()=>t(e.querySelector(".mx-input").value).toContain("15/10/2026"))}},y={name:"Clear empties the value",...l("","oct"),play:async({canvasElement:e})=>{const a=x(e);await n.hover(e.querySelector(".mx-datepicker")),await n.click(e.querySelector(".mx-icon-clear")),await o(()=>t(a.getByTestId("value")).toHaveTextContent("none"))}},g={name:"Disabled does not open",...l("disabled","oct"),play:async({canvasElement:e})=>{await n.click(e.querySelector(".mx-datepicker")),await new Promise(a=>setTimeout(a,400)),await t(r()).toBeNull(),await t(e.querySelector(".mx-input")).toBeDisabled()}},k={name:"min-date and max-date disable the other days",...l(':min-date="new Date(2026, 9, 10).getTime()" :max-date="new Date(2026, 9, 20).getTime()"',"oct"),play:async({canvasElement:e})=>{const a=x(e);await f(e),await t(s(5)).toHaveClass("disabled"),await t(s(25)).toHaveClass("disabled"),await t(s(15)).not.toHaveClass("disabled"),await n.click(s(5)),await t(a.getByTestId("changes")).toHaveTextContent("0")}},ve=["DateOnly","AllVariants","DateTime","MinMax","Disabled","TimePicker","OpensACalendarOnClick","PickingADayThenOkCommits","ClosingWithoutOkDiscardsTheChoice","ClearEmptiesTheValue","DisabledDoesNotOpen","MinAndMaxDisableTheRest"];var M,P,S;c.parameters={...c.parameters,docs:{...(M=c.parameters)==null?void 0:M.docs,source:{originalSource:"{}",...(S=(P=c.parameters)==null?void 0:P.docs)==null?void 0:S.source}}};var H,O,A;d.parameters={...d.parameters,docs:{...(H=d.parameters)==null?void 0:H.docs,source:{originalSource:`{
  name: 'All variants',
  parameters: {
    controls: {
      disable: true
    }
  },
  render: () => ({
    setup: () => ({
      date: ref(new Date(2026, 9, 22, 9, 30).getTime()),
      time: ref('09:30 AM')
    }),
    template: \`
      <div>
        <sb-variants title="MDatePicker">
          <sb-cell label="empty" width="240px"><m-date-picker placeholder="Select date" /></sb-cell>
          <sb-cell label="with value" width="240px"><m-date-picker v-model="date" /></sb-cell>
          <sb-cell label="show-time" width="240px"><m-date-picker v-model="date" :show-time="{ use12Hours: true, format: 'hh:mm A' }" /></sb-cell>
          <sb-cell label="disabled" width="240px"><m-date-picker v-model="date" disabled /></sb-cell>
          <sb-cell label=":allow-clear=false" width="240px"><m-date-picker v-model="date" :allow-clear="false" /></sb-cell>
          <sb-cell label="date-format=DD/MM/YYYY ×1" width="240px"><m-date-picker v-model="date" date-format="DD/MM/YYYY" /></sb-cell>
        </sb-variants>
        <sb-variants title="MTimePicker">
          <sb-cell label="with value" width="240px"><m-time-picker :value="time" @change="time = $event" /></sb-cell>
          <sb-cell label="disabled" width="240px"><m-time-picker :value="time" disabled /></sb-cell>
        </sb-variants>
      </div>\`
  })
}`,...(A=(O=d.parameters)==null?void 0:O.docs)==null?void 0:A.source}}};var Y,B,E;m.parameters={...m.parameters,docs:{...(Y=m.parameters)==null?void 0:Y.docs,source:{originalSource:`{
  args: {
    showTime: {
      use12Hours: true,
      format: 'hh:mm A'
    }
  }
}`,...(E=(B=m.parameters)==null?void 0:B.docs)==null?void 0:E.source}}};var I,q,_;p.parameters={...p.parameters,docs:{...(I=p.parameters)==null?void 0:I.docs,source:{originalSource:`{
  args: {
    minDate: Date.now() - 3 * DAY,
    maxDate: Date.now() + 7 * DAY
  },
  parameters: {
    docs: {
      description: {
        story: 'Only dates from 3 days ago to 7 days ahead are selectable.'
      }
    }
  }
}`,...(_=(q=p.parameters)==null?void 0:q.docs)==null?void 0:_.source}}};var N,F,K;u.parameters={...u.parameters,docs:{...(N=u.parameters)==null?void 0:N.docs,source:{originalSource:`{
  args: {
    disabled: true
  }
}`,...(K=(F=u.parameters)==null?void 0:F.docs)==null?void 0:K.source}}};var V,$,R;h.parameters={...h.parameters,docs:{...(V=h.parameters)==null?void 0:V.docs,source:{originalSource:`{
  render: args => ({
    setup: () => {
      const value = ref('09:30 AM');
      const onChange = formatted => {
        value.value = formatted;
        args.onChange(formatted);
      };
      return {
        value,
        onChange
      };
    },
    template: \`
      <div style="max-width: 320px">
        <m-time-picker :value="value" @change="onChange" />
        <p style="margin-top: 8px"><small>value: {{ value }}</small></p>
      </div>\`
  })
}`,...(R=($=h.parameters)==null?void 0:$.docs)==null?void 0:R.source}}};var W,U,j;w.parameters={...w.parameters,docs:{...(W=w.parameters)==null?void 0:W.docs,source:{originalSource:`{
  name: 'Click opens the calendar',
  ...picker('', 'oct'),
  play: async ({
    canvasElement
  }) => {
    await expect(panel()).toBeNull();
    await openPanel(canvasElement);
    await expect(panel()).toHaveTextContent('2026');
  }
}`,...(j=(U=w.parameters)==null?void 0:U.docs)==null?void 0:j.source}}};var L,z,X;v.parameters={...v.parameters,docs:{...(L=v.parameters)==null?void 0:L.docs,source:{originalSource:`{
  name: 'Picking a day previews it, OK commits it and closes',
  ...picker('', 'oct'),
  play: async ({
    canvasElement
  }) => {
    const canvas = within(canvasElement);
    await openPanel(canvasElement);
    await userEvent.click(cell(20));
    await expect(canvasElement.querySelector('.mx-input').value).toContain('20/10/2026');
    // Nothing is emitted until OK
    await expect(canvas.getByTestId('changes')).toHaveTextContent('0');
    await userEvent.click(okButton());
    await waitFor(() => expect(canvas.getByTestId('value')).toHaveTextContent('Tue Oct 20 2026'));
    await expect(canvas.getByTestId('changes')).toHaveTextContent('1');
    await waitFor(() => expect(panel()).toBeNull(), {
      timeout: 3000
    });
  }
}`,...(X=(z=v.parameters)==null?void 0:z.docs)==null?void 0:X.source}}};var G,J,Q;b.parameters={...b.parameters,docs:{...(G=b.parameters)==null?void 0:G.docs,source:{originalSource:`{
  name: 'Closing without OK discards the choice',
  ...picker('', 'oct'),
  play: async ({
    canvasElement
  }) => {
    const canvas = within(canvasElement);
    await openPanel(canvasElement);
    await userEvent.click(cell(20));
    await userEvent.click(document.body);
    await waitFor(() => expect(panel()).toBeNull(), {
      timeout: 3000
    });
    await expect(canvas.getByTestId('value')).toHaveTextContent('Thu Oct 15 2026');
    await expect(canvas.getByTestId('changes')).toHaveTextContent('0');
    await waitFor(() => expect(canvasElement.querySelector('.mx-input').value).toContain('15/10/2026'));
  }
}`,...(Q=(J=b.parameters)==null?void 0:J.docs)==null?void 0:Q.source}}};var Z,ee,te;y.parameters={...y.parameters,docs:{...(Z=y.parameters)==null?void 0:Z.docs,source:{originalSource:`{
  name: 'Clear empties the value',
  ...picker('', 'oct'),
  play: async ({
    canvasElement
  }) => {
    const canvas = within(canvasElement);
    await userEvent.hover(canvasElement.querySelector('.mx-datepicker'));
    await userEvent.click(canvasElement.querySelector('.mx-icon-clear'));
    await waitFor(() => expect(canvas.getByTestId('value')).toHaveTextContent('none'));
  }
}`,...(te=(ee=y.parameters)==null?void 0:ee.docs)==null?void 0:te.source}}};var ae,ne,se;g.parameters={...g.parameters,docs:{...(ae=g.parameters)==null?void 0:ae.docs,source:{originalSource:`{
  name: 'Disabled does not open',
  ...picker('disabled', 'oct'),
  play: async ({
    canvasElement
  }) => {
    await userEvent.click(canvasElement.querySelector('.mx-datepicker'));
    await new Promise(r => setTimeout(r, 400));
    await expect(panel()).toBeNull();
    await expect(canvasElement.querySelector('.mx-input')).toBeDisabled();
  }
}`,...(se=(ne=g.parameters)==null?void 0:ne.docs)==null?void 0:se.source}}};var ie,oe,re;k.parameters={...k.parameters,docs:{...(ie=k.parameters)==null?void 0:ie.docs,source:{originalSource:`{
  name: 'min-date and max-date disable the other days',
  ...picker(':min-date="new Date(2026, 9, 10).getTime()" :max-date="new Date(2026, 9, 20).getTime()"', 'oct'),
  play: async ({
    canvasElement
  }) => {
    const canvas = within(canvasElement);
    await openPanel(canvasElement);
    await expect(cell(5)).toHaveClass('disabled');
    await expect(cell(25)).toHaveClass('disabled');
    await expect(cell(15)).not.toHaveClass('disabled');
    await userEvent.click(cell(5));
    await expect(canvas.getByTestId('changes')).toHaveTextContent('0');
  }
}`,...(re=(oe=k.parameters)==null?void 0:oe.docs)==null?void 0:re.source}}};export{d as AllVariants,y as ClearEmptiesTheValue,b as ClosingWithoutOkDiscardsTheChoice,c as DateOnly,m as DateTime,u as Disabled,g as DisabledDoesNotOpen,k as MinAndMaxDisableTheRest,p as MinMax,w as OpensACalendarOnClick,v as PickingADayThenOkCommits,h as TimePicker,ve as __namedExportsOrder,we as default};
