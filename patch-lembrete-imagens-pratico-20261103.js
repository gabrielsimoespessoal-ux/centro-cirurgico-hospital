(()=>{
'use strict';
if(window.__hsjLembreteImagensManual20261103)return;
window.__hsjLembreteImagensManual20261103=true;
const fmt=d=>{const m=String(d||'').slice(0,10).match(/^(\d{4})-(\d{2})-(\d{2})$/);return m?m[3]+'/'+m[2]+'/'+m[1]:'Não informada'};
const number=raw=>{let n=String(raw||'').replace(/\D/g,'');if(n.startsWith('55')&&[12,13].includes(n.length))n=n.slice(2);return [10,11].includes(n.length)?'55'+n:null};
function close(){document.getElementById('hsj-lembrete-imagens-modal')?.remove()}
async function abrir(id){
 const g=window.hsjOrientacoes20261211;if(!g)return alert('Catálogo de orientações ainda não carregado. Atualize a página e reabra o lembrete.');
 const p=S.rows.find(x=>String(x.id)===String(id));if(!p)return alert('Paciente não localizado.');
 const n=number(p.phone);if(!n)return alert('Telefone inválido. Corrija o cadastro antes de enviar.');
 let d;try{const rows=await api('/rest/v1/surgery_appointment_details?surgery_id=eq.'+encodeURIComponent(id)+'&select=scheduled_date,scheduled_time,arrival_time,location,instructions,scheduled_by_name');d=rows?.[0]}catch(e){return alert('Não foi possível consultar o agendamento: '+e.message)}
 if(!d?.scheduled_date||!g.turn(d.scheduled_time))return alert('Confirme data e horário de manhã ou à tarde antes do envio.');
 if(p.surgery_date&&String(p.surgery_date).slice(0,10)!==String(d.scheduled_date).slice(0,10))return alert('Data do agendamento diverge da data no Mapa. Corrija antes de enviar.');
 close();let choice=g.savedChoice(d.instructions);
 const overlay=document.createElement('div');overlay.id='hsj-lembrete-imagens-modal';overlay.style.cssText='position:fixed;inset:0;z-index:2147483645;background:#0b1930bb;display:flex;align-items:center;justify-content:center;padding:16px';
 overlay.innerHTML='<section role="dialog" aria-modal="true" aria-label="Lembrete de pré-agendamento e orientações" style="background:white;color:#152238;width:min(850px,100%);max-height:94vh;overflow:auto;border-radius:13px;padding:22px;box-shadow:0 8px 40px #0005"><div style="display:flex;justify-content:space-between;gap:8px"><h2 style="margin:0">WhatsApp — pré-agendamento + JPG</h2><button type="button" class="btn" id="hsj-close-guide">Fechar</button></div><p id="hsj-guide-patient"></p><div id="hsj-guide-choice"></div><p id="hsj-guide-warning" style="color:#9a3412;font-weight:bold"></p><label style="display:block;margin:12px 0;color:#9a3412;font-weight:bold"><input type="checkbox" id="hsj-guide-valid"> Confirmei individualmente o tipo de anestesia, o horário, o jejum e as medicações com a equipe assistencial.</label><label for="hsj-guide-message"><b>Mensagem que será enviada:</b></label><textarea id="hsj-guide-message" rows="13" readonly style="width:100%;margin:8px 0;white-space:pre-wrap"></textarea><div style="display:flex;gap:8px;flex-wrap:wrap"><button type="button" class="btn green" id="hsj-guide-wa">Abrir WhatsApp com lembrete</button><button type="button" class="btn" id="hsj-guide-copy">Copiar texto</button></div><h3>Imagens de orientação</h3><p>Abra em JPG ou copie a imagem e cole na conversa do paciente (Ctrl + V). As fichas são versões adaptadas, salvo quando o JPG original estiver disponível. Valide antes de enviar. Não há envio automático de anexos.</p><div id="hsj-guide-assets"></div><p id="hsj-guide-status" role="status"></p></section>';
 document.body.append(overlay);const $=s=>overlay.querySelector(s);
 $('#hsj-close-guide').onclick=close;
 $('#hsj-guide-patient').textContent='Paciente: '+p.patient_name+' | '+(p.specialty||'Especialidade não informada')+' | '+String(d.scheduled_time).slice(0,5);
 const check=$('#hsj-guide-valid'),status=$('#hsj-guide-status'),message=$('#hsj-guide-message'),assets=$('#hsj-guide-assets'),warning=$('#hsj-guide-warning');
 const approved=()=>check.checked&&(!g.isGeneral(p)||['local','nao-local'].includes(choice));
 const requireApproval=()=>{if(approved())return true;status.textContent='Confirme a escolha da anestesia (se Cirurgia Geral) e a validação individual antes do envio.';return false};
 if(g.isGeneral(p)){const box=$('#hsj-guide-choice'),label=document.createElement('strong');label.textContent='A anestesia é local? *';box.append(label);g.choiceButtons(box,choice,v=>{choice=v;check.checked=false;refresh()});const hint=document.createElement('p');hint.textContent='Escolha local somente quando a equipe confirmar anestesia exclusivamente local, sem sedação que exija jejum. Em agendamento antigo sem escolha registrada, confirme aqui para este envio.';box.append(hint)}
 function refresh(){
  assets.replaceChildren();const sel=g.selection(p,d.scheduled_time,choice),main=sel.files.find(a=>['padrao','local'].includes(a.kind));const arrival=String(d.arrival_time||'').slice(0,5),expected=main?.period==='manha'?'06:00':main?.period==='tarde'?'11:00':'';
  const mismatch=arrival&&expected&&arrival!==expected?' O horário de chegada do agendamento difere do horário padrão da ficha ('+expected+'). Confirme com a equipe antes de enviar.':'';
  warning.textContent=(sel.warning||'')+mismatch;
  const parts=['Olá, '+p.patient_name+'!','Aqui é do Setor de Marcação de Cirurgia do Hospital São José.','','*Confirmamos seu pré-agendamento cirúrgico:*','• Procedimento: '+(p.procedure_name||'Conforme orientação médica'),'• Especialidade: '+(p.specialty||'Conforme cadastro'),'• Data: '+fmt(d.scheduled_date),'• Horário da cirurgia: '+String(d.scheduled_time).slice(0,5),'• Chegada: '+(arrival||'Confirme com a equipe de agendamento'),'• Local: '+(d.location||'Hospital São José'),'','⚠️ *ATENÇÃO — APRESENTAÇÃO PRESENCIAL DOS EXAMES É OBRIGATÓRIA*','Antes da data prevista para a cirurgia, compareça pessoalmente ao Setor de Marcação de Cirurgia do Hospital São José com todos os exames pré-operatórios solicitados. A equipe precisa conferir os exames para confirmar a cirurgia.','*A ausência dessa conferência presencial poderá resultar na suspensão da cirurgia.*','','*ORIENTAÇÕES PARA O PREPARO*',main?'• '+g.prep(main):'• Confirme diretamente com a equipe o horário de início do jejum e o preparo específico; não utilize orientações de outra especialidade ou turno.','• Leve RG, CPF, Cartão SUS, comprovante de residência, exames solicitados e parecer cardiológico, se indicado.','• Não suspenda nem altere medicamentos por conta própria. Siga o plano individual de medicamentos validado pela equipe assistencial.','• Venha de banho tomado, com roupa confortável e itens de higiene. Retire joias, piercings, objetos metálicos, esmalte escuro, unhas postiças, alongamento de cílios e apliques.','• Em caso de febre, tosse, gripe ou crise alérgica, avise o hospital.','• Traga um acompanhante adulto (maior de 18 anos), da admissão até a alta.'];
  if(main?.orthosis)parts.push('• Traga a órtese, se solicitada pelo médico.');
  if(sel.files.some(a=>a.kind==='internacao'))parts.push('','*INTERNAÇÃO ANTECIPADA — UROLOGIA*','• '+g.prep(g.items['urologia-internacao-antecipada']),'• Confirme com a equipe o dia e a hora da internação antecipada.');
  const extra=g.strip(d.instructions);if(extra)parts.push('','*Orientações adicionais:* '+extra);
  parts.push('','Responsável pelo agendamento: '+(d.scheduled_by_name||'Equipe de agendamento'),'Dúvidas: (79) 2105-1000 / 2105-1059 | WhatsApp (79) 99649-7174.','Por favor, confirme o recebimento e a ciência das orientações.');
  message.value=parts.join('\n');
  for(const a of sel.files)g.assetActions(assets,a,status,approved);
  if(!sel.files.length)assets.textContent='Nenhuma ficha correspondente disponível. Solicite o documento à equipe.';
  status.textContent='';
 }
 $('#hsj-guide-wa').onclick=()=>{if(!requireApproval())return;window.open('https://wa.me/'+n+'?text='+encodeURIComponent(message.value),'_blank','noopener,noreferrer');status.textContent='Confira o número e o texto na conversa; confirme o envio e anexe as imagens correspondentes.'};
 $('#hsj-guide-copy').onclick=async()=>{if(!requireApproval())return;try{await navigator.clipboard.writeText(message.value);status.textContent='Texto copiado.'}catch(_){message.focus();message.select();status.textContent='Selecione e copie o texto com Ctrl + C.'}};
 refresh();
}
window.hsjAbrirLembreteImagensManual=abrir;
window.hsjMapReminderV12=function(id){return abrir(id)};
const old=window.renderMap;if(typeof old==='function')window.renderMap=function(){const r=old.apply(this,arguments);document.querySelectorAll('button[data-hsj-map-reminder]').forEach(b=>b.textContent='WhatsApp — lembrete + JPG');return r};
document.querySelectorAll('button[data-hsj-map-reminder]').forEach(b=>b.textContent='WhatsApp — lembrete + JPG');
})();