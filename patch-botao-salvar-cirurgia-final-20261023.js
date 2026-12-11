(()=>{if(window.__hsjSaveButtonFinal20261023)return;window.__hsjSaveButtonFinal20261023=true;
let working=false;
const oldOpen=window.hsjAgendaSurgery;
window.hsjAgendaSurgery=async function(id){await oldOpen(id);const foot=document.querySelector('#modal .mf');if(!foot)return;const btn=[...foot.querySelectorAll('button')].find(b=>/Salvar triagem e encaminhar|Salvar triagem e agendar/i.test(b.textContent));if(!btn)return;
btn.removeAttribute('onclick');btn.onclick=null;const fresh=btn.cloneNode(true);btn.replaceWith(fresh);fresh.type='button';fresh.textContent='Salvar triagem, agendar no Mapa e abrir lembrete WhatsApp';fresh.onclick=()=>window.hsjSaveAndMoveFinal(id);};
window.hsjSaveAndMoveFinal=async function(id){if(working)return;working=true;const b=[...document.querySelectorAll('#modal .mf button')].find(b=>/Salvar triagem/i.test(b.textContent));const original=b?.textContent;const buttons=[...document.querySelectorAll('#modal .mf button')];const states=buttons.map(btn=>btn.disabled);buttons.forEach(btn=>btn.disabled=true);if(b)b.textContent='Salvando e verificando...';try{
const catalog=window.hsjOrientacoes20261211,p=S.rows.find(x=>String(x.id)===String(id)),area=document.getElementById('hsj-orientacoes-anexos');
if(!catalog||!p||!area){alert('Formulário de orientações ainda não carregado. Atualize a página.');return}
if(!catalog.validChoice(p,area.dataset.choice)){alert(catalog.isUro(p)?'Informe se haverá internação antecipada da Urologia.':'Informe se a anestesia é local.');area.scrollIntoView({block:'center'});return}
const success=await window.hsjSaveSurgery(id);
if(!success){const msg=document.getElementById('ac_err')?.textContent||'Confira os campos obrigatórios da triagem e agendamento.';alert('Agendamento NÃO concluído: '+msg);return;}
const confirmation=await api('/rest/v1/surgeries?id=eq.'+encodeURIComponent(id)+'&select=id,stage');
if(!Array.isArray(confirmation)||confirmation.length!==1||confirmation[0].stage!=='mapa_cirurgico')throw Error('Não foi confirmada a movimentação pelo servidor.');
await load();S.mapFilters={doctor:'',specialty:'',from:'',to:''};for(const k of ['gfName','gfDoctor','gfProcedure','gfDate','gfSpecialty','gfStatus']){const input=document.getElementById(k);if(input)input.value=''}
S.view='mapa_cirurgico';document.getElementById('modal').innerHTML='';renderTabs();renderCurrent();
const content=document.getElementById('content');const notice=document.createElement('div');notice.className='notice';notice.style.cssText='border-left-color:#0f8a4b;font-weight:bold';notice.textContent='Agendamento salvo com sucesso. Paciente encaminhado ao Mapa Cirúrgico.';content?.prepend(notice);
try{
 if(typeof window.hsjMapReminderV12!=='function')throw Error('Lembrete ainda não carregado.');
 await window.hsjMapReminderV12(id);
}catch(reminderError){alert('Agendamento salvo. Não foi possível abrir o lembrete agora: '+reminderError.message+'. Use o botão WhatsApp na linha do paciente no Mapa Cirúrgico.');}
}catch(e){alert('Erro no salvamento ou no encaminhamento: '+e.message)}finally{working=false;buttons.forEach((btn,i)=>{if(btn.isConnected)btn.disabled=states[i]});if(b?.isConnected)b.textContent=original}};
})();