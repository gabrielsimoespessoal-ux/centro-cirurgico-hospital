(()=>{
if(window.__hsjWhatsappConsultV20)return;window.__hsjWhatsappConsultV20=true;
function numberBR(raw){
 let n=String(raw||'').replace(/\D/g,'');
 if((n.length===12||n.length===13)&&n.startsWith('55'))n=n.slice(2);
 if(n.length!==10&&n.length!==11)return null;
 if(n.slice(0,2)==='00')return null;
 return '55'+n;
}
function dateBR(value){
 const m=String(value||'').match(/^(\d{4})-(\d{2})-(\d{2})$/);
 return m?m[3]+'/'+m[2]+'/'+m[1]:String(value||'');
}
window.hsjLinkConsultaWhatsapp=function(x,responsibleOverride=''){
 if(!x)throw Error('Cadastro não encontrado. Atualize a página.');
 if(!/^\d{4}-\d{2}-\d{2}$/.test(String(x.consultation_date||''))||!/^([01]\d|2[0-3]):[0-5]\d$/.test(String(x.consultation_time||'').slice(0,5)))throw Error('Salve a data e o horário da consulta antes de abrir o WhatsApp.');
 const phone=numberBR(x.phone);
 if(!phone)throw Error('Telefone do paciente não informado ou inválido. Informe o WhatsApp com DDD no cadastro do paciente antes do envio.');
 const responsible=String(responsibleOverride||x.registration_professional||x.appointment_responsible||'').trim();
 if(!responsible)throw Error('Informe e salve o profissional responsável pelo agendamento antes de enviar o lembrete.');
 const parts=[
 '🏥 *HOSPITAL SÃO JOSÉ*',
 '*Confirmação de agendamento de consulta*',
 '',
 'Olá! Sua consulta foi agendada com as seguintes informações:',
 '👤 *Paciente:* '+String(x.patient_name||'').trim(),
 '📅 *Data:* '+dateBR(x.consultation_date),
 '🕒 *Horário:* '+String(x.consultation_time).slice(0,5),
 x.specialty?'*Especialidade:* '+x.specialty:null,
 x.surgeon?'*Médico(a):* '+x.surgeon:null,
 '*Local:* Hospital São José',
 '*Profissional responsável pelo agendamento:* '+responsible,
 '',
 '*Documentos necessários:* Trazer todos os documentos pessoais, exames e comprovante de residência, com os originais e as respectivas cópias (xerox).',
 '',
 'Em caso de dúvidas, entre em contato com nossa equipe.'
 ].filter(v=>v!==null);
 return 'https://wa.me/'+phone+'?text='+encodeURIComponent(parts.join('\n'));
};
window.hsjEnviarConsultaWhatsapp=function(id,draft={}){
 const stored=S.rows.find(r=>r.id===id);
 const x=stored?{...stored,...draft}:null;
 let link;try{link=window.hsjLinkConsultaWhatsapp(x,document.getElementById('f_registration_professional')?.value?.trim()||'')}catch(e){return alert(e.message)}
 const opened=window.open(link,'_blank','noopener,noreferrer');
 if(!opened)alert('O navegador pode ter bloqueado a abertura do WhatsApp. Permita pop-ups para este aplicativo e clique novamente.');
};
function addTableButtons(){
 const root=document.getElementById('consultTableBox');if(!root)return;
 root.querySelectorAll('tbody tr').forEach(tr=>{
  if(tr.querySelector('[data-hsj-whatsapp]'))return;
  const edit=tr.querySelector('button[onclick^="editConsult("]');
  const id=(edit?.getAttribute('onclick')||'').match(/'([^']+)'/)?.[1];
  if(!id)return;
  const x=S.rows.find(r=>r.id===id);if(!x)return;
  const btn=document.createElement('button');btn.type='button';btn.className='btn small';
  btn.dataset.hsjWhatsapp='1';btn.style.margin='4px 0';btn.style.whiteSpace='nowrap';
  btn.textContent='📲 WhatsApp';
  btn.onclick=()=>hsjEnviarConsultaWhatsapp(id);
  edit.insertAdjacentElement('afterend',btn);
 });
}
const prevTable=window.renderConsultTableOnly;
window.renderConsultTableOnly=function(){
 const result=prevTable.apply(this,arguments);addTableButtons();return result;
};
const prevEdit=window.editConsult;
window.editConsult=function(id){
 const result=prevEdit.apply(this,arguments);
 const foot=document.querySelector('#modal .mf');
 if(!foot||foot.querySelector('[data-hsj-whatsapp]'))return result;
 const x=S.rows.find(r=>r.id===id);
 if(!x)return result;
 const btn=document.createElement('button');btn.type='button';btn.className='btn';
 btn.dataset.hsjWhatsapp='1';btn.textContent='📲 Enviar agendamento pelo WhatsApp';
 btn.onclick=()=>{
 const date=document.getElementById('f_consultation_date')?.value||'';
 const time=document.getElementById('f_consultation_time')?.value||'';
 if(!date||!time)return alert('Informe a data e o horário da consulta para compartilhar.');
 hsjEnviarConsultaWhatsapp(id,{
  consultation_date:date,
  consultation_time:time,
  specialty:document.getElementById('f_specialty')?.value||'',
  surgeon:document.getElementById('f_surgeon')?.value||''
 });
 };
 foot.insertBefore(btn,foot.firstChild);
 return result;
};
if(S.view==='consulta_preop')addTableButtons();
})();