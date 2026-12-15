(()=>{
'use strict';
const $=id=>document.getElementById(id);
const KEY_DEFS='warehouseDefinitions',KEY_MOVES='warehouseMovements',units=['کارتن','کیلوگرم','رول','پالت','بسته','عدد','تن'];
let definitions=[],movements=[],loaded=false,view='inbound';
const norm=v=>digits(String(v??'')).trim().replace(/[يى]/g,'ی').replace(/ك/g,'ک').replace(/\s+/g,'').toLowerCase();
const digits=v=>String(v??'').replace(/[۰-۹]/g,c=>String('۰۱۲۳۴۵۶۷۸۹'.indexOf(c))).replace(/[٠-٩]/g,c=>String('٠١٢٣٤٥٦٧٨٩'.indexOf(c)));
const today=()=>{try{return window.jalaliDisplay?window.jalaliDisplay(new Date()):new Intl.DateTimeFormat('fa-IR-u-ca-persian',{year:'numeric',month:'2-digit',day:'2-digit'}).format(new Date())}catch(_){return ''}};
const validDate=v=>{const m=digits(v).replace(/[.\-]/g,'/').match(/^(\d{4})\/(\d{1,2})\/(\d{1,2})$/);return !!m&&+m[2]>=1&&+m[2]<=12&&+m[3]>=1&&+m[3]<=31};
const makeId=()=> 'wh_'+Date.now().toString(36)+'_'+Math.random().toString(36).slice(2,8);
const warehouseName=wid=>definitions.find(x=>x.id===wid)?.name||'انبار حذف‌شده';
const node=(tag,cls,value)=>{const x=document.createElement(tag);if(cls)x.className=cls;if(value!==undefined)x.textContent=value;return x};
const field=(label,control)=>{const w=node('div','wh-field');w.append(node('label','',label),control);return w};
const input=(placeholder='',type='text')=>{const x=document.createElement('input');x.type=type;x.placeholder=placeholder;return x};
const button=(label,cls,fn)=>{const b=document.createElement('button');b.type='button';b.className=cls||'';b.textContent=label;b.addEventListener('click',fn);return b};
const unitSelect=()=>{const s=document.createElement('select');s.className='wh-unit';units.forEach(u=>{const o=document.createElement('option');o.value=u;o.textContent=u;s.append(o)});return s};
async function loadData(){definitions=await setting(KEY_DEFS)||[];movements=await setting(KEY_MOVES)||[];if(!Array.isArray(definitions))definitions=[];if(!Array.isArray(movements))movements=[];loaded=true}
async function saveDefs(){await setting(KEY_DEFS,definitions)}
async function saveMoves(){await setting(KEY_MOVES,movements)}
function available(inbound){const result=(inbound.lines||[]).map((line,index)=>({index,item:line.item,unit:line.unit,received:Number(line.qty)||0,remaining:Number(line.qty)||0}));movements.filter(m=>m.direction==='outbound'&&m.sourceInboundId===inbound.id).forEach(m=>(m.lines||[]).forEach(line=>{const x=result[line.sourceLineIndex];if(x)x.remaining=Math.max(0,x.remaining-(Number(line.qty)||0))}));return result}
function openInbound(){return movements.filter(m=>m.direction==='inbound'&&definitions.some(w=>w.id===m.warehouseId)&&available(m).some(x=>x.remaining>0))}
function warehouseOptions(select){select.replaceChildren();const first=document.createElement('option');first.value='';first.textContent='انتخاب انبار';select.append(first);definitions.filter(w=>w.active!==false).forEach(w=>{const o=document.createElement('option');o.value=w.id;o.textContent=w.name+' · '+w.type+' · جایگاه '+w.position;select.append(o)})}
function renderDefinitionList(){const list=$('warehouseDefinitionList'),count=$('warehouseDefinitionCount');if(!list)return;list.replaceChildren();count.textContent=definitions.length.toLocaleString('fa-IR')+' انبار';if(!definitions.length){list.append(node('div','wh-empty','هنوز انباری تعریف نشده است.'));return}definitions.forEach(w=>{const row=node('div','wh-definition-row'),info=node('div','wh-definition-info');info.append(node('strong','',w.name),node('small','',w.type+' · جایگاه '+w.position+(w.active===false?' · غیرفعال':'')));const action=button(w.active===false?'فعال‌سازی':'غیرفعال‌سازی','secondary',async()=>{w.active=w.active===false;await saveDefs();renderDefinitionList()});row.append(info,action);list.append(row)})}
function initDefinitionForm(){const form=$('warehouseDefinitionAdd');if(!form||form.dataset.ready)return;form.dataset.ready='1';form.addEventListener('submit',async e=>{e.preventDefault();const name=digits($('warehouseDefName').value).trim(),type=$('warehouseDefType').value,position=digits($('warehouseDefPosition').value).trim();if(!name||!position){$('warehouseDefStatus').textContent='شماره انبار و شماره جایگاه را کامل کن.';return}if(definitions.some(w=>norm(w.name)===norm(name)&&norm(w.position)===norm(position))){$('warehouseDefStatus').textContent='این انبار با همین جایگاه قبلاً تعریف شده است.';return}definitions.push({id:makeId(),name,type,position,active:true,createdAt:Date.now()});await saveDefs();form.reset();$('warehouseDefStatus').textContent='انبار با موفقیت تعریف شد.';renderDefinitionList()})}
function plateFields(){
 const box=node('div','wh-plate'),suffix=input('۲۱'),middle=input('۵۵۵'),city=input('۲۹');
 const letter=document.createElement('select'),iranLabel=node('span','','ایران'),cityWrap=node('div','wh-plate-city-wrap');
 suffix.className='wh-plate-suffix';middle.className='wh-plate-middle';city.className='wh-plate-city';
 suffix.inputMode=middle.inputMode=city.inputMode='numeric';suffix.maxLength=2;middle.maxLength=3;city.maxLength=2;
 letter.className='wh-plate-letter';letter.setAttribute('aria-label','نوع پلاک / حرف پلاک');letter.style.cssText='width:66px;min-width:66px;padding:10px 3px;text-align:center;font-weight:800';
 const defaults=['ع','K','L','J','سلیمانیه'];
 let custom=[];try{const saved=JSON.parse(localStorage.getItem('gomrokyar_import_plate_letters_v1')||'[]');if(Array.isArray(saved))custom=saved.map(x=>String(x).trim().toUpperCase()).filter(x=>/^[A-Z]$/.test(x)&&!defaults.includes(x))}catch(_){}
 [...new Set(defaults.concat(custom))].forEach(value=>{const option=document.createElement('option');option.value=value;option.textContent=value;letter.append(option)});
 const preview=node('div','wh-plate-preview','پلاک: —');
 cityWrap.style.cssText='flex:1;min-width:0';cityWrap.append(city);
 function mode(){return letter.value}
 function isIran(){return mode()==='ع'}
 function isSul(){return mode()==='سلیمانیه'}
 function refresh(){
  const iran=isIran(),sul=isSul(),iraqi=!iran;
  suffix.classList.toggle('hide',sul);cityWrap.classList.toggle('hide',iraqi);iranLabel.classList.toggle('hide',iraqi);
  middle.maxLength=iran?3:sul?6:5;middle.placeholder=iran?'۵۵۵':sul?'۵ یا ۶ رقم':'۱۲۳۴۵';
  if(iraqi)city.value='';if(sul)suffix.value='';
  updatePreview();
 }
 function persian(value){return String(value).replace(/\d/g,c=>'۰۱۲۳۴۵۶۷۸۹'[Number(c)])}
 function data(){
  const type=mode(),s=digits(suffix.value).replace(/\D/g,'').slice(0,2),m=digits(middle.value).replace(/\D/g,''),c=digits(city.value).replace(/\D/g,'').slice(0,2);
  if(type==='ع'){const ok=s.length===2&&m.length===3&&c.length===2;return {complete:ok,display:ok?persian(c)+'ایران'+persian(m)+'ع'+persian(s):''}}
  if(type==='سلیمانیه'){const ok=m.length===5||m.length===6;return {complete:ok,display:ok?'سلیمانیه '+persian(m):''}}
  const ok=s.length===2&&m.length===5;return {complete:ok,display:ok?persian(s)+type+persian(m):''};
 }
 function updatePreview(){const p=data();preview.textContent='پلاک: '+(p.display||'—')}
 suffix.addEventListener('input',()=>{suffix.value=digits(suffix.value).replace(/\D/g,'').slice(0,2);updatePreview();if(suffix.value.length===2&&!isSul())middle.focus()});
 middle.addEventListener('input',()=>{middle.value=digits(middle.value).replace(/\D/g,'').slice(0,middle.maxLength);updatePreview();if(isIran()&&middle.value.length===3)city.focus()});
 city.addEventListener('input',()=>{city.value=digits(city.value).replace(/\D/g,'').slice(0,2);updatePreview()});
 letter.addEventListener('change',()=>{middle.value='';city.value='';if(isSul())suffix.value='';refresh();if(!isSul())middle.focus()});
 box.append(suffix,letter,middle,iranLabel,cityWrap,preview);refresh();
 box._get=()=>data();
 box._clear=()=>{suffix.value='';middle.value='';city.value='';letter.value='ع';refresh()};
 return box
}
const plateValue=box=>box?box._get():{complete:false,display:''};
function weightFields(){const first=input('توزین اول','number'),second=input('توزین دوم','number');first.min=second.min='0';first.inputMode=second.inputMode='numeric';first.className=second.className='wh-weight';return {first,second,read:()=>({first:Number(digits(first.value)),second:Number(digits(second.value))})}}
function addItemRow(container,mode,source){const row=node('div','wh-item-row'),item=mode==='inbound'?input('شرح قلم کالا'):document.createElement('select');if(mode==='outbound'){const opt=document.createElement('option');opt.value='';opt.textContent='انتخاب قلم از مجوز ورودی';item.append(opt);available(source).forEach(x=>{if(x.remaining<=0)return;const o=document.createElement('option');o.value=String(x.index);o.textContent=x.item+' · '+x.unit+' · مانده '+x.remaining.toLocaleString('fa-IR');item.append(o)})}const unit=mode==='inbound'?unitSelect():node('span','wh-fixed-unit','—'),qty=input('مقدار','number');qty.min='0.001';qty.step='any';qty.inputMode='decimal';qty.className='wh-qty';const remove=button('−','wh-remove',()=>{row.remove();if(mode==='outbound')updateOutboundAvailable()});row.append(field(mode==='inbound'?'شرح کالا':'قلم کالای مجوز ورودی',item),field('واحد',unit),field('تعداد / مقدار',qty),remove);row._get=()=>mode==='inbound'?{item:item.value.trim(),unit:unit.value,qty:Number(digits(qty.value))}:{sourceLineIndex:item.value===''?-1:Number(item.value),qty:Number(digits(qty.value))};row._qty=qty;container.append(row);if(mode==='outbound'){item.addEventListener('change',()=>{const v=available(source)[Number(item.value)];unit.textContent=v?v.unit:'—';updateOutboundAvailable()});qty.addEventListener('input',updateOutboundAvailable)}return row}
function collectInboundLines(container){const rows=[...container.querySelectorAll('.wh-item-row')],merged=new Map();for(const row of rows){const x=row._get();if(!x.item||!Number.isFinite(x.qty)||x.qty<=0)throw Error('شرح کالا و مقدار معتبر را برای تمام ردیف‌ها وارد کن.');const key=norm(x.item)+'|'+x.unit;if(!merged.has(key))merged.set(key,{item:x.item,unit:x.unit,qty:0});merged.get(key).qty+=x.qty}if(!merged.size)throw Error('حداقل یک قلم کالا اضافه کن.');return [...merged.values()]}
function updateOutboundAvailable(){const source=movements.find(m=>m.id===$('whOutSource')?.value),container=$('whOutLines');if(!container||!source)return;const totals=new Map();container.querySelectorAll('.wh-item-row').forEach(row=>{const x=row._get();if(x.sourceLineIndex>=0&&Number.isFinite(x.qty))totals.set(x.sourceLineIndex,(totals.get(x.sourceLineIndex)||0)+x.qty)});container.querySelectorAll('.wh-item-row').forEach(row=>{const x=row._get(),v=available(source)[x.sourceLineIndex];if(v){const remaining=Math.max(0,v.remaining-(totals.get(x.sourceLineIndex)||0)+x.qty);row._qty.max=String(remaining);row._qty.title='موجودی قابل خروج: '+remaining}})}
function renderSourceOptions(){const wh=$('whOutWarehouse')?.value,select=$('whOutSource');if(!select)return;const previous=select.value;select.replaceChildren();const first=document.createElement('option');first.value='';first.textContent='انتخاب مجوز ورود دارای موجودی';select.append(first);openInbound().filter(m=>m.warehouseId===wh).forEach(m=>{const remain=available(m).filter(x=>x.remaining>0).map(x=>x.item+': '+x.remaining+' '+x.unit).join('، '),o=document.createElement('option');o.value=m.id;o.textContent=m.permit+' · '+remain;select.append(o)});if([...select.options].some(o=>o.value===previous))select.value=previous;renderOutboundLines()}
function renderOutboundLines(){const box=$('whOutLines');if(!box)return;box.replaceChildren();const source=movements.find(m=>m.id===$('whOutSource')?.value);if(!source){box.append(node('div','wh-empty','ابتدا انبار و مجوز ورود را انتخاب کن.'));return}if(available(source).some(x=>x.remaining>0))addItemRow(box,'outbound',source);else box.append(node('div','wh-empty','موجودی این مجوز تمام شده است.'));updateOutboundAvailable()}
function renderWarehousePage(){if(!loaded)return;warehouseOptions($('whInWarehouse'));warehouseOptions($('whOutWarehouse'));renderSourceOptions();renderWarehouseHistory()}
function showView(next){view=next;document.querySelectorAll('[data-wh-view]').forEach(b=>b.classList.toggle('active',b.dataset.whView===next));['inbound','outbound','report'].forEach(v=>$('whView_'+v)?.classList.toggle('hide',v!==next));if(next==='outbound')renderSourceOptions();if(next==='report')renderWarehouseHistory()}
function initWarehousePage(){if(!loaded)return;renderWarehousePage();showView(view)}
function setupWarehouseForms(){if($('whInForm')?.dataset.ready)return;const inForm=$('whInForm'),outForm=$('whOutForm');if(!inForm||!outForm)return;$('whInPlate').append(plateFields());$('whOutPlate').append(plateFields());const inWeights=weightFields(),outWeights=weightFields();$('whInWeights').append(field('توزین اول',inWeights.first),field('توزین دوم',inWeights.second));$('whOutWeights').append(field('توزین اول',outWeights.first),field('توزین دوم',outWeights.second));inForm.dataset.ready='1';outForm.dataset.ready='1';$('whInAddLine').onclick=()=>addItemRow($('whInLines'),'inbound');$('whOutAddLine').onclick=()=>{const source=movements.find(m=>m.id===$('whOutSource').value);if(source)addItemRow($('whOutLines'),'outbound',source)};$('whOutWarehouse').addEventListener('change',()=>{$('whOutSource').value='';renderSourceOptions()});$('whOutSource').addEventListener('change',renderOutboundLines);
inForm.addEventListener('submit',async e=>{e.preventDefault();const save=$('whInSave');save.disabled=true;try{const warehouseId=$('whInWarehouse').value,permit=digits($('whInPermit').value).trim(),date=digits($('whInDate').value).trim(),plate=plateValue($('whInPlate').firstChild),w=inWeights.read();if(!definitions.some(x=>x.id===warehouseId))throw Error('انبار را انتخاب کن.');if(!permit)throw Error('شماره مجوز بارگیری ورودی را وارد کن.');if(movements.some(m=>m.direction==='inbound'&&norm(m.permit)===norm(permit)))throw Error('این شماره مجوز قبلاً به‌عنوان ورود به انبار ثبت شده است.');if(!validDate(date))throw Error('تاریخ شمسی را به شکل صحیح وارد کن.');if(!plate.complete)throw Error('شماره پلاک را کامل وارد کن.');if(!w.first||!w.second||w.second<w.first)throw Error('مقادیر توزین را صحیح وارد کن؛ توزین دوم نباید کمتر از اول باشد.');const lines=collectInboundLines($('whInLines'));movements.push({id:makeId(),direction:'inbound',warehouseId,permit,date,plate:plate.display,first:w.first,second:w.second,net:w.second-w.first,lines,createdAt:Date.now()});await saveMoves();inForm.reset();$('whInDate').value=today();$('whInPlate').firstChild._clear();$('whInLines').replaceChildren();addItemRow($('whInLines'),'inbound');$('whInStatus').textContent='ورود به انبار با موفقیت ثبت شد.';renderWarehousePage()}catch(err){$('whInStatus').textContent=err.message||'ثبت ورود انجام نشد.'}finally{save.disabled=false}});
outForm.addEventListener('submit',async e=>{e.preventDefault();const save=$('whOutSave');save.disabled=true;try{const warehouseId=$('whOutWarehouse').value,source=movements.find(m=>m.id===$('whOutSource').value),permit=digits($('whOutPermit').value).trim(),date=digits($('whOutDate').value).trim(),plate=plateValue($('whOutPlate').firstChild),w=outWeights.read();if(!source||source.direction!=='inbound'||source.warehouseId!==warehouseId)throw Error('مجوز ورود معتبر را انتخاب کن.');if(!permit)throw Error('شماره مجوز بارگیری خروجی را وارد کن.');if(!validDate(date))throw Error('تاریخ شمسی را به شکل صحیح وارد کن.');if(!plate.complete)throw Error('پلاک حامل خروجی را کامل وارد کن.');if(!w.first||!w.second||w.second<w.first)throw Error('مقادیر توزین را صحیح وارد کن؛ توزین دوم نباید کمتر از اول باشد.');const rows=[...$('whOutLines').querySelectorAll('.wh-item-row')],requested=new Map(),lines=[];for(const row of rows){const x=row._get();if(x.sourceLineIndex<0||!Number.isFinite(x.qty)||x.qty<=0)throw Error('برای هر ردیف قلم و مقدار خروجی را انتخاب کن.');requested.set(x.sourceLineIndex,(requested.get(x.sourceLineIndex)||0)+x.qty);const line=source.lines[x.sourceLineIndex];if(!line)throw Error('قلم انتخاب‌شده در مجوز ورودی وجود ندارد.');lines.push({sourceLineIndex:x.sourceLineIndex,item:line.item,unit:line.unit,qty:x.qty})}if(!lines.length)throw Error('حداقل یک قلم برای خروج اضافه کن.');const remaining=available(source);for(const [idx,qty] of requested){if(qty>remaining[idx].remaining+1e-9)throw Error('مقدار خروجی از موجودی قلم '+remaining[idx].item+' بیشتر است. مانده: '+remaining[idx].remaining+' '+remaining[idx].unit)}movements.push({id:makeId(),direction:'outbound',warehouseId,sourceInboundId:source.id,sourcePermit:source.permit,permit,date,plate:plate.display,first:w.first,second:w.second,net:w.second-w.first,lines,createdAt:Date.now()});await saveMoves();outForm.reset();$('whOutDate').value=today();$('whOutPlate').firstChild._clear();$('whOutLines').replaceChildren();$('whOutStatus').textContent='خروج از انبار با موفقیت ثبت شد و موجودی مجوز ورودی به‌روزرسانی شد.';renderWarehousePage()}catch(err){$('whOutStatus').textContent=err.message||'ثبت خروج انجام نشد.'}finally{save.disabled=false}});
}

function correctionUnitSelect(value){const s=unitSelect();s.value=value||units[0];return s}
function correctionLineEditor(mode,source,line){
 const row=node('div','wh-item-row wh-correction-row');row.dataset.lineId=line?.id||'';
 let item,unit;
 if(mode==='inbound'){
  item=input('شرح قلم کالا');item.value=line?.item||'';unit=correctionUnitSelect(line?.unit);
 }else{
  item=document.createElement('select');
  const first=document.createElement('option');first.value='';first.textContent='انتخاب قلم از مجوز ورود';item.append(first);
  (source.lines||[]).forEach((x,i)=>{const o=document.createElement('option');o.value=String(i);o.textContent=x.item+' · '+x.unit;item.append(o)});
  item.value=String(line?.sourceLineIndex??'');
  unit=node('span','wh-fixed-unit',line?.unit||'—');
 }
 const qty=input('مقدار','number');qty.min='0.001';qty.step='any';qty.inputMode='decimal';qty.className='wh-qty';qty.value=line?String(line.qty):'';
 const remove=button('حذف قلم','wh-remove',()=>row.remove());
 row.append(field(mode==='inbound'?'شرح کالا':'قلم مجوز ورود',item),field('واحد',unit),field('مقدار',qty),remove);
 row._correctionRead=()=>mode==='inbound'?{item:item.value.trim(),unit:unit.value,qty:Number(digits(qty.value))}:{sourceLineIndex:item.value===''?-1:Number(item.value),qty:Number(digits(qty.value))};
 if(mode==='outbound')item.addEventListener('change',()=>{const x=source.lines[Number(item.value)];unit.textContent=x?x.unit:'—'});
 return row;
}
function correctionCard(title,subtitle,record,mode){
 const card=node('section','wh-report-card'),head=node('div','wh-lines-head');
 head.append(node('h3','',title),node('span','small',subtitle));card.append(head);
 const host=node('div','wh-report-lines');
 (record.lines||[]).forEach((line,i)=>host.append(node('p','',line.item+' · '+line.qty+' '+line.unit)));
 const actions=node('div','wh-actions'),edit=button('ویرایش اقلام','secondary',()=>openCorrectionEditor(record,card,mode));
 actions.append(edit);card.append(host,actions);return card;
}
function openCorrectionEditor(record,card,mode){
 card.querySelector('.wh-correction-editor')?.remove();
 const source=mode==='outbound'?movements.find(x=>x.id===record.sourceInboundId):record;
 if(!source){alert('مجوز ورود مبنای این خروج پیدا نشد.');return}
 // Attach stable identities to inbound lines so outbound references survive edits/reordering.
 (source.lines||[]).forEach((line,i)=>{if(!line.id)line.id=makeId()});
 if(mode==='inbound'){
  movements.filter(x=>x.direction==='outbound'&&x.sourceInboundId===source.id).forEach(out=>(out.lines||[]).forEach(x=>{if(!x.sourceLineId&&source.lines[x.sourceLineIndex])x.sourceLineId=source.lines[x.sourceLineIndex].id}));
 }
 const editor=node('div','wh-correction-editor'),rows=node('div','wh-lines');
 const current=record.lines||[];
 current.forEach(line=>rows.append(correctionLineEditor(mode,source,line)));
 const add=button('＋ افزودن قلم','secondary',()=>rows.append(correctionLineEditor(mode,source,null)));
 const save=button('ذخیره اصلاحات','',async()=>{
  save.disabled=true;
  try{
   const next=[...rows.querySelectorAll('.wh-correction-row')].map(r=>r._correctionRead());
   if(mode==='inbound'&&!next.length)throw Error('مجوز ورود باید حداقل یک قلم داشته باشد.');
   if(next.some(x=>!Number.isFinite(x.qty)||x.qty<=0))throw Error('مقدار همه اقلام باید بیشتر از صفر باشد.');
   if(mode==='inbound'){
    if(next.some(x=>!x.item||!x.unit))throw Error('شرح و واحد تمام اقلام را کامل کن.');
    const old=source.lines;
    // Keep each row's original line ID so deleting a preceding row never changes its identity.
    const originalRows=[...rows.querySelectorAll('.wh-correction-row')];
    const newLines=[];
    originalRows.forEach(r=>{
      const x=r._correctionRead(),id=r.dataset.lineId||makeId();
      newLines.push({id,item:x.item,unit:x.unit,qty:x.qty});
    });
    const exits=movements.filter(x=>x.direction==='outbound'&&x.sourceInboundId===source.id);
    const totals=new Map();
    exits.forEach(out=>(out.lines||[]).forEach(line=>{
      const id=line.sourceLineId||old[line.sourceLineIndex]?.id;
      if(id)totals.set(id,(totals.get(id)||0)+(Number(line.qty)||0));
    }));
    for(const [id,qty] of totals){
      const ni=newLines.findIndex(x=>x.id===id);
      if(ni<0&&qty>0)throw Error('قلمی که از آن خروج ثبت شده قابل حذف نیست؛ ابتدا اقلام خروج وابسته را اصلاح یا حذف کن.');
      if(ni>=0&&qty>newLines[ni].qty+1e-9)throw Error('مقدار ورود قلم «'+newLines[ni].item+'» از مجموع خروج‌های ثبت‌شده کمتر است.');
    }
    const indexById=new Map(newLines.map((x,i)=>[x.id,i]));
    exits.forEach(out=>{
      out.sourcePermit=source.permit;
      out.lines=(out.lines||[]).filter(line=>{
       const id=line.sourceLineId||old[line.sourceLineIndex]?.id;
       if(!indexById.has(id))return false;
       const i=indexById.get(id),base=newLines[i];
       line.sourceLineId=id;line.sourceLineIndex=i;line.item=base.item;line.unit=base.unit;
       return true;
      });
    });
    source.lines=newLines;
   }else{
    const rowsNow=[...rows.querySelectorAll('.wh-correction-row')],requested=new Map(),newLines=[];
    const before=new Map();
    (record.lines||[]).forEach(x=>before.set(x.sourceLineIndex,(before.get(x.sourceLineIndex)||0)+(Number(x.qty)||0)));
    next.forEach((x,i)=>{
      if(x.sourceLineIndex<0||!source.lines[x.sourceLineIndex])throw Error('قلم معتبر از مجوز ورود انتخاب کن.');
      requested.set(x.sourceLineIndex,(requested.get(x.sourceLineIndex)||0)+x.qty);
      const base=source.lines[x.sourceLineIndex];
      newLines.push({sourceLineId:base.id||((base.id=makeId())),sourceLineIndex:x.sourceLineIndex,item:base.item,unit:base.unit,qty:x.qty});
    });
    const remaining=available(source);
    for(const [idx,qty] of requested){
      const allowance=(remaining[idx]?.remaining||0)+(before.get(idx)||0);
      if(qty>allowance+1e-9)throw Error('مقدار خروجی از موجودی مجاز قلم «'+source.lines[idx].item+'» بیشتر است. مانده قابل ثبت: '+allowance+' '+source.lines[idx].unit);
    }
    record.lines=newLines;record.sourcePermit=source.permit;record.warehouseId=source.warehouseId;
   }
   await saveMoves();renderWarehousePage();renderCorrectionResults();
  }catch(e){alert(e.message||'ذخیره اصلاحات انجام نشد.');save.disabled=false}
 });
 const cancel=button('انصراف','secondary',()=>editor.remove());
 editor.append(node('p','hint',mode==='inbound'?'تغییر شرح، واحد یا مقدار ورود، مشخصات خروج‌های وابسته را نیز به‌روزرسانی می‌کند. حذف قلم دارای خروج ثبت‌شده مجاز نیست.':'با تغییر یا حذف اقلام خروجی، موجودی مجوز ورود به‌صورت خودکار دوباره محاسبه می‌شود.'),rows,add,node('div','wh-actions',''),save,cancel);
 card.append(editor);
}
function renderCorrectionResults(){
 const box=$('whCorrectionResults');if(!box)return;box.replaceChildren();
 const q=norm($('whCorrectionSearch')?.value||'');
 if(!q){box.append(node('div','wh-empty','شماره مجوز را وارد و جست‌وجو کن.'));return}
 const ins=movements.filter(x=>x.direction==='inbound'&&norm(x.permit)===q);
 const outs=movements.filter(x=>x.direction==='outbound'&&norm(x.permit)===q);
 const sources=new Map();
 ins.forEach(x=>sources.set(x.id,x));
 outs.forEach(x=>{const s=movements.find(m=>m.id===x.sourceInboundId);if(s)sources.set(s.id,s)});
 if(!sources.size){box.append(node('div','wh-empty','مجوزی با این شماره پیدا نشد.'));return}
 sources.forEach(source=>{
  const inboundMatch=ins.some(x=>x.id===source.id);
  box.append(correctionCard('مجوز ورود '+source.permit,warehouseName(source.warehouseId)+' · '+source.date,source,'inbound'));
  movements.filter(x=>x.direction==='outbound'&&x.sourceInboundId===source.id&&(inboundMatch||outs.some(y=>y.id===x.id))).forEach(out=>{
   box.append(correctionCard('مجوز خروج '+out.permit,'پلاک '+out.plate+' · '+out.date,out,'outbound'));
  });
 });
}
function toggleCorrectionPanel(){
 const panel=$('whCorrectionPanel');if(!panel)return;
 panel.classList.toggle('hide');
 if(!panel.classList.contains('hide')){$('whCorrectionSearch')?.focus();renderCorrectionResults()}
}

function matchingReport(){const q=norm($('whReportSearch')?.value||'');let ins=movements.filter(m=>m.direction==='inbound'),outs=movements.filter(m=>m.direction==='outbound');if(q){const matchIn=ins.filter(m=>norm(m.permit).includes(q)),matchOut=outs.filter(m=>norm(m.permit).includes(q)),ids=new Set(matchIn.map(x=>x.id));matchOut.forEach(x=>ids.add(x.sourceInboundId));ins=ins.filter(x=>ids.has(x.id));outs=outs.filter(x=>ids.has(x.sourceInboundId)&&(!matchOut.length||matchOut.some(y=>y.id===x.id)||matchIn.some(y=>y.id===x.sourceInboundId)))}return {ins,outs}}
function renderWarehouseHistory(){const box=$('whReportResults');if(!box)return;box.replaceChildren();const {ins,outs}=matchingReport();if(!ins.length){box.append(node('div','wh-empty','موردی برای نمایش پیدا نشد.'));return}ins.sort((a,b)=>b.createdAt-a.createdAt).forEach(m=>{const card=node('section','wh-report-card');card.append(node('h3','','مجوز ورود '+m.permit),node('p','', 'تاریخ '+m.date+' · '+warehouseName(m.warehouseId)+' · پلاک '+m.plate));const lines=node('div','wh-report-lines'),remaining=available(m);(m.lines||[]).forEach((line,i)=>lines.append(node('p','',line.item+': ورود '+line.qty+' '+line.unit+' | مانده '+(remaining[i]?.remaining??0)+' '+line.unit)));outs.filter(o=>o.sourceInboundId===m.id).sort((a,b)=>a.createdAt-b.createdAt).forEach(o=>{const detail=node('div','wh-report-out');detail.append(node('strong','','خروج '+o.permit),node('span','',o.date+' · پلاک '+o.plate));(o.lines||[]).forEach(line=>detail.append(node('small','',line.item+': '+line.qty+' '+line.unit)));lines.append(detail)});card.append(lines);box.append(card)})}
function reportRows(){const {ins,outs}=matchingReport(),rows=[['مجوز ورود','تاریخ ورود','شماره انبار','نوع انبار','شماره جایگاه','پلاک ورود','شرح کالا','واحد','مقدار ورودی','مجوز خروج','تاریخ خروج','پلاک خروج','مقدار خروج','مانده']];ins.forEach(i=>{const remaining=available(i),related=outs.filter(o=>o.sourceInboundId===i.id),wh=definitions.find(w=>w.id===i.warehouseId)||{};(i.lines||[]).forEach((line,idx)=>{const matches=related.flatMap(o=>(o.lines||[]).filter(x=>x.sourceLineIndex===idx).map(x=>({o,x})));if(!matches.length)rows.push([i.permit,i.date,warehouseName(i.warehouseId),wh.type||'',wh.position||'',i.plate,line.item,line.unit,String(line.qty),'','','','',String(remaining[idx]?.remaining??0)]);else matches.forEach(({o,x})=>rows.push([i.permit,i.date,warehouseName(i.warehouseId),wh.type||'',wh.position||'',i.plate,line.item,line.unit,String(line.qty),o.permit,o.date,o.plate,String(x.qty),String(remaining[idx]?.remaining??0)]))})});return rows}
function xmlEscape(v){return String(v??'').replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\uFFFE\uFFFF]/g,'').replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;').replace(/'/g,'&apos;')}
async function exportWarehouseExcel(){const rows=reportRows();if(rows.length<=1){alert('برای این مجوز گزارشی وجود ندارد.');return}const col=n=>{let s='';while(n){const r=(n-1)%26;s=String.fromCharCode(65+r)+s;n=Math.floor((n-1)/26)}return s};const sheet='<worksheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main"><sheetData>'+rows.map((r,i)=>'<row r="'+(i+1)+'">'+r.map((v,j)=>'<c r="'+col(j+1)+(i+1)+'" t="inlineStr"><is><t xml:space="preserve">'+xmlEscape(v)+'</t></is></c>').join('')+'</row>').join('')+'</sheetData></worksheet>';const files=[{name:'[Content_Types].xml',data:'<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/xl/workbook.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml"/><Override PartName="/xl/worksheets/sheet1.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/></Types>'},{name:'_rels/.rels',data:'<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="xl/workbook.xml"/></Relationships>'},{name:'xl/workbook.xml',data:'<?xml version="1.0" encoding="UTF-8" standalone="yes"?><workbook xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships"><sheets><sheet name="گزارش انبار" sheetId="1" r:id="rId1"/></sheets></workbook>'},{name:'xl/_rels/workbook.xml.rels',data:'<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/worksheet" Target="worksheets/sheet1.xml"/></Relationships>'},{name:'xl/worksheets/sheet1.xml',data:sheet}];const bytes=await zipStore(files),name='گزارش-انبار-'+new Date().toISOString().slice(0,10)+'.xlsx',mime='application/vnd.openxmlformats-officedocument.spreadsheetml.sheet';if(window.AndroidBridge&&typeof AndroidBridge.saveFile==='function'){let binary='';for(let i=0;i<bytes.length;i+=32768)binary+=String.fromCharCode.apply(null,bytes.subarray(i,Math.min(i+32768,bytes.length)));AndroidBridge.saveFile(name,mime,btoa(binary));alert('فایل اکسل گزارش انبار آماده شد.');return}const blob=new Blob([bytes],{type:mime}),url=URL.createObjectURL(blob),a=document.createElement('a');a.href=url;a.download=name;document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),60000)}
async function boot(){try{await loadData();initDefinitionForm();renderDefinitionList();setupWarehouseForms();$('whInDate').value=today();$('whOutDate').value=today();$('whReportSearch')?.addEventListener('input',renderWarehouseHistory);$('whReportSearchBtn')?.addEventListener('click',renderWarehouseHistory);$('whReportExport')?.addEventListener('click',exportWarehouseExcel);$('whCorrectionToggle')?.addEventListener('click',toggleCorrectionPanel);$('whCorrectionSearch')?.addEventListener('keydown',e=>{if(e.key==='Enter'){e.preventDefault();renderCorrectionResults()}});$('whCorrectionSearchBtn')?.addEventListener('click',renderCorrectionResults);document.querySelectorAll('[data-wh-view]').forEach(b=>b.addEventListener('click',()=>showView(b.dataset.whView)));if($('whInLines')&&!$('whInLines').children.length)addItemRow($('whInLines'),'inbound')}catch(e){console.error('Warehouse module init',e);const status=$('warehouseDefStatus');if(status)status.textContent='بارگذاری انبارها انجام نشد: '+(e.message||e)}}
window.warehouseInitPage=initWarehousePage;
window.warehouseBoot=boot;
})();