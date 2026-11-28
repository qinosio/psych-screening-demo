'use strict';
const measures = [{id:'GENERAL',type:'opening'}, ...seed.measures];
const original = seed.copy;
const editing = false;
const numbered = document.body.dataset.layout === 'numbered';
const $ = id => document.getElementById(id);
const answers = new Map();
const requestedWave = new URLSearchParams(location.search).get('wave');
function phaseOf(measure) {
  if(!['T1','T2','T3'].includes(requestedWave)) return 'T0';
  if(measure.id==='OBVQ' && requestedWave!=='T1') return requestedWave;
  return measure.followForm ? 'follow' : 'T0';
}
let index = 0, page = 'guide', wave = 'T0', noticeTimer, advanceTimer;
function value(key) {
  if (Object.hasOwn(original,key)) return original[key];
  const pos = key.lastIndexOf('|');
  return pos < 0 ? '' : value(key.slice(pos+1));
}
function definitionKey() {
  const variant='OBVQ.'+wave+'Definition';
  return Object.hasOwn(original,variant) ? variant : 'OBVQ.definition';
}
function editable(key,tag='span',css='') { return el(tag,'edit '+css,value(key)); }


function pageKey(side,field){
  return [measures[index].id,wave,side,field].join('|');
}

function itemValue(field){return value(pageKey('item',field));}

function itemEdit(field,tag,css){return editable(pageKey('item',field),tag,css);}

function scoped(key){
  const m=measures[index];
  if(m.id==='OBVQ'&&key==='guide')return 'OBVQ.'+({T0:'answerGuide',T2:'T2AnswerGuide',T3:'T3AnswerGuide'}[wave]||'answerGuide');
  if(wave==='follow'&&m.followForm){
    if(key==='guide')key='followGuide';
    if(key==='prompt'&&m.id==='SAFETY')key='followPrompt';
  }
  return m.id+'.'+key;
}

function el(tag, css, content) {
  const n = document.createElement(tag); if(css) n.className=css; if(content !== undefined)n.textContent=content; return n;
}

function message(text) {clearTimeout(noticeTimer);$('toast').textContent=text;noticeTimer=setTimeout(()=>$('toast').textContent='',2600);}

function withAction(node,action) {
  if(!editing){node.tabIndex=0;node.setAttribute('role','button');node.addEventListener('click',action);node.addEventListener('keydown',e=>{if(e.key===' '||e.key==='Enter'){e.preventDefault();action();}});}
  return node;
}
// Original designs use a 375 × 812 logical coordinate system. The stage scales as one piece.

function place(parent,node,x,y,w,h) {
  Object.assign(node.style,{position:'absolute',left:x+'px',top:y+'px',width:w+'px',height:h+'px'});
  parent.append(node);return node;
}

function art(node,key){
  node.style.backgroundImage='url("'+seed.assets[key]+'")';
  return node;
}

function picture(key,css=''){
  const image=el('img',css);image.src=seed.assets[key];image.alt='';image.draggable=false;return image;
}

function field(parent,key,x,y,w,h,css){
  const box=place(parent,el('div','copy-slot '+css),x,y,w,h);
  const n=itemEdit(key);box.append(n);return n;
}

function card(parent,x,y,w,h,css=''){
  const node=el('div','surface '+css);node.setAttribute('aria-hidden','true');return place(parent,node,x,y,w,h);
}

function actionAt(parent,key,x,y,w,h,action){
  const b=place(parent,el('div','screen-action'),x,y,w,h);
  b.append(itemEdit(key));return withAction(b,action);
}

function systemUI(parent){
  const chrome=el('div','system-ui');chrome.setAttribute('aria-hidden','true');
  const signal=el('div','phone-signal');for(let j=0;j<4;j++)signal.append(el('i'));
  const wifi=el('div','phone-wifi');wifi.append(el('i'),el('i'),el('i'));
  const battery=el('div','phone-battery','40');
  const dots=el('div','wx-dots');dots.append(el('i'),el('i'),el('i'));
  const capsule=el('div','wx-menu');capsule.append(dots,el('div','wx-divider'),el('div','wx-ring'));
  place(chrome,el('span','phone-time','21:06'),39,15,53,21);
  place(chrome,signal,274,20,12,12);place(chrome,wifi,299,18,18,15);place(chrome,battery,324,18,24,14);
  place(chrome,capsule,278,54,86,33);parent.append(chrome);
}

