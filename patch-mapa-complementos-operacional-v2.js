(()=>{
if(window.__hsjMapaExtraV2)return;window.__hsjMapaExtraV2=true;
// Metadados internos nunca devem aparecer como texto no Mapa.
const markers=()=>/\[\[(HSJ_EXTRA_V2|HSJ_MAPA_V1):([^\]\r\n]*)\]\]/g;
const cleanMarkers=v=>String(v??'').replace(markers(),'').trim();
const norm=v=>String(v??'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').trim().toUpperCase();
const yesno=v=>norm(v)==='SIM'?'SIM':norm(v)==='NAO'?'NÃO':'';
function decode(raw){
 const s=String(raw||''),all=[...s.matchAll(markers())],m=all[all.length-1],base=cleanMarkers(s);
 if(!m)return {base,pre:'',notes:'',hasMarker:false};
 // O último bloco é o vigente. Não recuperar escolhas antigas quando ele estiver inválido.
 try{const info=JSON.parse(decodeURIComponent(escape(atob(m[2]))));if(!info||typeof info!=='object'||Array.isArray(info))throw Error('Metadados inválidos');
 return {base,pre:m[1]==='HSJ_EXTRA_V2'?info.pre||'':info.antecipada||'',notes:cleanMarkers(m[1]==='HSJ_EXTRA_V2'?info.notes||'':info.observacao||''),hasMarker:true};
 }catch{return {base,pre:'',notes:'',hasMarker:true}}
}
function flags(raw){
 const p=decode(raw),segments=p.base.split(/[|;\n]/),keys={uti:/^RESERVA\s+(?:DE\s+)?UTI\s*:\s*(.*)$/,blood:/^RESERVA\s+(?:DE\s+)?SANGUE\s*:\s*(.*)$/,pre:/^INTERNACAO ANTECIPADA\s*:\s*(.*)$/};
 const get=k=>{const vals=segments.map(x=>norm(x).match(keys[k])).filter(Boolean).map(m=>yesno(m[1]));return vals.length&&vals.every(v=>v&&v===vals[0])?vals[0]:''};
 const pre=p.hasMarker?yesno(p.pre):get('pre');
 const obs=segments.filter(x=>!Object.values(keys).some(re=>re.test(norm(x)))).map(x=>x.trim()).filter(Boolean).join(' | ');
 return {uti:get('uti'),blood:get('blood'),pre,obs,notes:p.notes};
}
function encode(base,pre,notes){const pure=decode(base).base.trim();return (!pre&&!notes)?pure:pure+'\n[[HSJ_EXTRA_V2:'+btoa(unescape(encodeURIComponent(JSON.stringify({pre,notes}))))+']]'}
function badge(label,value){const cls=value==='SIM'?'hsj-res-yes':value==='NÃO'?'hsj-res-no':'hsj-res-pending';return '<span class="hsj-res-badge '+cls+'">'+label+': '+(value||'NÃO INFORMADO')+'</span>'}
function reservationHtml(raw){const f=flags(raw),pending=!f.uti||!f.blood||!f.pre,yes=[f.uti,f.blood,f.pre].includes('SIM');return '<div class="hsj-res-group '+(yes?'hsj-res-alert':pending?'hsj-res-incomplete':'hsj-res-complete')+'"><div class="hsj-res-pills">'+badge('UTI',f.uti)+badge('SANGUE',f.blood)+badge('Internação antecipada',f.pre)+'</div>'+(pending?'<div class="hsj-res-pend-label">⚠ Preenchimento obrigatório pendente</div>':'')+'</div>'+(f.obs?'<div class="sub" style="margin-top:4px">'+esc(f.obs)+'</div>':'')+'<div style="margin-top:3px"><b>Observações:</b> '+esc(f.notes||'—')+'</div>'}
const style=document.createElement('style');style.id='hsj-reservation-colors';style.textContent='.hsj-res-group{padding:4px;border:1px solid transparent;border-radius:6px;line-height:1.4}.hsj-res-pills{display:flex;gap:4px;flex-wrap:wrap;align-items:flex-start}.hsj-res-badge{display:inline-block;padding:3px 7px;border:1px solid transparent;border-radius:9px;font-weight:800;font-size:11px;white-space:normal;line-height:1.25}.hsj-res-no{background:#e6f6ed!important;color:#14643a!important;border-color:#b8e1c9!important}.hsj-res-yes{background:#b42318!important;color:#fff!important;border-color:#8f1c14!important}.hsj-res-pending{background:#fff1d6!important;color:#805300!important;border-color:#e3b95b!important}.hsj-res-alert{border-color:#e6a19a;background:#fff3f2}.hsj-res-incomplete{border-color:#e3b95b;background:#fffbef}.hsj-res-pend-label{font-size:10px;font-weight:700;color:#805300;margin-top:4px}@media print{.hsj-res-group,.hsj-res-badge{print-color-adjust:exact;-webkit-print-color-adjust:exact}.hsj-res-yes{border:2px solid #b42318!important;background:#ffe4e1!important;color:#9e1c15!important}}';if(!document.getElementById(style.id))document.head.appendChild(style);
const compactPrint=document.createElement('style');compactPrint.id='hsj-map-print-compact-20261216';compactPrint.textContent="@media print {\n #content .map-print-v11{padding:0!important;margin:0!important;min-height:0!important;height:auto!important}\n #content .map-print-v11 .section-head{margin:0 0 4px!important;padding:0!important;gap:4px!important}\n #content .map-print-v11 .section-head h2{font-size:12pt!important;line-height:1.15!important;margin:0!important}\n #content .map-print-v11 .section-head .sub{font-size:8pt!important;line-height:1.15!important}\n #content .map-print-v11 .cards{gap:5px!important;margin:4px 0 6px!important;break-inside:avoid}\n #content .map-print-v11 .cards .kpi{padding:4px 7px!important;min-height:0!important;border-radius:4px!important}\n #content .map-print-v11 .kpi .label{font-size:7.5pt!important;line-height:1.15!important}\n #content .map-print-v11 .kpi .value{font-size:14pt!important;line-height:1.1!important;margin-top:2px!important}\n #content .map-print-v11 .tablewrap{margin:0!important;border-radius:0!important;overflow:visible!important;min-height:0!important;height:auto!important}\n #content .map-print-v11 .tablewrap .table{width:100%!important;min-width:0!important;table-layout:auto!important;border-collapse:collapse!important;font-size:8pt!important}\n #content .map-print-v11 .tablewrap .table thead{display:table-header-group!important}\n #content .map-print-v11 .tablewrap .table tbody{display:table-row-group!important}\n #content .map-print-v11 .tablewrap .table tr{height:auto!important;min-height:0!important;break-inside:avoid;page-break-inside:avoid}\n #content .map-print-v11 .tablewrap .table th,#content .map-print-v11 .tablewrap .table td{padding:3px 3px!important;height:auto!important;min-height:0!important;min-width:0!important;line-height:1.15!important;vertical-align:top!important;overflow-wrap:break-word!important;white-space:normal!important}\n #content .map-print-v11 .tablewrap .table th{font-size:7pt!important;position:static!important}\n #content .map-print-v11 .tablewrap .table td{font-size:8pt!important}\n #content .map-print-v11 .hsj-res-group{padding:2px!important;margin:0!important;border-radius:3px!important;line-height:1.1!important}\n #content .map-print-v11 .hsj-res-pills{display:grid!important;grid-template-columns:minmax(0,1fr) minmax(0,1fr)!important;gap:2px!important;align-items:start!important}\n #content .map-print-v11 .hsj-res-pills .hsj-res-badge{display:block!important;box-sizing:border-box!important;max-width:100%!important;margin:0!important;padding:1px 2px!important;font-size:7.5pt!important;line-height:1.12!important;border-width:1px!important;border-radius:3px!important;white-space:normal!important;overflow-wrap:normal!important;word-break:normal!important}\n #content .map-print-v11 .hsj-res-pills .hsj-res-badge:last-child{grid-column:1/-1!important}\n #content .map-print-v11 .hsj-res-pend-label,#content .map-print-v11 .hsj-print-reservations .sub{font-size:7.5pt!important;line-height:1.15!important;margin-top:2px!important}\n #content .map-print-v11 .hsj-print-reservations>div{margin-top:1px!important}\n #content .map-print-v11 .hsj-exam-check{margin-top:2px!important;gap:1px!important;line-height:1.1!important}\n #content .map-print-v11 .hsj-exam-check .hsj-exam-label{font-size:7.5pt!important;padding:1px 2px!important;line-height:1.1!important}\n #content .map-print-v11 .hsj-exam-check .hsj-exam-meta,#content .map-print-v11 .hsj-exam-check button,#content .map-print-v11 .hsj-order-move-controls{display:none!important}\n #content .map-print-v11 .hsj-res-badge,#content .map-print-v11 .hsj-exam-label{print-color-adjust:exact!important;-webkit-print-color-adjust:exact!important}\n}\n@media print {\n #content .map-print-v11 .tablewrap table.hsj-print-main{table-layout:fixed!important;width:100%!important;max-width:100%!important;min-width:0!important;box-sizing:border-box!important}\n #content .map-print-v11 .tablewrap table.hsj-print-main th[data-hsj-print-col]{box-sizing:border-box!important;width:var(--hsj-print-width)!important;min-width:0!important;max-width:none!important}\n #content .map-print-v11 .tablewrap table.hsj-print-main td[data-hsj-print-col]{box-sizing:border-box!important;width:auto!important;min-width:0!important;max-width:none!important;overflow-wrap:anywhere!important;word-break:normal!important;white-space:normal!important}\n #content .map-print-v11 .tablewrap table.hsj-print-main [data-hsj-print-col=\"acoes\"]{display:none!important;width:0!important;padding:0!important}\n #content .map-print-v11 .tablewrap table.hsj-print-main th,#content .map-print-v11 .tablewrap table.hsj-print-main td{padding:3px 2px!important;overflow-wrap:anywhere!important}\n #content .map-print-v11 .tablewrap table.hsj-print-main [data-hsj-print-col=\"responsavel\"]{font-size:7pt!important;line-height:1.15!important;overflow-wrap:anywhere!important;word-break:normal!important;border-left:1px solid #e5e7eb}\n #content .map-print-v11 .tablewrap table.hsj-print-main th[data-hsj-print-col=\"reservas\"]{font-size:7pt!important;line-height:1.1!important}\n #content .map-print-v11 .tablewrap table.hsj-print-main .hsj-res-pills{width:100%!important;min-width:0!important;grid-template-columns:minmax(0,1fr) minmax(0,1fr)!important;gap:2px!important}\n #content .map-print-v11 .tablewrap table.hsj-print-main .hsj-res-pills .hsj-res-badge{font-size:7pt!important;line-height:1.1!important;min-width:0!important;width:100%!important;max-width:100%!important;padding:1px 2px!important;overflow-wrap:anywhere!important;word-break:normal!important;white-space:normal!important}\n #content .map-print-v11 .tablewrap table.hsj-print-main .hsj-print-reservations{font-size:7.5pt!important;overflow-wrap:anywhere!important}\n #content .map-print-v11 .tablewrap table.hsj-print-main .hsj-print-reservations .sub,#content .map-print-v11 .tablewrap table.hsj-print-main .hsj-res-pend-label{font-size:7pt!important;overflow-wrap:anywhere!important}\n}";if(!document.getElementById(compactPrint.id))document.head.appendChild(compactPrint);
// Definição por cabeçalho, após todas as inserções de colunas (inclusive ORDEM).
const printWeights={sala:4,ordem:4,paciente:13,sexo:6,idade:4,nascimento:8,procedimento:13,especialidade:8,medico:7,data:5,reservas:19,responsavel:9,acoes:0};
function printColumnKey(text){const key=norm(text);if(key.startsWith('RESERVAS')||key.startsWith('RESERVA UTI'))return 'reservas';if(key.startsWith('RESPONSAVEL'))return 'responsavel';if(key.startsWith('ACOES'))return 'acoes';if(key.startsWith('DATA'))return 'data';if(key==='NOME'||key.startsWith('PACIENTE'))return 'paciente';return key.toLowerCase();}
function preparePrintColumns(table){
 const head=table.querySelector('thead tr');if(!head)return;
 const headers=Array.from(head.children),keys=headers.map(h=>printColumnKey(h.textContent));
 if(!keys.includes('reservas')||!keys.includes('responsavel'))return;
 const weights=keys.map(k=>printWeights[k]??7),total=weights.reduce((a,b)=>a+b,0);if(!total)return;
 table.classList.add('hsj-print-main');
 headers.forEach((h,i)=>{h.dataset.hsjPrintCol=keys[i];h.style.setProperty('--hsj-print-width',(weights[i]/total*100)+'%')});
 table.querySelectorAll('tbody tr').forEach(tr=>{if(tr.children.length!==keys.length)return;Array.from(tr.children).forEach((td,i)=>{td.dataset.hsjPrintCol=keys[i]})});
}
window.addEventListener('beforeprint',()=>document.querySelectorAll('#content .map-print-v11 .tablewrap table').forEach(preparePrintColumns));
window.hsjMapReservationFlags=flags;
function birth(x){let v=String(x.birth_date||'').slice(0,10);const m=v.match(/^(\d{4})-(\d{2})-(\d{2})$/);return m?m[3]+'/'+m[2]+'/'+m[1]:'Não informada'}
const oldEdit=window.editMapPatient,oldRender=window.renderMap;
window.editMapPatient=function(id){
 oldEdit.apply(this,arguments);
 const x=S.rows.find(r=>r.id===id),form=document.querySelector('#modal .mb .grid');if(!x||!form)return;
 const v=flags(x.map_reservations);
 const uti=document.getElementById('f_map_uti'),blood=document.getElementById('f_map_sangue'),obs=document.getElementById('f_map_obs');if(uti)uti.value=v.uti;if(blood)blood.value=v.blood;if(obs)obs.value=v.obs;
 const info=document.createElement('div');info.className='notice';info.style.gridColumn='1/-1';info.innerHTML='<b>Data de nascimento:</b> '+esc(birth(x));
 form.prepend(info);
 const block=document.createElement('div');block.className='field span3';block.innerHTML='<label for="hsj_pre">Internação antecipada *</label><select id="hsj_pre" required aria-required="true"><option value="">Selecione SIM ou NÃO</option><option value="SIM">SIM</option><option value="NÃO">NÃO</option></select><label style="margin-top:10px">Observações individuais do paciente</label><textarea id="hsj_notes" rows="4" placeholder="Observações para este paciente"></textarea>';
 const normPre=String(v.pre||'').trim().normalize('NFD').replace(/[\u0300-\u036f]/g,'').toUpperCase();
 form.appendChild(block);block.querySelector('select').value=normPre==='NAO'?'NÃO':normPre==='SIM'?'SIM':'';block.querySelector('textarea').value=v.notes;
 const save=document.querySelector('#modal .mf button[onclick^="saveMapPatientV17"]');
 if(save)save.setAttribute('onclick',"hsjSaveMapExtraV2('"+id+"')");
};
window.hsjSaveMapExtraV2=async function(id){
 const x=S.rows.find(r=>r.id===id);if(!x)return alert('Paciente não encontrado');
 const room=document.getElementById('f_map_room')?.value||'',date=document.getElementById('f_surgery_date')?.value||'';
 const uti=document.getElementById('f_map_uti')?.value||'',blood=document.getElementById('f_map_sangue')?.value||'',pre=document.getElementById('hsj_pre')?.value||'';
 const validChoices=['SIM','NÃO'];
 if(!room||!date)return alert('Preencha sala e data da cirurgia.');
 if(!validChoices.includes(uti)){alert('Informe obrigatoriamente a reserva de UTI: SIM ou NÃO.');document.getElementById('f_map_uti')?.focus();return}
 if(!validChoices.includes(blood)){alert('Informe obrigatoriamente a reserva de sangue: SIM ou NÃO.');document.getElementById('f_map_sangue')?.focus();return}
 if(!validChoices.includes(pre)){alert('Informe obrigatoriamente a internação antecipada: SIM ou NÃO.');document.getElementById('hsj_pre')?.focus();return}
 const btn=document.querySelector('#modal .mf .primary');if(btn)btn.disabled=true;
 try{
 const fresh=await api('/rest/v1/surgeries?id=eq.'+encodeURIComponent(id)+'&select=id,updated_at');
 if(!Array.isArray(fresh)||fresh.length!==1||String(fresh[0].updated_at||'')!==String(x.updated_at||''))throw Error('Cadastro modificado em outro computador. Reabra o paciente.');
 const reservations='RESERVA UTI: '+uti+' | RESERVA SANGUE: '+blood+(document.getElementById('f_map_obs')?.value?.trim()?' | '+document.getElementById('f_map_obs').value.trim():'');
 const payload={map_room:room,surgery_date:date,map_responsible:document.getElementById('f_map_responsible')?.value||null,map_reservations:encode(reservations,pre,document.getElementById('hsj_notes')?.value||''),updated_by:uid};
 const result=await api('/rest/v1/surgeries?id=eq.'+encodeURIComponent(id)+'&updated_at=eq.'+encodeURIComponent(x.updated_at),{method:'PATCH',headers:{Prefer:'return=representation'},body:JSON.stringify(payload)});
 if(!Array.isArray(result)||result.length!==1)throw Error('Alteração simultânea. Nenhum dado foi sobrescrito.');
 document.getElementById('modal').innerHTML='';await load();renderMap();
 }catch(e){alert('Agendamento não salvo: '+e.message)}finally{if(btn)btn.disabled=false}
};
window.renderMap=function(){
 const r=oldRender.apply(this,arguments),table=document.querySelector('#content .map-print-v11 .tablewrap table');if(!table)return r;
 const headings=[...table.querySelectorAll('thead th')];const ageHead=headings.find(h=>h.textContent.trim()==='IDADE');
 if(ageHead&&!table.querySelector('[data-hsj-birth]')){ageHead.insertAdjacentHTML('afterend','<th data-hsj-birth>NASCIMENTO</th>');}
 const reserveHead=[...table.querySelectorAll('thead th')].find(h=>h.textContent.includes('RESERVAS UTI'));if(reserveHead){reserveHead.textContent='RESERVAS UTI / SANGUE / INTERNAÇÃO ANTECIPADA';reserveHead.classList.add('hsj-print-reservations');}
 table.querySelectorAll('tbody tr').forEach(tr=>{
 const b=tr.querySelector('button[onclick^="editPatient("]');if(!b)return;
 const id=(b.getAttribute('onclick')||'').match(/'([^']+)'/)?.[1],x=S.rows.find(z=>z.id===id);if(!x)return;
 const cells=[...tr.children];const ageIndex=[...table.querySelectorAll('thead th')].findIndex(h=>h.textContent.trim()==='IDADE');
 if(ageIndex>=0&&cells[ageIndex])cells[ageIndex].insertAdjacentHTML('afterend','<td>'+esc(birth(x))+'</td>');
 const reserveIdx=[...table.querySelectorAll('thead th')].findIndex(h=>h.textContent.includes('RESERVAS UTI'));
 const td=tr.children[reserveIdx];if(td){
   td.classList.add('hsj-print-reservations');td.innerHTML=reservationHtml(x.map_reservations);
  }
 });
 preparePrintColumns(table);
 return r;
};
if(S.view==='mapa_cirurgico')renderMap();
})();