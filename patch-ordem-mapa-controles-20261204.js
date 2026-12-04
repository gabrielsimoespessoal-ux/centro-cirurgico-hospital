(()=>{
'use strict';
if(window.__hsjOrdemMapaControles20261204)return;
window.__hsjOrdemMapaControles20261204=true;
const norm=v=>String(v??'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').trim().toLowerCase();
const busy=new Set();
const patients=()=>new Map((S.rows||[]).map(p=>[p.id,p]));
const group=p=>String(p?.surgery_date||'').slice(0,10)+'|'+norm(p?.specialty||'');
async function move(id,position){
 const p=patients().get(id);
 if(!p)return alert('Cirurgia não encontrada. Atualize o mapa.');
 if(!p.surgery_date||!String(p.specialty||'').trim())return alert('Defina a data e a especialidade antes de alterar a ordem.');
 if(busy.has(id))return;
 const n=Math.max(1,Math.min(9999,Number(position)||1));
 busy.add(id);
 try{
  await api('/rest/v1/rpc/hsj_definir_ordem_especialidade_mapa',{method:'POST',body:JSON.stringify({p_surgery_id:id,p_position:n,p_expected_updated_at:p.updated_at||null})});
  await window.hsjAtualizarOrdemEspecialidade20261105?.();
  if(S.view==='mapa_cirurgico')window.renderMap();
 }catch(e){
  alert('Não foi possível alterar a ordem: '+(e?.message||e));
 }finally{busy.delete(id)}
}
function decorate(){
 if(S.view!=='mapa_cirurgico')return;
 const root=document.querySelector('#content .map-print-v11');
 if(!root)return;
 const registry=patients();
 root.querySelectorAll('tr[data-hsj-order-patient]').forEach(row=>{
  const id=row.dataset.hsjOrderPatient,p=registry.get(id),input=row.querySelector('.hsj-order-input');
  if(!p||!input||row.dataset.hsjMoveControls==='1')return;
  row.dataset.hsjMoveControls='1';
  row.draggable=Boolean(p.surgery_date&&String(p.specialty||'').trim());
  row.title='Arraste esta linha para reordenar as cirurgias da mesma data e especialidade.';
  const cell=input.closest('td');if(!cell)return;
  const controls=document.createElement('span');
  controls.className='hsj-order-move-controls';
  const make=(label,delta,title)=>{
   const b=document.createElement('button');b.type='button';b.className='btn small hsj-order-move';
   b.textContent=label;b.title=title;b.setAttribute('aria-label',title);
   b.addEventListener('click',()=>move(id,Math.max(1,Number(input.value||1)+delta)));
   return b;
  };
  controls.append(make('↑',-1,'Mover cirurgia uma posição para cima'),make('↓',1,'Mover cirurgia uma posição para baixo'));
  cell.appendChild(controls);
  row.addEventListener('dragstart',e=>{
   if(!row.draggable)return;
   e.dataTransfer.effectAllowed='move';e.dataTransfer.setData('text/plain',id);
   row.classList.add('hsj-order-dragging');
  });
  row.addEventListener('dragend',()=>row.classList.remove('hsj-order-dragging'));
  row.addEventListener('dragover',e=>{
   const source=e.dataTransfer?.types?.includes('text/plain');if(!source)return;
   e.preventDefault();e.dataTransfer.dropEffect='move';
  });
  row.addEventListener('drop',e=>{
   e.preventDefault();
   const from=e.dataTransfer?.getData('text/plain'),source=registry.get(from),target=registry.get(id);
   if(!source||!target||from===id||group(source)!==group(target))return;
   const targetPos=Number(row.querySelector('.hsj-order-input')?.value||1);
   move(from,targetPos);
  });
 });
}
const style=document.createElement('style');
style.id='hsjOrdemMapaControlesStyle';
style.textContent='.map-print-v11 .hsj-order-move-controls{display:inline-flex;gap:3px;margin-left:5px;vertical-align:middle}.map-print-v11 .hsj-order-move{padding:3px 7px!important;min-width:27px}.map-print-v11 tr[data-hsj-move-controls="1"]{cursor:grab}.map-print-v11 tr.hsj-order-dragging{opacity:.45}.map-print-v11 tr[data-hsj-move-controls="1"] td{transition:background .12s}.map-print-v11 tr[data-hsj-move-controls="1"]:hover td{background:#eef6ff}@media print{.map-print-v11 .hsj-order-move-controls{display:none!important}}';
document.head.appendChild(style);
const previous=window.renderMap;
if(typeof previous==='function'){
 window.renderMap=function(){const result=previous.apply(this,arguments);decorate();return result};
}
window.hsjMoverOrdemCirurgia=move;
if(S.view==='mapa_cirurgico')decorate();
})();