function pageBase(m){
  const parent=art(el('div','native native-question'),'paper');
  place(parent,picture('avatar','fit'),18,49,57,57);
  place(parent,picture('bubble','stretch'),79,59.5,82,42);
  field(parent,'ui.bubble',91,61,66,36,'header-bubble');
  place(parent,picture('book','fit'),174,54,47,47);
  field(parent,'ui.album',172,93,49,14,'header-label');
  place(parent,picture('worker','fit'),230,60,34,34);
  field(parent,'ui.worker',226,93,42,14,'header-label');
  const stage=wave==='T0'?(seed.progressStages[m.id]??0):0;
  if(stage>0)place(parent,el('span','album-count',String(stage)),201,44,18,14);
  place(parent,picture('road','stretch'),39,154,289,24);
  const markerX=53+(84*stage-6*Math.min(stage,1))/2;
  place(parent,el('div','trail-marker'),markerX,151.5,28,28);
  place(parent,picture('walker','fit'),markerX-18,118,53,49);
  return parent;
}

function currentGuide(parent,key=scoped('guide')){
  if(measures[index].noGuide)return;
  const n=field(parent,key,32,185,311,88,'pinned-guide');
  if(!editing){
    n.tabIndex=0;n.setAttribute('role','button');n.setAttribute('aria-label','查看答题说明');
    const open=()=>showPage('guide');
    n.addEventListener('click',open);n.addEventListener('keydown',e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();open();}});
  }
}

function sentence(parent,a,promptKey=scoped('prompt')){
  card(parent,29,277,317,407);
  field(parent,promptKey,45,298,285,61,'open-prompt');
  card(parent,44,378,287,186,'input-surface');
  if(editing)field(parent,'ui.textHint',56,394,219,37,'placeholder-copy');
  else{
    const input=el('textarea','open-response');input.maxLength=500;input.value=a.text;input.placeholder=itemValue('ui.textHint');
    input.setAttribute('aria-label',itemValue(promptKey));place(parent,input,55,394,262,160);
    input.addEventListener('input',()=>a.text=input.value);
  }
  const mic=place(parent,el('button','voice-control'),277,508,44,44);
  mic.type='button';mic.setAttribute('aria-label','语音输入示意');mic.append(picture('mic'));
  mic.addEventListener('click',()=>message('这是录音入口的预览，可以在输入区试打文字。'));
  place(parent,picture('leaf','tip-leaf left'),85,572,15,15);place(parent,picture('leaf','tip-leaf'),275,572,15,15);
  field(parent,'ui.voiceHint',102,568,171,24,'voice-copy');
  actionAt(parent,'ui.next',46,609,283,53,()=>{if(a.text.trim())nextMeasure();else message('可以在输入区试填答案。');});
}

function single(parent,m,a){
  const stack=el('div','single-stack');parent.append(stack);
  const prompt=el('div','single-prompt');prompt.append(itemEdit(scoped('prompt')));stack.append(prompt);
  const list=el('div','single-options');stack.append(list);
  const choices=[];
  function select(i){
    clearTimeout(advanceTimer); advanceTimer=setTimeout(nextMeasure,450);
    a.choices=[i];choices.forEach((node,j)=>{node.classList.toggle('picked',i===j);node.setAttribute('aria-pressed',String(i===j));});
  }
  for(let i=0;i<m.optionCount;i++){
    const row=el('div','choice single-option');row.append(itemEdit(scoped('option.'+i)));
    row.setAttribute('aria-pressed',String(a.choices[0]===i));row.classList.toggle('picked',a.choices[0]===i);
    choices.push(row);withAction(row,()=>select(i));list.append(row);
  }
}

