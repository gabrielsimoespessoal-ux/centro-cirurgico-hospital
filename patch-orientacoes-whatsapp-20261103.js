(()=>{
'use strict';
if(window.__hsjOrientacoesWhatsApp20261103)return;
window.__hsjOrientacoesWhatsApp20261103=true;
const normal=s=>String(s??'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').toUpperCase().trim();
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const marker=/^(?:Tipo de anestesia registrado pela equipe: (?:LOCAL|NAO LOCAL)|Internação antecipada da Urologia registrada pela equipe: (?:SIM|NAO))\s*\n/i;
function strip(s){let v=String(s||'');while(marker.test(v))v=v.replace(marker,'');return v.trim()}
const savedChoice=s=>{const m=String(s||'').match(/^Tipo de anestesia registrado pela equipe: (LOCAL|NAO LOCAL)\s*\n/i);return m?normal(m[1])==='LOCAL'?'local':'nao-local':''};
const savedEarly=s=>{const m=String(s||'').match(/^Internação antecipada da Urologia registrada pela equipe: (SIM|NAO)\s*\n/i);return m?normal(m[1])==='SIM'?'sim':'nao':''};
const isGeneral=p=>/CIRURGIA\s+GERAL|^GERAL$/.test(normal(p?.specialty));
const isUro=p=>/UROLOG/.test(normal(p?.specialty));
function recorded(p,ins=''){const a=p?.triage_answers||{};return isGeneral(p)?(a.anestesia_local==='SIM'?'local':normal(a.anestesia_local)==='NAO'?'nao-local':savedChoice(ins)):isUro(p)?(a.internacao_antecipada_urologia==='SIM'?'sim':normal(a.internacao_antecipada_urologia)==='NAO'?'nao':savedEarly(ins)):''}
function validChoice(p,c){return isGeneral(p)?['local','nao-local'].includes(c):isUro(p)?['sim','nao'].includes(c):true}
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
function mapEarly(p){const raw=String(p?.map_reservations||''),m=raw.match(/\[\[HSJ_EXTRA_V2:([A-Za-z0-9+/=]+)\]\]/);if(m)try{const v=normal(JSON.parse(decodeURIComponent(escape(atob(m[1])))).pre);if(v==='SIM'||v==='NAO')return v==='SIM'?'sim':'nao'}catch(_){}const v=normal(raw).match(/INTERNACAO ANTECIPADA\s*:\s*(SIM|NAO)/);return v?v[1]==='SIM'?'sim':'nao':''}
function selection(p,h,choice){const t=turn(h),s=normal(p?.specialty),doc=normal(p?.surgeon);let key='';
 if(!validChoice(p,choice))return {files:[],warning:isGeneral(p)?'Informe se a anestesia é local.':'Informe se haverá internação antecipada da Urologia.'};
 if(!t)return {files:[],warning:'Informe horário válido de manhã ou à tarde.'};
 if(isGeneral(p))key='geral-'+(choice==='local'?'local-':'')+t;
 else if(isUro(p))key=choice==='sim'?'urologia-internacao-antecipada':'urologia-'+t;
 else if(/LEONARDO.*CORTEZ/.test(doc))key='leonardo-cortez-'+t;
 else if(/ORTOPED|TRAUMATOL/.test(s))key='ortopedia-'+t;
 else if(/CABECA.*PESCOCO/.test(s))key='cabeca-pescoco-'+t;
 else if(/PLASTIC/.test(s))key='plastica-'+t;
 else if(/VASCULAR|ANGIOLOG/.test(s))key='vascular-'+t;
 return items[key]?{files:[items[key]],warning:''}:{files:[],warning:'Não há ficha específica fornecida para esta especialidade/médico e turno. Solicite a orientação à equipe.'};
}
function prep(a){
 if(a.kind==='internacao')return 'Pré-internamento: não é necessário jejum de água e comida para a admissão antecipada. O jejum para a cirurgia será definido pela equipe.';
 if(a.kind==='local')return 'A ficha institucional de anestesia local informa que não é necessário jejum. Só siga essa orientação se a equipe confirmar anestesia exclusivamente local, sem sedação que exija jejum.';
 return 'Jejum da ficha institucional: a partir das '+(a.period==='manha'?'23h do dia anterior':'05h do dia da cirurgia')+', inclusive água, salvo orientação individual da equipe anestésica.';
}
function blocks(a){
 const first=a.kind==='internacao'?['Para a pré-internação, não precisa vir em jejum de água e comida.','Vir acompanhado de uma pessoa maior de 18 anos.','Confirmar com a equipe o horário de admissão antecipada e o jejum para a cirurgia.']: [prep(a),'Chegada prevista na ficha: '+(a.period==='manha'?'06h00':'11h00')+' (confirmar o horário individual informado no agendamento).'];
 let exams=a.kind==='internacao'?'Trazer hemograma, ureia, creatinina, glicemia em jejum, coagulograma, urocultura, raio X de tórax PA e perfil e ECG, com validade de até 6 meses.':(a.kind==='local'||a.key==='geral-tarde'?'Trazer todos os exames solicitados pelo médico: ':'Trazer todos os exames, se solicitados pelo médico: ')+'hemograma, ureia, creatinina, glicemia em jejum, coagulograma, urocultura e ECG'+(a.shortExams?'.':', raio X de tórax AP e perfil e exames de imagem (validade de até 6 meses, conforme ficha).');
 const drugs=['Informe todos os medicamentos que utiliza. O plano individual de suspensão e a necessidade de coagulograma devem ser definidos pela equipe assistencial.'];
 return [['HORÁRIOS IMPORTANTES',first],['DOCUMENTOS E EXAMES OBRIGATÓRIOS (ORIGINAIS)',['RG, CPF, Cartão SUS e comprovante de residência.',exams,'Trazer todos os exames de imagem com validade de até 1 ano e também os antigos.',a.kind==='internacao'?'Parecer/relatório e exames do cardiologista até 6 meses, se houver cardiopatia e se liberado pelo médico.':'Parecer/relatório do cardiologista caso possua doença cardíaca.',...(a.orthosis?['Trazer órtese, se solicitada pelo médico.']:[])]],['MEDICAMENTOS — CONFIRMAÇÃO INDIVIDUAL OBRIGATÓRIA',['Não suspenda ou altere medicamentos por conta própria. A equipe assistencial deve confirmar individualmente o plano de jejum e medicações.','Confirme individualmente com a equipe o uso de remédios para pressão, diabetes, anticoagulantes e antiagregantes.',...drugs]],['PREPARO PESSOAL',['Vir com banho tomado, roupas confortáveis e itens de higiene pessoal.','Retirar unhas de gel/postiças, esmalte escuro, alongamento de cílios, apliques, brincos, anéis, piercings, joias, relógios e objetos metálicos.','Em caso de tosse, febre, gripe ou crise alérgica, avisar o hospital para reavaliação.']],['ACOMPANHANTE E ALTA',['É obrigatório vir com acompanhante adulto, maior de 18 anos, com documento oficial com foto, desde a admissão até a alta. Deve aguardar no local até o término do procedimento.','O transporte de volta é de responsabilidade do paciente e acompanhante.','Conforme orientação institucional, têm direito a acompanhante em tempo integral: menores de 18 anos, pessoas idosas, mulheres, pessoas com deficiência, pacientes oncológicos e pessoas indígenas.']],['APRESENTAÇÃO ANTECIPADA DOS EXAMES — OBRIGATÓRIA',['Antes da data prevista para a cirurgia, compareça presencialmente ao Setor de Marcação de Cirurgia com todos os exames pré-operatórios solicitados para conferência e confirmação. A não apresentação poderá resultar na suspensão do procedimento.']]];
}
const LOGO="data:image/jpeg;base64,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";
async function canvasFor(a){
 const logo=new Image();await new Promise((resolve,reject)=>{logo.onload=resolve;logo.onerror=()=>reject(Error('Logomarca indisponível'));logo.src=LOGO});
 const cv=document.createElement('canvas'),width=1400,pad=80;cv.width=width;cv.height=100;let c=cv.getContext('2d');
 const font=(size,bold=false,italic=false)=>c.font=(italic?'italic ':'')+(bold?'bold ':'')+size+'px Arial';
 function wrap(text,size,bold=false,max=width-2*pad){font(size,bold);const arr=[];let line='';for(const word of String(text).split(/\s+/)){const next=line?line+' '+word:word;if(line&&c.measureText(next).width>max){arr.push(line);line=word}else line=next}if(line)arr.push(line);return arr}
 const content=blocks(a);content.unshift(content.pop());
 const titles=wrap(a.label.toUpperCase(),32,true,width-2*pad);
 const sections=content.map(([head,arr],i)=>{const heading=wrap(head,29,true,width-2*pad-60),body=arr.map(v=>wrap(v,29,false,width-2*pad-44));return {heading,body,i,height:heading.length*38+14+body.reduce((n,ls)=>n+ls.length*39+11,0)+30}});
 const top=176+titles.length*40+32;cv.height=top+sections.reduce((n,p)=>n+p.height,0)+120;c=cv.getContext('2d');
 c.fillStyle='#ffffff';c.fillRect(0,0,width,cv.height);
 // Recorte circular do símbolo original: exclui o texto e o fundo retangular.
 const iw=logo.naturalWidth||logo.width,ih=logo.naturalHeight||logo.height,side=Math.min(iw*.95,ih*.57),sx=(iw-side)/2,sy=ih*.035;
 const diameter=90,lx=pad,ly=37;c.save();c.beginPath();c.arc(lx+diameter/2,ly+diameter/2,diameter/2,0,Math.PI*2);c.clip();c.drawImage(logo,sx,sy,side,side,lx,ly,diameter,diameter);c.restore();
 c.fillStyle='#111111';c.textAlign='center';font(40,true);c.fillText('Orientações Pré-Operatórias',width/2,65);font(22,false,true);c.fillText('Orientações ao paciente',width/2,105);font(20);c.fillText('Av. João Ribeiro, 846 — Santo Antônio, Aracaju/SE',width/2,140);
 let y=181;font(32,true);for(const line of titles){c.fillText(line,width/2,y);y+=40}
 c.strokeStyle='#b6b6b6';c.lineWidth=1.5;c.beginPath();c.moveTo(pad,y-12);c.lineTo(width-pad,y-12);c.stroke();y+=24;c.textAlign='left';
 function symbol(i,x,yy){c.strokeStyle='#333';c.fillStyle='#333';c.lineWidth=2.5;const r=15;c.beginPath();c.arc(x+r,yy-10,r,0,2*Math.PI);c.stroke();c.textAlign='center';font(20,true);c.fillText(['!','H','D','+','P','A'][i]||'•',x+r,yy-3);c.textAlign='left'}
 for(const p of sections){const start=y;symbol(p.i,pad,y);c.fillStyle='#111';font(29,true);for(const line of p.heading){c.fillText(line,pad+48,y);y+=38}y+=14;c.fillStyle='#222';font(29);for(const ls of p.body){c.fillText('•',pad+7,y);for(const line of ls){c.fillText(line,pad+36,y);y+=39}y+=11}y+=30;c.strokeStyle='#dedede';c.lineWidth=1;c.beginPath();c.moveTo(pad,y-13);c.lineTo(width-pad,y-13);c.stroke()}
 c.fillStyle='#111';font(23,true);c.fillText('Dúvidas ou imprevistos? NIR / Regulação e agendamento',pad,y+9);font(23);c.fillText('(79) 2105-1000 / 2105-1059  |  WhatsApp (79) 99649-7174',pad,y+43);return cv;
}
const toBlob=(cv,type)=>new Promise((resolve,reject)=>cv.toBlob(b=>b?resolve(b):reject(Error('Falha na geração da imagem')),type,.94));
const cache=new Map();
async function canvas(a){if(!cache.has(a.key))cache.set(a.key,canvasFor(a));try{return await cache.get(a.key)}catch(e){cache.delete(a.key);throw e}}
async function jpeg(a){return toBlob(await canvas(a),'image/jpeg')}
async function png(a){return toBlob(await canvas(a),'image/png')}
function blobData(blob){return new Promise((resolve,reject)=>{const reader=new window.FileReader();reader.onload=()=>resolve(String(reader.result));reader.onerror=()=>reject(Error('Não foi possível preparar a imagem.'));reader.readAsDataURL(blob)})}
function objectApi(){for(const api of [window.URL,window.webkitURL])if(api&&typeof api.createObjectURL==='function'&&typeof api.revokeObjectURL==='function')return api;return null}
async function imageSource(blob){const api=objectApi();if(api){try{const src=api.createObjectURL(blob);return {src,dispose:()=>api.revokeObjectURL(src)}}catch(_){}}return {src:await blobData(blob),dispose:()=>{}}}
async function download(blob,name){const {src,dispose}=await imageSource(blob);const a=document.createElement('a');a.href=src;a.download=name;document.body.append(a);try{a.click()}finally{a.remove();setTimeout(dispose,60000)}}
async function showImage(pop,blob,title){const {src,dispose}=await imageSource(blob);try{const d=pop.document;d.title=title;d.body.replaceChildren();d.body.style.cssText='margin:0;background:#fff;text-align:center';const img=d.createElement('img');img.alt=title;img.style.cssText='max-width:100%;height:auto;display:block;margin:auto';img.src=src;d.body.append(img);pop.opener=null;pop.addEventListener('pagehide',dispose,{once:true})}catch(e){dispose();throw e}}
function assetActions(parent,a,status,approved=()=>true){
 const row=document.createElement('div');row.style.cssText='padding:10px;border:1px solid #cbd5e1;border-radius:8px;margin:8px 0;display:flex;gap:8px;flex-wrap:wrap;align-items:center';
 const name=document.createElement('strong');name.textContent=a.label+' + acompanhante';name.style.flex='1 1 190px';row.append(name);
 const act=(label,fn)=>{const b=document.createElement('button');b.type='button';b.className='btn small';b.textContent=label;b.onclick=async()=>{if(!guard())return;b.disabled=true;try{await fn()}catch(e){status.textContent=e?.message||'Não foi possível concluir a ação.'}finally{b.disabled=false}};row.append(b)};
 const guard=()=>{if(approved())return true;status.textContent='Confira a opção obrigatória antes de abrir ou copiar.';return false};
 act('Abrir JPG',async()=>{const pop=window.open('about:blank','_blank');try{const b=await jpeg(a);if(!pop){await download(b,a.key+'.jpg');status.textContent='Pop-up bloqueado. JPG baixado.';return}await showImage(pop,b,a.label);status.textContent='JPG aberto. Clique com o botão direito e copie a imagem.'}catch(e){pop?.close();throw e}});
 act('Copiar imagem',async()=>{try{if(!window.navigator.clipboard?.write||!window.ClipboardItem)throw Error('Cópia indisponível');await window.navigator.clipboard.write([new window.ClipboardItem({'image/png':png(a)})]);status.textContent='Imagem copiada. Cole na conversa com Ctrl + V.'}catch(e){status.textContent='Não foi possível copiar diretamente. Use Abrir JPG ou Baixar JPG.'}});
 act('Baixar JPG',async()=>{await download(await jpeg(a),a.key+'.jpg');status.textContent='JPG baixado. Anexe na conversa do paciente.'});
 parent.append(row);
}
function choiceButtons(parent,initial,onChange,uro=false){const group=document.createElement('div');group.style.cssText='display:flex;gap:8px;flex-wrap:wrap;margin:8px 0';group.setAttribute('role','group');group.setAttribute('aria-label',uro?'Internação antecipada da Urologia':'Anestesia local');let v=initial;const pairs=uro?[['sim','SIM'],['nao','NÃO']]:[['local','SIM — Local'],['nao-local','NÃO — Não local']];const buttons=pairs.map(([key,label])=>{const b=document.createElement('button');b.type='button';b.textContent=label;b.onclick=()=>{v=key;paint();onChange(v)};group.append(b);return [key,b]});function paint(){for(const [key,b] of buttons){b.className='btn '+(key===v?'primary':'');b.setAttribute('aria-pressed',String(key===v))}}paint();parent.append(group)}
function renderGuide(id){const p=S.rows.find(r=>String(r.id)===String(id)),mb=document.querySelector('#modal .modal .mb'),time=document.getElementById('ac_time'),ins=document.getElementById('ac_instructions');if(!p||!mb||!time||!ins)return;document.getElementById('hsj-orientacoes-anexos')?.remove();const area=document.createElement('section');area.id='hsj-orientacoes-anexos';area.style.cssText='margin-top:16px;padding:15px;border:1px solid #cbd5e1;border-radius:10px;background:#f8fafc';area.dataset.choice=recorded(p,ins.value);ins.value=strip(ins.value);const title=document.createElement('h3');title.textContent='Orientações pré-operatórias — modelo institucional';area.append(title);const selector=document.createElement('div'),box=document.createElement('div'),status=document.createElement('p');status.setAttribute('role','status');area.append(selector,box,status);
 const raw=normal(String(p.map_reservations||'').replace(/\[\[HSJ_EXTRA_V2:[A-Za-z0-9+/=]+\]\]/g,''));const yesno=v=>normal(v)==='SIM'?'sim':normal(v)==='NAO'?'nao':'';
 const mapFlag=k=>{const m=raw.match(new RegExp('RESERVA\\s+(?:DE\\s+)?'+k+'\\s*:\\s*(SIM|NAO)\\b'));return yesno(m?.[1])};
 area.dataset.uti=mapFlag('UTI');area.dataset.blood=mapFlag('SANGUE');area.dataset.early=mapEarly(p)||(isUro(p)?area.dataset.choice:'');
 if(isUro(p))area.dataset.choice=area.dataset.early;
 const reserveTitle=document.createElement('h3');reserveTitle.textContent='Reservas e internação — preenchimento obrigatório';selector.append(reserveTitle);
 const reserveGrid=document.createElement('div');reserveGrid.style.cssText='display:grid;grid-template-columns:repeat(auto-fit,minmax(190px,1fr));gap:12px';selector.append(reserveGrid);
 for(const [key,name] of [['blood','Reserva de sangue'],['uti','Reserva de UTI'],['early','Internação antecipada']]){
  const field=document.createElement('div'),label=document.createElement('strong');label.textContent=name+' *';field.append(label);field.dataset.hsjReservation=key;reserveGrid.append(field);
  choiceButtons(field,area.dataset[key],v=>{area.dataset[key]=v;if(key==='early'&&isUro(p))area.dataset.choice=v;update()},true);
 }
 if(isGeneral(p)){const label=document.createElement('strong');label.textContent='A anestesia é local? *';selector.append(label);choiceButtons(selector,area.dataset.choice,v=>{area.dataset.choice=v;update()},false);const hint=document.createElement('p');hint.textContent='Selecione local apenas quando a técnica exclusivamente local estiver definida pela equipe.';selector.append(hint)}

 function update(){box.replaceChildren();const sel=selection(p,time.value,area.dataset.choice);if(sel.warning){const w=document.createElement('p');w.style.color='#b42318';w.textContent=sel.warning;box.append(w)}for(const a of sel.files)assetActions(box,a,status);status.textContent='Uma única imagem: procedimento + acompanhante + apresentação presencial dos exames.';document.dispatchEvent(new CustomEvent('hsj:orientacao-change',{detail:{id,choice:area.dataset.choice,early:area.dataset.early,kind:sel.files[0]?.kind||''}}))}
 const tri=mb.querySelector('[data-hsj-triagem-v2]');if(tri)mb.insertBefore(area,tri);else mb.append(area);time.addEventListener('change',update);update();
}
const oldOpen=window.hsjAgendaSurgery;if(typeof oldOpen==='function')window.hsjAgendaSurgery=async function(id){const result=await oldOpen.apply(this,arguments);renderGuide(id);return result};
window.hsjOrientacoes20261211={selection,isGeneral,isUro,savedChoice,savedEarly,recorded,validChoice,strip,prep,items,assetActions,choiceButtons,esc,turn,mapEarly};
})();