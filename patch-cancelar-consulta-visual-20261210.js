(()=>{
'use strict';
if(window.__hsjCancelarConsulta20261210)return;
window.__hsjCancelarConsulta20261210=true;
const keys=['appointment_date','consultation_date','consultation_time'];
const allowed=x=>!!x&&x.active!==false&&['fila','consulta_preop'].includes(x.stage)&&keys.some(k=>!!x[k]);
const signed=()=>!!uid&&S.profile?.approved===true&&!document.getElementById('shell')?.classList.contains('hide');
const rowPath=id=>'/rest/v1/surgeries?id=eq.'+encodeURIComponent(id);
const fieldsFor=x=>'id,active,stage,consultation_only,appointment_date,consultation_date,consultation_time,appointment_responsible'+(Object.hasOwn(x,'updated_at')?',updated_at':'');
const same=(a,b)=>a.stage===b.stage&&a.consultation_only===b.consultation_only&&a.active===b.active&&keys.every(k=>(a[k]??null)===(b[k]??null))&&(!a.updated_at||a.updated_at===b.updated_at);
const dataFor=x=>({appointment_date:null,consultation_date:null,consultation_time:null,appointment_responsible:null,...(x.stage==='consulta_preop'&&!x.consultation_only?{stage:'fila'}:{}),updated_by:uid});
function guardedPath(x){
 let p=rowPath(x.id)+'&active=eq.true&stage=eq.'+encodeURIComponent(x.stage);
 for(const k of [...keys,'consultation_only','updated_at'])if(k in x)p+='&'+k+'='+(x[k]==null?'is.null':'eq.'+encodeURIComponent(String(x[k])));
 return p;
}
const style=document.createElement('style');style.textContent='.hsj-consult-cancel{display:inline-flex!important;align-items:center;justify-content:center;gap:4px;background:#fff0f0!important;border:1px solid #da7777!important;color:#a51d2d!important;font-weight:800!important;white-space:nowrap!important;border-radius:6px!important;padding:6px 8px!important}.hsj-consult-cancel:hover{background:#ffe0e0!important}.hsj-consult-cancel:disabled{opacity:.5;cursor:wait}.hsj-consult-state{display:block;margin:5px 0;color:#536b83;font-size:11px;line-height:1.4}.hsj-cancel-modal .notice{background:#fff5f5;border-left-color:#bc2534}.hsj-cancel-confirm{background:#b42332!important;color:white!important;border-color:#b42332!important}.hsj-consult-cancel[hidden]{display:none!important}#content .queue-table tbody td:first-child button[onclick^="previousStage("],#content .queue-table tbody td:first-child button[onclick^="suspendPatient("],#content .queue-table tbody td:first-child button[onclick^="deleteConsult("],#content .queue-table tbody td:first-child [data-hsj-cancel-consulta],#content .queue-table tbody td:first-child button[onclick^="openReferralV18("]{display:none!important}';document.head.append(style);
let busy=false,scheduled=false;
function dateBR(v){return /^\d{4}-\d{2}-\d{2}$/.test(String(v||''))?String(v).split('-').reverse().join('/'):String(v||'Não informada');}
function add(tag,txt,cls){const el=document.createElement(tag);if(txt!==undefined)el.textContent=txt;if(cls)el.className=cls;return el;}
function identify(row){const el=row.querySelector('button[onclick^="editPatient("],button[onclick^="editConsult("]');return (el?.getAttribute('onclick')||'').match(/^(?:editPatient|editConsult)\(\s*['"]([a-zA-Z0-9_-]+)['"]\s*\)/)?.[1]||null;}
function draw(){
 scheduled=false;if(!signed())return;
 if(S.view==='fila'){
  const hiddenActions='#content .queue-table tbody td:first-child button[onclick^="previousStage("],#content .queue-table tbody td:first-child button[onclick^="suspendPatient("],#content .queue-table tbody td:first-child button[onclick^="deleteConsult("],#content .queue-table tbody td:first-child [data-hsj-cancel-consulta],#content .queue-table tbody td:first-child button[onclick^="openReferralV18("]';
  for(const button of document.querySelectorAll(hiddenActions))button.remove();
  return;
 }
 if(S.view!=='consulta_preop')return;
 const byId=new Map((S.rows||[]).map(x=>[String(x.id),x]));
 for(const tr of document.querySelectorAll('#content tbody tr')){
  const id=identify(tr),x=byId.get(id),cell=tr.cells[0];if(!id||!x||!cell)continue;
  const old=cell.querySelector('button[onclick^="deleteConsult("]');
  let btn=cell.querySelector('[data-hsj-cancel-consulta]');
  if(old){if(!btn){btn=old;btn.removeAttribute('onclick');}else old.remove();}
  if(!allowed(x)){btn?.remove();cell.querySelector('.hsj-consult-state')?.remove();continue;}
  if(!btn){btn=add('button','⊘ Cancelar consulta','btn small hsj-consult-cancel');btn.type='button';const host=cell.querySelector('.acts')||cell;const edit=host.querySelector('button[onclick^="editPatient("],button[onclick^="editConsult("]');if(edit)edit.after(btn);else host.prepend(btn);}
  if(btn.dataset.hsjCancelConsulta!==id){btn.dataset.hsjCancelConsulta=id;btn.className='btn small hsj-consult-cancel';btn.type='button';btn.textContent='⊘ Cancelar consulta';btn.title='Cancelar somente o agendamento, sem excluir o paciente';btn.onclick=()=>openCancel(id);}
  let status=cell.querySelector('.hsj-consult-state');if(!status){status=add('small',undefined,'hsj-consult-state');cell.append(status);}
  const label='Consulta: '+dateBR(x.consultation_date||x.appointment_date)+(x.consultation_time?' · '+String(x.consultation_time).slice(0,5):'');
  if(status.textContent!==label)status.textContent=label;
 }
}
function queue(){if(!scheduled){scheduled=true;requestAnimationFrame(draw);}}
async function openCancel(id){
 if(busy||!signed())return;
 const x=(S.rows||[]).find(r=>String(r.id)===String(id));if(!allowed(x))return alert('Não há consulta agendada cancelável neste cadastro.');
 const host=document.getElementById('modal');if(!host)return;
 const back=add('div',undefined,'back'),panel=add('div',undefined,'modal hsj-cancel-modal'),head=add('div',undefined,'mh'),body=add('div',undefined,'mb'),foot=add('div',undefined,'mf');
 panel.style.maxWidth='560px';head.append(add('b','Cancelar agendamento de consulta'));
 body.append(add('div',String(x.patient_name||'Paciente'),'notice'),add('p','Consulta: '+dateBR(x.consultation_date||x.appointment_date)+(x.consultation_time?' às '+String(x.consultation_time).slice(0,5):'')),add('p','Somente o agendamento será cancelado. O cadastro, os dados clínicos, o Duplo J, as cirurgias e os demais registros serão mantidos.'),add('p',x.stage==='consulta_preop'&&!x.consultation_only?'O paciente retornará à Fila de Cirurgia.':x.consultation_only?'O cadastro sem fila ficará disponível para novo agendamento.':'O paciente permanecerá na etapa atual.'));
 const status=add('div','','sub');status.setAttribute('role','status');body.append(status);
 const no=add('button','Manter agendamento','btn'),yes=add('button','Confirmar cancelamento','btn hsj-cancel-confirm');no.type=yes.type='button';no.onclick=()=>{if(!busy)host.replaceChildren();};foot.append(no,yes);panel.append(head,body,foot);back.append(panel);host.replaceChildren(back);no.focus();
 yes.onclick=async()=>{
  if(busy||!signed())return;busy=true;yes.disabled=no.disabled=true;status.textContent='Conferindo agendamento atual no servidor…';
  let committed=false;
  try{
   const response=await api(rowPath(id)+'&select='+fieldsFor(x));
   const current=Array.isArray(response)&&response.length===1?response[0]:null;
   if(!allowed(current)||!same(x,current))throw Error('O agendamento mudou ou já foi cancelado. Atualize a lista e confira novamente.');
   if(!signed())throw Error('Sessão indisponível.');
   const payload=dataFor(current);
   const result=await api(guardedPath(current)+'&select='+fieldsFor(current),{method:'PATCH',body:JSON.stringify(payload)});
   if(!Array.isArray(result)||result.length!==1||String(result[0].id)!==String(id)||keys.some(k=>result[0][k]!=null)||result[0].stage!==(payload.stage||current.stage))throw Error('O servidor não confirmou o cancelamento. Atualize a lista antes de tentar novamente.');
   committed=true;host.replaceChildren();
   try{await load();fillFilters();renderCurrent();}catch{alert('Cancelamento confirmado no banco. Atualize a página para conferir a lista.');return;}
   alert('Consulta cancelada com sucesso. O cadastro do paciente foi preservado.');
  }catch(e){if(!committed)status.textContent=e.message||'Não foi possível cancelar a consulta.';}
  finally{busy=false;yes.disabled=no.disabled=false;queue();}
 };
}
window.deleteConsult=openCancel;
const content=document.getElementById('content');
if(content)new MutationObserver(queue).observe(content,{childList:true,subtree:true});
const originalRender=window.renderCurrent;
if(typeof originalRender==='function')window.renderCurrent=function(){const result=originalRender.apply(this,arguments);queue();return result;};
queue();
})();