function multiple(parent,m,a){
  card(parent,29,277,317,401);
  field(parent,scoped('prompt'),41,288,293,55,'card-prompt');
  const viewport=place(parent,el('div','multi-scroll'),49,346,279,234);
  viewport.tabIndex=0;viewport.setAttribute('aria-label','可上下滑动查看全部选项');
  const nodes=[];
  const mark=()=>nodes.forEach((v,i)=>{
    const selected=a.choices.includes(i);v.row.classList.toggle('picked',selected);
    v.row.setAttribute('aria-pressed',String(selected));v.tick.textContent=selected?'✓':'';
  });
  function select(i){
    if(a.choices.includes(i))a.choices=a.choices.filter(j=>j!==i);
    else if(m.exclusive.includes(i))a.choices=[i];
    else{
      const next=a.choices.filter(j=>!m.exclusive.includes(j));
      if(m.limit&&next.length>=m.limit){message('最多可选 '+m.limit+' 项');return;}
      a.choices=[...next,i];
    }mark();
  }
  for(let i=0;i<m.optionCount;i++){
    const group=el('div','multi-group'),row=el('div','choice multi-row'),tick=el('span','multi-check');
    row.append(tick,itemEdit(scoped('option.'+i)));nodes.push({row,tick});group.append(row);
    withAction(row,()=>select(i));
    if(i===m.otherIndex){
      if(editing)row.append(itemEdit('ui.otherHint','span','inline-other'));
      else{
        const other=el('input','inline-other');other.type='text';other.value=a.other;other.placeholder=itemValue('ui.otherHint');
        other.setAttribute('aria-label','其他感受');other.addEventListener('click',e=>{e.stopPropagation();if(!a.choices.includes(i))select(i);});other.addEventListener('keydown',e=>e.stopPropagation());
        other.addEventListener('input',()=>a.other=other.value);row.append(other);
      }
    }viewport.append(group);
  }mark();
  field(parent,scoped('itemNote'),38,581,299,20,'selection-note');
  actionAt(parent,'ui.next',46,602,283,53,()=>{
    if(!a.choices.length)message('请先选择一项。');
    else if(a.choices.includes(m.otherIndex)&&!a.other.trim())message('请填写其他感受。');
    else nextMeasure();
  });
}

function sliderPage(parent,m,a){
  card(parent,28,277,320,410);
  card(parent,42,378,291,212,'slider-surface');
  for(const [i,score] of [m.min,(m.min+m.max)/2,m.max].entries()){
    place(parent,el('div','scale-caption',String(score)),[44,144,244][i],519,86,15);
  }
  field(parent,'ui.sliderHelp',86,561,203,24,'slider-help');
  field(parent,scoped('prompt'),37,293,301,68,'card-prompt');
  field(parent,'ui.sliderHint',98,384,179,23,'slider-hint','拖动叶子，选择你的分数');
  const track=place(parent,el('div','range-controls'),46,412,285,99);
  const score=el('output','score'),rail=el('div','rail'),filled=el('div','progress-fill'),leaf=art(el('div','range-leaf'),'thumb');
  rail.append(filled);track.append(rail,score,leaf);
  const ticks=el('div','range-ticks');track.append(ticks);
  const range=el('input','range-input');range.type='range';range.min=String(m.min);range.max=String(m.max);range.step='1';range.value=String(a.slider??7);
  range.setAttribute('aria-label','拖动叶子选择分数');track.append(range);
  function display(){
    const fraction=(Number(range.value)-m.min)/(m.max-m.min),distance=8+fraction*269;
    score.style.left=Math.max(30,Math.min(255,distance))+'px';leaf.style.left=distance+'px';filled.style.width=(100*fraction)+'%';score.textContent=range.value+' 分';
  }
  function change(k){range.value=String(k);a.slider=Number(range.value);display();}
  for(let i=m.min;i<=m.max;i++){
    const tick=el('button','tick',i);tick.type='button';tick.setAttribute('aria-label',i+' 分');tick.addEventListener('click',()=>change(i));ticks.append(tick);
  }
  for(const e of ['input','change','pointerup'])range.addEventListener(e,()=>change(range.value));display();
  for(const [i,k] of ['minLabel','midLabel','maxLabel'].entries()){
    const n=field(parent,scoped(k),[45,143,242][i],538,88,24,'anchor-copy',['完全做不到','中等把握','确定能做到'][i]);
    n.title=itemValue(scoped(k));
  }
  actionAt(parent,'ui.next',43,611,289,53,()=>{if(a.slider===null)message('请拖动叶子或点选分数。');else nextMeasure();});
}

