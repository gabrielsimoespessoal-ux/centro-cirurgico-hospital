(()=>{
'use strict';
if(window.__hsjOrientacoesWhatsApp20261103)return;
window.__hsjOrientacoesWhatsApp20261103=true;
const normal=s=>String(s??'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').toUpperCase().trim();
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const marker=/^Tipo de anestesia registrado pela equipe: (LOCAL|NAO LOCAL)\s*\n/i;
const strip=s=>String(s||'').replace(marker,'').trim();
const savedChoice=s=>{const m=String(s||'').match(marker);return m?normal(m[1])==='LOCAL'?'local':'nao-local':''};
const isGeneral=p=>/CIRURGIA\s+GERAL|^GERAL$/.test(normal(p?.specialty));
const turn=t=>/^([01]\d|2[0-3]):[0-5]\d/.test(String(t||''))?Number(String(t).slice(0,2))<12?'manha':Number(String(t).slice(0,2))<19?'tarde':'':'';
const items={};
const add=(key,label,period,kind,meds,extra={})=>items[key]={key,label,period,kind,meds,...extra};
add('cabeca-pescoco-manha','Cabeça e pescoço — manhã','manha','padrao','sete');
add('geral-manha','Cirurgia geral — manhã','manha','padrao','tres-cinco-sete');
add('geral-tarde','Cirurgia geral — tarde','tarde','padrao','tres-cinco-sete');
add('geral-local-manha','Cirurgia geral — sedação local — manhã','manha','local','tres-cinco-sete');
add('geral-local-tarde','Cirurgia geral — sedação local — tarde','tarde','local','tres-cinco-sete');
add('ortopedia-manha','Ortopedia — manhã','manha','padrao','tres-cinco-sete');
add('ortopedia-tarde','Ortopedia — tarde','tarde','padrao','tres-cinco-sete');
add('plastica-tarde','Cirurgia plástica — tarde','tarde','padrao','sete');
add('urologia-manha','Urologia — manhã','manha','padrao','sete');
add('urologia-tarde','Urologia — tarde','tarde','padrao','sete');
add('vascular-manha','Vascular — manhã','manha','padrao','sete',{shortExams:true});
add('leonardo-cortez-manha','Dr. Leonardo Cortez — manhã','manha','padrao','sete',{shortExams:true,orthosis:true});
add('urologia-internacao-antecipada','Internação antecipada — Urologia','','internacao','sete');
add('acompanhantes','Orientações para acompanhantes','','acompanhantes','',{svg:'/orientacoes/acompanhantes.svg'});
function early(p){const m=String(p?.map_reservations||'').match(/\[\[HSJ_EXTRA_V2:([A-Za-z0-9+/=]+)\]\]/);if(m)try{return normal(JSON.parse(decodeURIComponent(escape(atob(m[1])))).pre)==='SIM'}catch(_){}return /INTERNACAO ANTECIPADA\s*:\s*SIM/.test(normal(p?.map_reservations))}
function selection(p,h,choice){
 const s=normal(p?.specialty),doc=normal(p?.surgeon),t=turn(h);let key='';
 if(!t)return {files:[],warning:'Informe horário válido de manhã ou à tarde. Nenhuma ficha de outro turno será utilizada.'};
 if(isGeneral(p)){if(!['local','nao-local'].includes(choice))return {files:[],warning:'Escolha obrigatoriamente se a anestesia é local ou não local, conforme confirmação da equipe.'};key='geral-'+(choice==='local'?'local-':'')+t}
 else if(/LEONARDO.*CORTEZ/.test(doc))key='leonardo-cortez-'+t;
 else if(/UROLOG/.test(s))key='urologia-'+t;
 else if(/ORTOPED|TRAUMATOL/.test(s))key='ortopedia-'+t;
 else if(/CABECA.*PESCOCO/.test(s))key='cabeca-pescoco-'+t;
 else if(/PLASTIC/.test(s))key='plastica-'+t;
 else if(/VASCULAR|ANGIOLOG/.test(s))key='vascular-'+t;
 const files=items[key]?[items[key]]:[];
 const warning=files.length?'':'Não existe ficha fornecida para esta especialidade/médico e turno. Solicite a orientação específica à equipe; não substitua por outra ficha.';
 if(/UROLOG/.test(s)&&early(p))files.push(items['urologia-internacao-antecipada']);
 files.push(items.acompanhantes);
 return {files,warning};
}
function prep(a){
 if(a.kind==='internacao')return 'Pré-internamento: não é necessário jejum de água e comida para a admissão antecipada. O jejum para a cirurgia será definido pela equipe.';
 if(a.kind==='local')return 'A ficha institucional de anestesia local informa que não é necessário jejum. Só siga essa orientação se a equipe confirmar anestesia exclusivamente local, sem sedação que exija jejum.';
 return 'Jejum da ficha institucional: a partir das '+(a.period==='manha'?'23h do dia anterior':'05h do dia da cirurgia')+', inclusive água, salvo orientação individual da equipe anestésica.';
}
function blocks(a){
 const first=a.kind==='internacao'?['Para a pré-internação, não precisa vir em jejum de água e comida.','Vir acompanhado de uma pessoa maior de 18 anos.','Confirmar com a equipe o horário de admissão antecipada e o jejum para a cirurgia.']: [prep(a),'Chegada prevista na ficha: '+(a.period==='manha'?'06h00':'11h00')+' (confirmar o horário individual informado no agendamento).'];
 let exams=a.kind==='internacao'?'Trazer hemograma, ureia, creatinina, glicemia em jejum, coagulograma, urocultura, raio X de tórax PA e perfil e ECG, com validade de até 6 meses.':(a.kind==='local'||a.key==='geral-tarde'?'Trazer todos os exames solicitados pelo médico: ':'Trazer todos os exames, se solicitados pelo médico: ')+'hemograma, ureia, creatinina, glicemia em jejum, coagulograma, urocultura e ECG'+(a.shortExams?'.':', raio X de tórax AP e perfil e exames de imagem (validade de até 6 meses, conforme ficha).');
 const drugs=a.meds==='tres-cinco-sete'?['Xarelto (rivaroxabana) e Vasogard (cilostazol): a ficha prevê 3 dias de suspensão.','Marevan (varfarina): a ficha prevê 5 dias de suspensão e coagulograma.','Somalgin (AAS) e clopidogrel: a ficha prevê 7 dias de suspensão.']:['Somalgin (AAS), Marevan (varfarina), Xarelto (rivaroxabana), Vasogard (cilostazol) e clopidogrel: a ficha prevê 7 dias de suspensão.'+(['cabeca-pescoco-manha','plastica-tarde','urologia-manha','urologia-tarde','urologia-internacao-antecipada'].includes(a.key)?' Coletar coagulograma conforme orientação.':'')];
 return [['HORÁRIOS IMPORTANTES',first],['DOCUMENTOS E EXAMES OBRIGATÓRIOS (ORIGINAIS)',['RG, CPF, Cartão SUS e comprovante de residência.',exams,'Trazer todos os exames de imagem com validade de até 1 ano e também os antigos.',a.kind==='internacao'?'Parecer/relatório e exames do cardiologista até 6 meses, se houver cardiopatia e se liberado pelo médico.':'Parecer/relatório do cardiologista caso possua doença cardíaca.',...(a.orthosis?['Trazer órtese, se solicitada pelo médico.']:[])]],['MEDICAMENTOS — CONFIRMAÇÃO INDIVIDUAL OBRIGATÓRIA',['Não suspenda ou altere medicamentos por conta própria. A equipe assistencial deve confirmar individualmente o plano de jejum e medicações.','A ficha orienta tomar o medicamento habitual de pressão com pouca água e não tomar o de diabetes no dia da cirurgia, conforme validação médica.',...drugs]],['PREPARO PESSOAL',['Vir com banho tomado, roupas confortáveis e itens de higiene pessoal.','Retirar unhas de gel/postiças, esmalte escuro, alongamento de cílios, apliques, brincos, anéis, piercings, joias, relógios e objetos metálicos.','Em caso de tosse, febre, gripe ou crise alérgica, avisar o hospital para reavaliação.']],['ACOMPANHANTE E ALTA',['É necessária a presença de acompanhante adulto responsável, maior de 18 anos, desde a admissão até a alta.','A liberação ocorre com acompanhante; o transporte de volta é de responsabilidade do paciente e acompanhante.']],['APRESENTAÇÃO ANTECIPADA DOS EXAMES — OBRIGATÓRIA',['Antes da data prevista para a cirurgia, compareça presencialmente ao Setor de Marcação de Cirurgia com todos os exames pré-operatórios solicitados para conferência e confirmação. A não apresentação poderá resultar na suspensão do procedimento.']]];
}
function canvasFor(a){
 const cv=document.createElement('canvas'),width=1500,pad=85;cv.width=width;cv.height=3000;let c=cv.getContext('2d'),y=0;
 const lines=(s,size,bold=false,max=width-2*pad-40)=>{c.font=(bold?'bold ':'')+size+'px Arial';const arr=[];for(const paragraph of String(s).split('\n')){let line='';for(const word of paragraph.split(/\s+/)){const next=line?line+' '+word:word;if(c.measureText(next).width>max&&line){arr.push(line);line=word}else line=next}arr.push(line)}return arr};
 const content=blocks(a);let total=265;
 for(const [head,arr] of content){total+=52+lines(head,34,true).length*43;for(const s of arr)total+=lines(s,29).length*39+12}
 cv.height=total+150;c=cv.getContext('2d');c.fillStyle='#fff';c.fillRect(0,0,width,cv.height);c.fillStyle='#18365c';c.fillRect(0,0,width,170);c.textAlign='center';c.fillStyle='#fff';c.font='bold 47px Arial';c.fillText('HOSPITAL SÃO JOSÉ',width/2,68);c.font='26px Arial';c.fillText('Av. João Ribeiro, 846 — Santo Antônio, Aracaju/SE',width/2,115);c.fillText('ORIENTAÇÕES PRÉ-OPERATÓRIAS — VERSÃO ADAPTADA',width/2,151);
 c.textAlign='left';y=206;c.fillStyle='#18365c';c.font='bold 40px Arial';for(const l of lines(a.label.toUpperCase(),40,true,width-2*pad)){c.fillText(l,pad,y);y+=45}y+=18;
 for(const [head,arr] of content){c.fillStyle='#b32435';for(const l of lines(head,34,true)){c.fillText(l,pad,y);y+=43}c.fillStyle='#202631';for(const s of arr){const ll=lines(s,29);c.fillText('•',pad,y);for(const l of ll){c.fillText(l,pad+32,y);y+=39}y+=12}y+=30}
 c.fillStyle='#18365c';c.font='bold 27px Arial';c.fillText('NIR / Regulação e agendamento: (79) 2105-1000 / 2105-1059',pad,y);y+=35;c.fillText('WhatsApp: (79) 99649-7174',pad,y);
 return cv;
}
const toBlob=(cv,type)=>new Promise((resolve,reject)=>cv.toBlob(b=>b?resolve(b):reject(Error('Falha na geração da imagem')),type,.94));
const cache=new Map();
async function jpeg(a){
 if(!cache.has(a.key))cache.set(a.key,(async()=>{
  try{const res=await fetch('/orientacoes/jpg/'+a.key+'.jpg',{cache:'no-store'});if(res.ok&&/^image\/jpeg/i.test(res.headers.get('content-type')||''))return await res.blob()}catch(_){}
  if(a.svg){const res=await fetch(a.svg);if(!res.ok)throw Error('Ficha de acompanhantes indisponível.');const u=URL.createObjectURL(new Blob([await res.text()],{type:'image/svg+xml'}));try{const im=new Image();await new Promise((resolve,reject)=>{im.onload=resolve;im.onerror=reject;im.src=u});const cv=document.createElement('canvas');cv.width=im.naturalWidth;cv.height=im.naturalHeight;const ctx=cv.getContext('2d');ctx.fillStyle='#fff';ctx.fillRect(0,0,cv.width,cv.height);ctx.drawImage(im,0,0);return await toBlob(cv,'image/jpeg')}finally{URL.revokeObjectURL(u)}}
  return toBlob(canvasFor(a),'image/jpeg');
 })());
 try{return await cache.get(a.key)}catch(e){cache.delete(a.key);throw e}
}
async function png(a){const jpg=await jpeg(a);const im=await createImageBitmap(jpg);try{const cv=document.createElement('canvas');cv.width=im.width;cv.height=im.height;cv.getContext('2d').drawImage(im,0,0);return await toBlob(cv,'image/png')}finally{im.close()}}
function download(blob,name){const u=URL.createObjectURL(blob),a=document.createElement('a');a.href=u;a.download=name;document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(u),60000)}
function assetActions(parent,a,status,approved=()=>true){
 const row=document.createElement('div');row.style.cssText='padding:10px;border:1px solid #cbd5e1;border-radius:8px;margin:8px 0;display:flex;gap:8px;flex-wrap:wrap;align-items:center';
 const name=document.createElement('strong');name.textContent=a.label;name.style.flex='1 1 190px';row.append(name);
 const act=(label,fn)=>{const b=document.createElement('button');b.type='button';b.className='btn small';b.textContent=label;b.onclick=fn;row.append(b)};
 const guard=()=>{if(approved())return true;status.textContent='Confirme a validação das orientações com a equipe assistencial antes de abrir ou copiar.';return false};
 act('Abrir JPG',async()=>{if(!guard())return;const pop=window.open('about:blank','_blank');try{const b=await jpeg(a);if(!pop){download(b,a.key+'.jpg');status.textContent='Pop-up bloqueado. JPG baixado.';return}pop.opener=null;const u=URL.createObjectURL(b);pop.location.href=u;setTimeout(()=>URL.revokeObjectURL(u),300000);status.textContent='JPG aberto. Clique com o botão direito e copie a imagem.'}catch(e){pop?.close();status.textContent=e.message}});
 act('Copiar imagem',async()=>{if(!guard())return;try{if(!navigator.clipboard?.write||!window.ClipboardItem)throw Error('Use Abrir JPG e copie com o botão direito.');await navigator.clipboard.write([new ClipboardItem({'image/png':png(a)})]);status.textContent='Imagem copiada. Cole na conversa com Ctrl + V.'}catch(e){status.textContent='Não foi possível copiar diretamente. Use Abrir JPG ou Baixar JPG.'}});
 act('Baixar JPG',async()=>{if(!guard())return;try{download(await jpeg(a),a.key+'.jpg');status.textContent='JPG baixado. Anexe na conversa do paciente.'}catch(e){status.textContent=e.message}});
 parent.append(row);
}
function choiceButtons(parent,initial,onChange){
 const group=document.createElement('div');group.style.cssText='display:flex;gap:8px;flex-wrap:wrap;margin:8px 0';group.setAttribute('role','group');group.setAttribute('aria-label','Anestesia local obrigatória');
 let value=initial||'';
 const buttons=['local','nao-local'].map(v=>{const b=document.createElement('button');b.type='button';b.textContent=v==='local'?'SIM — Local':'NÃO — Não local';b.onclick=()=>{value=v;paint();onChange(v)};group.append(b);return [v,b]});
 function paint(){for(const [v,b] of buttons){b.className='btn '+(value===v?'primary':'');b.setAttribute('aria-pressed',String(value===v))}}paint();parent.append(group);
}
function renderGuide(id){
 const p=S.rows.find(r=>String(r.id)===String(id)),mb=document.querySelector('#modal .modal .mb'),time=document.getElementById('ac_time'),ins=document.getElementById('ac_instructions');if(!p||!mb||!time||!ins)return;
 document.getElementById('hsj-orientacoes-anexos')?.remove();
 const area=document.createElement('section');area.id='hsj-orientacoes-anexos';area.style.cssText='margin-top:16px;padding:15px;border:1px solid #cbd5e1;border-radius:10px;background:#f8fafc';
 const raw=ins.value;area.dataset.choice=isGeneral(p)?savedChoice(raw):'';ins.value=strip(raw);
 const title=document.createElement('h3');title.textContent='Orientações pré-operatórias por especialidade e turno — JPG';area.append(title);
 const selector=document.createElement('div');area.append(selector);
 const box=document.createElement('div');area.append(box);
 const valid=document.createElement('label');valid.style.cssText='display:block;margin:8px 0;color:#9a3412;font-weight:bold';const check=document.createElement('input');check.type='checkbox';valid.append(check,document.createTextNode(' Confirmei as orientações de jejum e medicamentos com a equipe assistencial para este paciente.'));area.append(valid);
 const status=document.createElement('p');status.setAttribute('role','status');area.append(status);
 if(isGeneral(p)){const l=document.createElement('strong');l.textContent='A anestesia é local? * (confirmação obrigatória da equipe)';selector.append(l);choiceButtons(selector,area.dataset.choice,v=>{area.dataset.choice=v;check.checked=false;update()});const hint=document.createElement('p');hint.textContent='Somente escolha local se a equipe confirmar técnica exclusivamente local, sem sedação que exija jejum.';selector.append(hint)}
 function update(){box.replaceChildren();const sel=selection(p,time.value,area.dataset.choice);if(sel.warning){const w=document.createElement('p');w.style.color='#b42318';w.textContent=sel.warning;box.append(w)}for(const a of sel.files)assetActions(box,a,status,()=>check.checked);status.textContent='O lembrete sempre exige apresentação presencial antecipada dos exames. As fichas são versões adaptadas dos documentos, salvo quando o JPG original estiver disponível. Valide antes do envio.'}
 mb.append(area);time.addEventListener('change',()=>{check.checked=false;update()});update();
}
const oldOpen=window.hsjAgendaSurgery;
if(typeof oldOpen==='function')window.hsjAgendaSurgery=async function(id){const result=await oldOpen.apply(this,arguments);renderGuide(id);return result};
const oldSave=window.hsjSaveSurgery;
if(typeof oldSave==='function')window.hsjSaveSurgery=async function(id){
 const p=S.rows.find(r=>String(r.id)===String(id)),ins=document.getElementById('ac_instructions'),area=document.getElementById('hsj-orientacoes-anexos');
 if(!isGeneral(p))return oldSave.apply(this,arguments);
 const choice=area?.dataset.choice;if(!['local','nao-local'].includes(choice)){const err=document.getElementById('ac_err');if(err)err.textContent='Informe obrigatoriamente se a anestesia da Cirurgia Geral é local ou não local.';area?.scrollIntoView({block:'center'});return false}
 if(!ins||!strip(ins.value))return oldSave.apply(this,arguments);
 const original=ins.value;ins.value='Tipo de anestesia registrado pela equipe: '+(choice==='local'?'LOCAL':'NAO LOCAL')+'\n'+strip(original);try{return await oldSave.apply(this,arguments)}finally{if(ins.isConnected)ins.value=original}
};
window.hsjOrientacoes20261211={selection,isGeneral,savedChoice,strip,prep,items,assetActions,choiceButtons,esc,turn,early};
})();