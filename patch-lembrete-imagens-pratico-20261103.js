(()=>{
'use strict';
if(window.__hsjLembreteImagensManual20261103)return;
window.__hsjLembreteImagensManual20261103=true;
const clock=v=>{const t=String(v||'').slice(0,5);return /^([01]\d|2[0-3]):[0-5]\d$/.test(t)?t:''};
const fmt=d=>{const m=String(d||'').slice(0,10).match(/^(\d{4})-(\d{2})-(\d{2})$/);return m?m[3]+'/'+m[2]+'/'+m[1]:'Não informada'};
const clean=v=>String(v??'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').trim().toUpperCase();
const dateOnly=v=>{const t=String(v||'');if(!/^\d{4}-\d{2}-\d{2}$/.test(t))return '';const d=new Date(t+'T12:00:00Z');return !isNaN(d)&&d.toISOString().slice(0,10)===t?t:''};
const weekday=v=>dateOnly(v)?new Intl.DateTimeFormat('pt-BR',{weekday:'long',timeZone:'UTC'}).format(new Date(v+'T12:00:00Z')).toUpperCase():'';
const dated=v=>dateOnly(v)?fmt(v)+' ('+weekday(v)+')':'[DATA A CONFIRMAR]';
const dayBefore=v=>{if(!dateOnly(v))return '';const d=new Date(v+'T12:00:00Z');d.setUTCDate(d.getUTCDate()-1);return d.toISOString().slice(0,10)};
const bloodFlag=p=>{const raw=clean(String(p?.map_reservations||'').replace(/\[\[HSJ_EXTRA_V2:[A-Za-z0-9+/=]+\]\]/g,''));const m=raw.match(/RESERVA\s+(?:DE\s+)?SANGUE\s*:\s*(SIM|NAO)\b/);return m?m[1]:''};
const number=raw=>{let n=String(raw||'').replace(/\D/g,'');if(n.startsWith('55')&&[12,13].includes(n.length))n=n.slice(2);return [10,11].includes(n.length)?'55'+n:null};
function close(){document.getElementById('hsj-lembrete-imagens-modal')?.remove()}
async function abrir(id){
 const g=window.hsjOrientacoes20261211;if(!g)return alert('Catálogo de orientações ainda não carregado. Atualize a página e reabra o lembrete.');
 let p=S.rows.find(x=>String(x.id)===String(id));if(!p)return alert('Paciente não localizado.');
 try{const fresh=await api('/rest/v1/surgeries?id=eq.'+encodeURIComponent(id)+'&select=id,patient_name,phone,specialty,surgeon,procedure_name,surgery_date,map_reservations,triage_answers');if(!Array.isArray(fresh)||fresh.length!==1)return alert('Paciente não localizado no banco. Atualize o Mapa.');p={...p,...fresh[0]}}catch(e){return alert('Não foi possível conferir os dados atuais do Mapa: '+e.message)}
 const n=number(p.phone);if(!n)return alert('Telefone inválido. Corrija o cadastro antes de enviar.');
 let d;try{const rows=await api('/rest/v1/surgery_appointment_details?surgery_id=eq.'+encodeURIComponent(id)+'&select=scheduled_date,scheduled_time,arrival_time,location,instructions,scheduled_by_name');d=rows?.[0]}catch(e){return alert('Não foi possível consultar o agendamento: '+e.message)}
 if(!d?.scheduled_date||!g.turn(d.scheduled_time))return alert('Confirme data e horário de manhã ou à tarde antes do envio.');
 if(p.surgery_date&&String(p.surgery_date).slice(0,10)!==String(d.scheduled_date).slice(0,10))return alert('Data do agendamento diverge da data no Mapa. Corrija antes de enviar.');
 if(!clock(d.arrival_time)&&typeof window.hsjCorrigirHorarioLembrete==='function')return window.hsjCorrigirHorarioLembrete(id,p,d);
 close();let choice=g.recorded(p,d.instructions);
 const overlay=document.createElement('div');overlay.id='hsj-lembrete-imagens-modal';overlay.style.cssText='position:fixed;inset:0;z-index:2147483645;background:#0b1930bb;display:flex;align-items:center;justify-content:center;padding:16px';
 overlay.innerHTML='<section role="dialog" aria-modal="true" aria-label="Lembrete de pré-agendamento e orientações" style="background:white;color:#152238;width:min(850px,100%);max-height:94vh;overflow:auto;border-radius:13px;padding:22px;box-shadow:0 8px 40px #0005"><div style="display:flex;justify-content:space-between;gap:8px"><h2 style="margin:0">WhatsApp — pré-agendamento + JPG</h2><button type="button" class="btn" id="hsj-close-guide">Fechar</button></div><p id="hsj-guide-patient"></p><div id="hsj-guide-choice"></div><div id="hsj-guide-early" hidden style="margin:12px 0;padding:12px;border:1px solid #b9cadd;border-radius:8px;background:#f8fafc"><strong>Internação antecipada — dados para o lembrete</strong><div style="margin:8px 0"><label for="hsj-early-date">Data da internação antecipada *</label><input id="hsj-early-date" type="date" style="display:block;margin:5px 0"><button type="button" class="btn small" id="hsj-early-prev">Usar o dia anterior à cirurgia</button><p style="margin:6px 0">Horário de chegada para internação: <b>a partir das 14h</b>.</p></div><div id="hsj-early-blood-choice"><label for="hsj-early-blood">Reserva de sangue *</label><select id="hsj-early-blood" style="display:block;margin:5px 0"><option value="">Selecione</option><option value="SIM">SIM</option><option value="NAO">NÃO</option></select></div><div id="hsj-early-collection-wrap" hidden><label for="hsj-early-collection">Data da coleta de sangue *</label><input id="hsj-early-collection" type="date" style="display:block;margin:5px 0"><button type="button" class="btn small" id="hsj-early-same">Usar a data da internação</button></div><p style="font-size:12px;color:#536579;margin:8px 0 0">Confira as datas com o setor. Estes campos personalizam somente este lembrete.</p></div><p id="hsj-guide-warning" style="color:#9a3412;font-weight:bold"></p><label for="hsj-guide-message"><b>Mensagem que será enviada:</b></label><textarea id="hsj-guide-message" rows="13" readonly style="width:100%;margin:8px 0;white-space:pre-wrap"></textarea><div style="display:flex;gap:8px;flex-wrap:wrap"><button type="button" class="btn green" id="hsj-guide-wa">Abrir WhatsApp com lembrete</button><button type="button" class="btn" id="hsj-guide-copy">Copiar texto</button></div><h3>Imagem de orientação</h3><p>Procedimento + acompanhante em um único card. Abra o JPG ou copie e cole no WhatsApp (Ctrl + V).</p><div id="hsj-guide-assets"></div><p id="hsj-guide-status" role="status"></p></section>';
 document.body.append(overlay);const $=s=>overlay.querySelector(s);
 $('#hsj-close-guide').onclick=close;
 $('#hsj-guide-patient').textContent='Paciente: '+p.patient_name+' | '+(p.specialty||'Especialidade não informada')+' | Cirurgia: '+clock(d.scheduled_time)+' | Chegada: '+(clock(d.arrival_time)||'Não informada');
 const status=$('#hsj-guide-status'),message=$('#hsj-guide-message'),assets=$('#hsj-guide-assets'),warning=$('#hsj-guide-warning');
 let conflict=false,early=false;
 const earlyDate=$('#hsj-early-date'),blood=$('#hsj-early-blood'),collection=$('#hsj-early-collection'),surgeryDay=dateOnly(String(d.scheduled_date).slice(0,10));
 const mappedBlood=bloodFlag(p);blood.value=mappedBlood;blood.disabled=!!mappedBlood;
 earlyDate.max=dayBefore(surgeryDay);collection.max=dayBefore(surgeryDay);
 const earlyValid=()=>!!dateOnly(earlyDate.value)&&earlyDate.value<surgeryDay&&['SIM','NAO'].includes(blood.value)&&!!String(p.surgeon||'').trim()&&(blood.value!=='SIM'||(!!dateOnly(collection.value)&&collection.value<surgeryDay));
 const approved=()=>g.validChoice(p,choice)&&!conflict&&!!clock(d.arrival_time)&&(!early||earlyValid());
 const requireApproval=()=>{if(approved())return true;status.textContent=early&&!earlyValid()?'Confirme a data da internação, médico, reserva de sangue e data da coleta (se necessária), antes da cirurgia.':!clock(d.arrival_time)?'Informe o horário de chegada antes de enviar o lembrete.':'Informe a opção obrigatória ou corrija a divergência com o Mapa.';return false};
 if(g.isGeneral(p)||g.isUro(p)){const box=$('#hsj-guide-choice'),uro=g.isUro(p),label=document.createElement('strong');label.textContent=uro?'Internação antecipada da Urologia: ':'Anestesia local: ';box.append(label);if(g.validChoice(p,choice)){box.append(document.createTextNode(['local','sim'].includes(choice)?'SIM':'NÃO'))}else{const hint=document.createElement('p');hint.textContent='Agendamento antigo sem escolha registrada. Selecione para este envio ou retifique o agendamento para salvar a escolha.';box.append(hint);g.choiceButtons(box,choice,v=>{choice=v;refresh()},uro)}}
 earlyDate.onchange=refresh;blood.onchange=refresh;collection.onchange=refresh;
 $('#hsj-early-prev').onclick=()=>{earlyDate.value=dayBefore(surgeryDay);refresh()};
 $('#hsj-early-same').onclick=()=>{if(!dateOnly(earlyDate.value)){status.textContent='Informe primeiro a data da internação.';return}collection.value=earlyDate.value;refresh()};
 function refresh(){
  assets.replaceChildren();const sel=g.selection(p,d.scheduled_time,choice),main=sel.files[0];const arrival=clock(d.arrival_time),expected=main?.period==='manha'?'06:00':main?.period==='tarde'?'11:00':'';
  const mismatch=arrival&&expected&&arrival!==expected?' O horário de chegada do agendamento difere do horário padrão da ficha ('+expected+'). Confirme com a equipe antes de enviar.':'';
  const map=g.mapEarly(p);early=map==='sim'||(g.isUro(p)&&choice==='sim');conflict=!!(g.isUro(p)&&map&&g.validChoice(p,choice)&&map!==choice);$('#hsj-guide-early').hidden=!early;$('#hsj-early-collection-wrap').hidden=!early||blood.value!=='SIM';warning.textContent=(sel.warning||'')+(early?'':mismatch)+(conflict?' A opção de internação antecipada diverge do Mapa. Corrija antes de enviar.':'')+(early&&!String(p.surgeon||'').trim()?' Informe o médico no cadastro antes de enviar.':'')+(early&&!mappedBlood?' Reserva de sangue não informada no Mapa; confirme com o setor.':'')+(early&&main&&main.kind!=='internacao'?' A ficha JPG desta especialidade contém orientações de chegada padrão. Confira sua compatibilidade com a internação antecipada antes de anexá-la.':'');
  $('#hsj-guide-patient').textContent='Paciente: '+p.patient_name+' | '+(p.specialty||'Especialidade não informada')+' | Cirurgia: '+clock(d.scheduled_time)+' | '+(early?'Chegada para internação: a partir das 14h':'Chegada: '+(arrival||'Não informada'));
  const parts=['Olá, '+p.patient_name+'!','Aqui é do Setor de Marcação de Cirurgia do Hospital São José.','','*Confirmamos seu pré-agendamento cirúrgico:*','• Procedimento: '+(p.procedure_name||'Conforme orientação médica'),'• Especialidade: '+(p.specialty||'Conforme cadastro'),'• Data: '+fmt(d.scheduled_date),'• Horário da cirurgia: '+String(d.scheduled_time).slice(0,5),'• Horário de chegada: '+(arrival||'Não informado — confirme antes do envio'),'• Local: '+(d.location||'Hospital São José'),'','⚠️ *ATENÇÃO — APRESENTAÇÃO PRESENCIAL DOS EXAMES É OBRIGATÓRIA*','Antes da data prevista para a cirurgia, compareça pessoalmente ao Setor de Marcação de Cirurgia do Hospital São José com todos os exames pré-operatórios solicitados. A equipe precisa conferir os exames para confirmar a cirurgia.','*A ausência dessa conferência presencial poderá resultar na suspensão da cirurgia.*','','*ORIENTAÇÕES PARA O PREPARO*',main?'• '+g.prep(main):'• Confirme diretamente com a equipe o horário de início do jejum e o preparo específico; não utilize orientações de outra especialidade ou turno.','• Leve RG, CPF, Cartão SUS, comprovante de residência, exames solicitados e parecer cardiológico, se indicado.','• Não suspenda nem altere medicamentos por conta própria. Siga o plano individual de medicamentos validado pela equipe assistencial.','• Venha de banho tomado, com roupa confortável e itens de higiene. Retire joias, piercings, objetos metálicos, esmalte escuro, unhas postiças, alongamento de cílios e apliques.','• Em caso de febre, tosse, gripe ou crise alérgica, avise o hospital.','• É obrigatório trazer acompanhante adulto (maior de 18 anos), com documento oficial com foto, da admissão até a alta.'];
  if(early){
   const prepIndex=parts.indexOf('*ORIENTAÇÕES PARA O PREPARO*');
   if(main?.kind!=='internacao'&&prepIndex>=0)parts[prepIndex+1]='• Confirme com a equipe as orientações de jejum para a internação e para o procedimento.';
   const alertIndex=parts.findIndex(v=>v.includes('APRESENTAÇÃO PRESENCIAL DOS EXAMES'));
   const doctor=String(p.surgeon||'').trim(),doctorLabel=/^dr(?:a)?\.?\s/i.test(doctor)?doctor:'Dr(a). '+(doctor||'[MÉDICO A CONFIRMAR]');
   const header=['Olá, '+p.patient_name+'!','Aqui é do Setor de Marcação de Cirurgia do Hospital São José.','','*ATENÇÃO AO AGENDAMENTO DA INTERNAÇÃO ANTECIPADA‼️*','','Paciente *'+p.patient_name+'* deve comparecer ao Hospital São José no dia *'+dated(earlyDate.value)+'* para já ficar *INTERNADO(A).*','','*Horário de chegada para internação: a partir das 14h.*','','O procedimento cirúrgico será realizado no dia *'+dated(surgeryDay)+'*, com o(a) *'+doctorLabel+'*.','• Horário da cirurgia: '+clock(d.scheduled_time),'• Procedimento: '+(p.procedure_name||'Conforme orientação médica'),'• Especialidade: '+(p.specialty||'Conforme cadastro'),'• Local: '+(d.location||'Hospital São José — Centro Cirúrgico'),''];
   if(blood.value==='SIM')header.push('*RESERVA DE SANGUE:*','*No dia '+dated(collection.value)+', o(a) senhor(a) também realizará uma coleta de sangue, pois a sua cirurgia requer uma reserva de sangue.*','');
   parts.splice(0,alertIndex,...header);
  }
  if(main?.orthosis)parts.push('• Traga a órtese, se solicitada pelo médico.');

  const extra=g.strip(d.instructions);if(extra)parts.push('','*Orientações adicionais:* '+extra);
  parts.push('',(early?'*RESPONSÁVEL PELO AGENDAMENTO:* ':'Responsável pelo agendamento: ')+(d.scheduled_by_name||'Equipe de agendamento'),'Dúvidas: (79) 2105-1000 / 2105-1059 | WhatsApp (79) 99649-7174.','Por favor, confirme o recebimento e a ciência das orientações.');
  message.value=parts.join('\n');
  for(const a of sel.files)g.assetActions(assets,a,status,approved);
  if(!sel.files.length)assets.textContent='Nenhuma ficha correspondente disponível. Solicite o documento à equipe.';
  status.textContent='';
 }
 $('#hsj-guide-wa').onclick=()=>{if(!requireApproval())return;window.open('https://wa.me/'+n+'?text='+encodeURIComponent(message.value),'_blank','noopener,noreferrer');status.textContent='Confira o número e o texto na conversa; confirme o envio e cole a imagem única na conversa.'};
 $('#hsj-guide-copy').onclick=async()=>{if(!requireApproval())return;try{await navigator.clipboard.writeText(message.value);status.textContent='Texto copiado.'}catch(_){message.focus();message.select();status.textContent='Selecione e copie o texto com Ctrl + C.'}};
 refresh();
}
window.hsjAbrirLembreteImagensManual=abrir;
window.hsjMapReminderV12=function(id){return abrir(id)};
const old=window.renderMap;if(typeof old==='function')window.renderMap=function(){const r=old.apply(this,arguments);document.querySelectorAll('button[data-hsj-map-reminder]').forEach(b=>b.textContent='WhatsApp — lembrete + JPG');return r};
document.querySelectorAll('button[data-hsj-map-reminder]').forEach(b=>b.textContent='WhatsApp — lembrete + JPG');
})();