function profilePage(parent,m,a){

  const card=place(parent,el('div','profile-card'),28,278,319,315);
  field(card,scoped('prompt'),12,10,295,35,'plain-prompt');
  const table=place(card,el('div','profile-table'),15,57,287,149);
  for(const k of ['sex','age','grade']){
    const row=el('div','profile-row');row.append(itemEdit('ui.'+k,'span','profile-label'));
    if(editing){
      const cell=el('div','profile-cell');row.append(cell);cell.append(itemEdit('ui.'+k+'Hint','span'));
      if(k==='sex'){
        const det=el('details','sex-menu'),title=el('summary','','›');title.setAttribute('aria-label','修改性别选项');det.append(title);
        const menu=el('div','sex-options');for(let j=0;j<m.optionCount;j++)menu.append(itemEdit(scoped('option.'+j),'div'));det.append(menu);cell.append(det);
      }
    }else{
      let input;
      if(k==='sex'){input=el('select');const none=el('option','',itemValue('ui.sexHint'));none.value='';input.append(none);
        for(let i=0;i<m.optionCount;i++){const o=el('option','',itemValue(scoped('option.'+i)));o.value=String(i);input.append(o);}
      }else{input=el('input');input.placeholder=itemValue('ui.'+k+'Hint');if(k==='age')input.inputMode='numeric';input.maxLength=k==='age'?2:10;}
      input.value=a[k];input.setAttribute('aria-label',itemValue('ui.'+k));input.addEventListener(k==='sex'?'change':'input',()=>a[k]=input.value);row.append(input);
    }table.append(row);
  }
  const b=place(card,el('div','profile-submit'),15,229,287,53);b.append(itemEdit('ui.submit'));withAction(b,()=>{if(a.sex!==''&&a.age&&a.grade.trim())nextMeasure();else message('请填写完整的个人信息。');});
}

function getAnswer(){const id=measures[index].id+((measures[index].followForm||measures[index].id==='OBVQ')?'.'+wave:'');if(!answers.has(id))answers.set(id,{choices:[],text:'',slider:null,other:'',sex:'',age:'',grade:''});return answers.get(id);}

function intro(displayedQuestion){
  const parent=el('div','native native-intro');
  const titleKey=pageKey('guide','ui.guideTitle');
  const backdrop=displayedQuestion.cloneNode(true);backdrop.className+=' behind';backdrop.setAttribute('aria-hidden','true');backdrop.setAttribute('inert','');backdrop.querySelectorAll('[data-copy]').forEach(n=>{n.removeAttribute('data-copy');n.removeAttribute('contenteditable');});
  parent.append(backdrop);
  const entry=place(backdrop,el('div','instruction-entry'),28,216,319,41);
  const caption=el('span','entry-caption');caption.append(picture('instructionIcon'),el('span','',value(titleKey)));
  entry.append(caption,el('span','','点击查看　›'));
  const overlay=el('div','instruction-overlay'),modal=el('div','instruction-modal');
  modal.setAttribute('role','group');modal.setAttribute('aria-label',value(titleKey));
  modal.append(editable(titleKey,'div','instruction-title'),picture('vine','instruction-vine'));
  const body=el('div','instruction-body');
  if(measures[index].id==='OBVQ')body.append(editable(pageKey('guide',definitionKey()),'p','instruction-copy'));
  body.append(editable(pageKey('guide',scoped('guide')),'p','instruction-copy'));
  body.tabIndex=0;body.setAttribute('aria-label','答题说明正文');
  const button=el('div','instruction-confirm');button.append(editable(pageKey('guide','ui.start')));
  withAction(button,()=>{if(measures[index].type==='opening'){go(1,'guide');return;}showPage('item');});
  modal.append(body,button);overlay.append(modal);parent.append(overlay);systemUI(parent);
  return parent;
}

