(()=>{
'use strict';
if(window.__hsjMapExamReview20261210)return;window.__hsjMapExamReview20261210=true;
const norm=s=>String(s??'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').trim().toUpperCase();
const uuid=s=>/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(String(s));
const active=x=>!!x&&x.active===true&&x.stage==='mapa_cirurgico'&&!/SUSPENS|CANCEL|NEGAD|REALIZADA/.test(norm(x.patient_status));
const ready=x=>active(x)&&!!x.surgery_date&&x.exam_pending===false;
const checked=x=>ready(x)&&x.map_exam_review?.status==='checked'&&uuid(x.map_exam_review.by)&&!!x.map_exam_review.at&&Number.isFinite(Date.parse(x.map_exam_review.at));
const signed=()=>!!uid&&S.profile?.approved===true&&!document.getElementById('shell')?.classList.contains('hide');
const node=(tag,label,cls)=>{const el=document.createElement(tag);if(label!==undefined)el.textContent=label;if(cls)el.className=cls;return el};
const style=node('style');style.textContent='.map-print-v11 .hsj-exam-check{display:flex;align-items:center;flex-wrap:wrap;gap:4px;margin-top:5px;font-size:11px}.map-print-v11 .hsj-exam-check .hsj-exam-label{display:inline-block;border:1px solid #d8a044;background:#fff2d8;color:#844800;padding:3px 6px;border-radius:5px;font-weight:800;line-height:1.2;white-space:normal}.map-print-v11 .hsj-exam-check[data-state=checked] .hsj-exam-label{background:#e1f5e9;border-color:#76bc97;color:#116b3c}.map-print-v11 .hsj-exam-check .hsj-exam-btn{padding:3px 6px;font-size:11px;border-radius:5px;color:#15517a;border:1px solid #b6d0e3;background:white}.map-print-v11 .hsj-exam-check .hsj-exam-meta{flex-basis:100%;font-size:10px;color:#61758a}.map-print-v11 tr[data-hsj-exam-pending=true] td.hsj-exam-patient{box-shadow:inset 3px 0 #d68a19}.map-print-v11 .hsj-exam-check button:disabled{opacity:.5;cursor:wait}@media print{.map-print-v11 .hsj-exam-check{display:block!important;margin-top:3px!important;font-size:9px!important}.map-print-v11 .hsj-exam-check .hsj-exam-label{display:inline-block!important;font-size:8px!important;padding:2px 4px!important;border:1px solid currentColor!important;print-color-adjust:exact;-webkit-print-color-adjust:exact}.map-print-v11 .hsj-exam-check .hsj-exam-meta,.map-print-v11 .hsj-exam-check button{display:none!important}}';document.head.append(style);
let scheduled=false,busy=false,printing=false;
const fields='id,active,stage,surgery_date,patient_status,exam_pending,map_exam_review,updated_at';
function identify(tr,heads,patients){
 const explicit=tr.dataset.hsjOrderPatient||tr.querySelector('.hsj-order-input')?.dataset.patientId;
 if(uuid(explicit))return patients.get(explicit)||null;
 const actions=[...tr.querySelectorAll('button[onclick]')].map(b=>b.getAttribute('onclick')||'');
 const ids=new Set(actions.map(a=>a.match(/^(?:editPatient|editMapPatient|hsjMapaDireto)\(['"]([0-9a-f-]{36})['"]\)/i)?.[1]).filter(uuid));
 if(ids.size===1)return patients.get([...ids][0])||null;
 if(ids.size>1)return null;
 const index=heads.findIndex(h=>h==='PACIENTE'||h==='NOME'||h==='NOME DO PACIENTE');
 const n=tr.cells[index]?.querySelector('b')?.textContent||tr.cells[index]?.firstChild?.textContent||'';
 if(!n.trim())return null;
 let candidates=[...patients.values()].filter(x=>norm(x.patient_name)===norm(n));
 const d=heads.findIndex(h=>h==='DATA CIRURGIA'||h==='DATA DA CIRURGIA');
 const p=heads.indexOf('PROCEDIMENTO');
 if(d>=0)candidates=candidates.filter(x=>{const dt=String(x.surgery_date||'');const cell=String(tr.cells[d]?.textContent||'');return dt&&(cell.includes(dt)||cell.includes(dt.split('-').reverse().join('/')))});
 if(p>=0)candidates=candidates.filter(x=>norm(tr.cells[p]?.textContent)===norm(x.procedure_name));
 return candidates.length===1?candidates[0]:null;
}
function targets(){
 if(S.view!=='mapa_cirurgico'||!signed())return [];
 const root=document.querySelector('#content .map-print-v11');if(!root)return [];
 const patients=new Map((S.rows||[]).filter(active).map(x=>[String(x.id),x])),out=[];
 for(const table of root.querySelectorAll('table')){
  if(table.closest('#hsjHistoricoMapaSection,#hsjMapaDiaHistorico,#hsjOrdemMapaSection,#hsj-map-actions-repair'))continue;
  const heads=[...table.querySelectorAll('thead th')].map(t=>norm(t.textContent));
  const i=heads.findIndex(h=>h==='PACIENTE'||h==='NOME'||h==='NOME DO PACIENTE');
  if(i<0||!heads.includes('PROCEDIMENTO'))continue;
  for(const tr of table.querySelectorAll('tbody tr')){
   const cell=tr.cells[i];if(!cell||tr.cells.length<2||cell.colSpan>1)continue;
   const x=identify(tr,heads,patients);
   if(!x){if(tr.dataset.hsjOrderPatient||tr.querySelector('button[onclick^="editPatient("],button[onclick^="editMapPatient("]'))continue;}
   out.push({tr,cell,x});
  }
 }
 return out;
}
function draw(){
 scheduled=false;
 for(const {tr,cell,x} of targets()){
  const isChecked=checked(x),status=isChecked?'checked':'pending',label=isChecked?'✓ EXAMES CONFERIDOS':'! EXAMES PENDENTES';
  let wrap=cell.querySelector('.hsj-exam-check');
  const key=[x?.id||'',status,x?.updated_at||'',x?.exam_pending===true?'yes':'no',Object.hasOwn(x||{},'map_exam_review')?'schema':'missing',busy?'busy':'idle'].join('|');
  if(wrap?.dataset.key===key)continue;
  if(!wrap){wrap=node('div',undefined,'hsj-exam-check');cell.append(wrap);}
  wrap.dataset.key=key;wrap.dataset.state=status;cell.classList.add('hsj-exam-patient');tr.dataset.hsjExamPending=String(!isChecked);
  wrap.replaceChildren(node('span',label,'hsj-exam-label'));
  if(!x){wrap.append(node('span','Cadastro não identificado com segurança.','hsj-exam-meta'));continue;}
  if(!Object.hasOwn(x,'map_exam_review')){wrap.append(node('span','Atualize o mapa para carregar a checagem.','hsj-exam-meta'));continue;}
  if(isChecked){const at=new Date(x.map_exam_review.at).toLocaleString('pt-BR',{timeZone:'America/Maceio'});wrap.append(node('span','Conferido em '+at,'hsj-exam-meta'));}
  else if(x.exam_pending===true)wrap.append(node('span','Checklist detalhado possui pendências.','hsj-exam-meta'));
  const btn=node('button',isChecked?'Reabrir checagem':x.exam_pending===true?'Ver exames':'Checar exames','btn small hsj-exam-btn');btn.type='button';btn.disabled=busy||!x.surgery_date||!x.updated_at;btn.onclick=()=>x.exam_pending===true?openDetails(x.id):confirmReview(x.id);wrap.append(btn);
 }
}
function queue(){if(!scheduled){scheduled=true;requestAnimationFrame(draw);}}
function openDetails(id){if(typeof window.editExamsV6==='function')window.editExamsV6(id);else alert('Há pendências no checklist detalhado. Confira a aba Exames.');}
async function confirmReview(id){
 if(busy||!signed()||S.view!=='mapa_cirurgico')return;
 const x=S.rows.find(p=>p.id===id);if(!ready(x)||!x.updated_at||!Object.hasOwn(x,'map_exam_review'))return alert('Confira o agendamento e as pendências no checklist antes de marcar a checagem.');
 const undo=checked(x);const message=undo?'Reabrir a checagem de exames deste agendamento?':'Confirma que os exames necessários foram analisados pela equipe responsável e que não há pendência de exames para este agendamento?\n\nA checagem não representa liberação cirúrgica ou anestésica.';
 if(!confirm((x.patient_name||'Paciente')+' — '+(x.surgery_date||'')+'\n\n'+message))return;
 busy=true;draw();try{
  const path='/rest/v1/surgeries?id=eq.'+encodeURIComponent(id)+'&active=eq.true&stage=eq.mapa_cirurgico&updated_at=eq.'+encodeURIComponent(x.updated_at)+'&select='+fields;
  const result=await api(path,{method:'PATCH',headers:{Prefer:'return=representation'},body:JSON.stringify({map_exam_review:undo?null:{status:'checked'},updated_by:uid})});
  if(!Array.isArray(result)||result.length!==1||result[0].id!==id||(undo?result[0].map_exam_review!==null:!checked(result[0])))throw Error('O servidor não confirmou a alteração. Atualize o mapa; o registro pode ter sido modificado em outro computador.');
  const i=S.rows.findIndex(p=>p.id===id&&p.updated_at===x.updated_at);if(i>=0)S.rows[i]={...S.rows[i],...result[0]};
  if(S.view==='mapa_cirurgico')draw();
  alert(undo?'Checagem reaberta. Exames pendentes de nova conferência.':'Checagem de exames registrada.');
 }catch(e){alert(e.message||'Não foi possível salvar a checagem.');}
 finally{busy=false;queue();}
}
async function refreshForPrint(){
 const rows=targets().filter(t=>t.x),ids=[...new Set(rows.map(t=>t.x.id))];if(!ids.length)return true;
 // Verifica a revisão de cada registro antes de imprimir, sem alterar outros dados.
 try{for(let i=0;i<ids.length;i+=80){
  const batch=ids.slice(i,i+80),data=await api('/rest/v1/surgeries?select='+fields+'&id=in.('+batch.map(encodeURIComponent).join(',')+')');
  if(!Array.isArray(data))throw Error('Resposta inválida');
  const remote=new Map(data.map(x=>[x.id,x]));
  for(const id of batch){const local=S.rows.find(x=>x.id===id),current=remote.get(id);
   if(!local||!current||local.updated_at!==current.updated_at||!active(current))return false;
  }
 }return true;}catch{return false;}
}
function attachPrint(){
 const root=document.querySelector('#content .map-print-v11');if(!root)return;
 const btn=root.querySelector('button[onclick="printMapV11()"]');if(!btn||btn.dataset.hsjExamPrint)return;
 btn.dataset.hsjExamPrint='1';btn.onclick=async()=>{if(printing||busy)return;printing=true;btn.disabled=true;try{if(!await refreshForPrint()){alert('Há dados modificados ou não confirmados. Atualize os agendamentos do mapa antes de imprimir.');return;}draw();window.printMapV11();}finally{printing=false;btn.disabled=false;}};
}
const content=document.getElementById('content');
if(content)new MutationObserver(()=>{queue();attachPrint();}).observe(content,{childList:true,subtree:true,attributes:true,attributeFilter:['data-hsj-order-patient']});
window.addEventListener('beforeprint',draw);
queue();attachPrint();
})();