function numberQuestionItems(parent) {
  const prompts = parent.querySelectorAll('.single-prompt, .open-prompt, .card-prompt, .profile-row .profile-label');
  prompts.forEach((prompt, i) => {
    const line = el('span', 'numbered-line');
    if (prompt.classList.contains('profile-label')) {
      prompt.replaceWith(line);
      prompt.classList.remove('profile-label');
      line.classList.add('profile-label');
      line.append(prompt);
    } else {
      const text = prompt.querySelector('.edit');
      prompt.classList.add('numbered-prompt');
      line.append(text);
      prompt.append(line);
    }
    line.prepend(el('span', 'item-number', (i + 1) + '. '));
  });
}

function question(){
  const m=measures[index],parent=pageBase(m);
  currentGuide(parent);const a=getAnswer();
  switch(m.type){
    case 'text':sentence(parent,a);break;
    case 'single':single(parent,m,a);break;
    case 'multi':multiple(parent,m,a);break;
    case 'slider':sliderPage(parent,m,a);break;
    case 'profile':profilePage(parent,m,a);break;
  }if(numbered)numberQuestionItems(parent);systemUI(parent);return parent;
}


function fit() {
  const frame=$('child-screen');
  const scale=frame.clientWidth/375;
  const viewport=document.documentElement.clientHeight/scale;
  const height=Math.max(812,viewport);
  frame.style.height=(height*scale)+'px';
  frame.style.setProperty('--canvas-scale',String(scale));
  frame.style.setProperty('--art-height',height+'px');
  frame.style.setProperty('--visible-height',viewport+'px');
}
function finished() {
  const root=pageBase(measures[index]);
  const overlay=el('div','instruction-overlay'), panel=el('div','instruction-modal');
  const text=el('p','finish-message','已看完全部示例。');
  const again=el('div','instruction-confirm','再看一次');
  withAction(again,()=>{answers.clear();go(0,'guide');});
  panel.append(text,again);overlay.append(panel);root.append(overlay);systemUI(root);
  return root;
}
function render() {
  clearTimeout(advanceTimer);
  const m=measures[index];
  let root;
  if(page==='done')root=finished();
  else if(m.type==='opening'){
    const behind=pageBase({id:'OPEN'});
    currentGuide(behind,'OPEN.guide');sentence(behind,{text:''},'OPEN.prompt');root=intro(behind);
  } else {
    const item=question();
    root=page==='guide'?intro(item):item;
  }
  const frame=$('child-screen');
  frame.setAttribute('aria-label',page==='done'?'示例结束':page==='guide'?'答题说明':value(m.id+'.name'));
  frame.replaceChildren(root);$('toast').textContent='';fit();window.scrollTo(0,0);
}
function go(next,mode) {
  const m=measures[next];
  if(!m)return;
  index=next;wave=phaseOf(m);page=mode==='done'?'done':m.type==='opening'?'guide':m.noGuide?'item':mode;
  const state={measure:m.id,page};
  if(history.state?.measure!==state.measure||history.state?.page!==page)history.pushState(state,'','');
  render();
}
function showPage(mode){go(index,mode);}
function nextMeasure(){if(index+1<measures.length)go(index+1,'guide');else go(index,'done');}
window.addEventListener('popstate',event=>{
  const i=measures.findIndex(m=>m.id===event.state?.measure);
  index=i<0?0:i;wave=phaseOf(measures[index]);page=i<0?'guide':event.state.page;render();
});
window.addEventListener('resize',fit);
if('ResizeObserver' in window)new ResizeObserver(fit).observe(document.documentElement);
history.replaceState({measure:measures[0].id,page:'guide'},'','');
render();

