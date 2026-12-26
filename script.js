// Preencha com os dados do seu projeto Supabase (a chave "anon" é pública por projeto)
const URL_SB='https://SEU-PROJETO.supabase.co', KEY='SUA_CHAVE_ANON';
const $=s=>document.querySelector(s), money=n=>Number(n).toLocaleString('pt-BR',{style:'currency',currency:'BRL'});
const say=t=>$('#msg').textContent=t;
const LOCAL=KEY=='SUA_CHAVE_ANON';
const fresh=()=>({P:{username:'Teste',money:100000,xp:0,rep:0,lots:1,decor:0,sales:0,profit:0},cars:[],log:[],n:1});
let S=fresh();
try{S=JSON.parse(localStorage.getItem('cds'))||S}catch(e){}
const MODELS=[[1,'Popular','Aurora','Pino 1.0',52000],[1,'Popular','Vento','Brisa',64000],[2,'Sedã','Aurora','Solene',98000],[2,'Sedã','Kaido','Senda',125000],[3,'SUV','Vento','Serra 4x4',155000],[3,'SUV','Kaido','Trilha',190000],[5,'Esportivo','Falke','RS2',290000],[5,'Esportivo','Corsaro','GT',360000],[7,'Luxo','Regent','Imperial',620000],[7,'Luxo','Falke','Sovereign',780000],[9,'Superesportivo','Corsaro','Fulmine V12',1900000],[9,'Superesportivo','Volta','Zero',2600000]];
const worth=c=>Math.round(c.base*(.45+c.cond*.0055)*(1-Math.min(c.km,2e5)/6e5)*(c.upgraded?1.08:1));
function local(a,id,val){
 const T=JSON.parse(JSON.stringify(S)),u=T.P,lv=1+Math.floor(u.xp/600),c=T.cars.find(x=>x.id==id);
 const fail=t=>{throw Error(t)},note=(label,amount)=>T.log.unshift({label,amount,at:Date.now()});
 const pay=(n,label)=>{u.money-=n;note(label,-n)};
 const drop=()=>{c.offer=c.client=null};
 let msg='Feito.';
 if(a=='market'||a=='refresh'){
  if(a=='market'&&T.cars.some(x=>!x.owned))return '';
  if(a=='refresh')pay(500,'Busca de novas ofertas');
  T.cars=T.cars.filter(x=>x.owned);
  const pool=MODELS.filter(m=>m[0]<=lv).flatMap(m=>[m,m,m,m]).sort(()=>Math.random()-.5).slice(0,8);
  for(const [,category,maker,model,base] of pool){
   const nv=Math.random()<.2;
   const n={id:T.n++,category,maker,model,base,year:nv?2026:2012+Math.floor(Math.random()*13),km:nv?0:8000+Math.floor(Math.random()*14e4),cond:nv?100:35+Math.floor(Math.random()*55),owned:false,paid:0};
   n.value=worth(n);n.ask=Math.round(n.value*(.9+Math.random()*.16));T.cars.push(n);
  }
  msg='Ofertas atualizadas.';
 }else if(a=='buy'){
  if(T.cars.filter(x=>x.owned).length>=u.lots*4)fail('Garagem cheia. Compre um terreno.');
  pay(c.ask,'Compra: '+c.model);c.owned=true;c.paid=c.ask;
 }else if(a=='restore'||a=='upgrade'){
  const cost=Math.round(a=='restore'?(100-c.cond)*c.base*.003:c.base*.05);
  if(a=='restore')c.cond=100;else c.upgraded=true;
  pay(cost,(a=='restore'?'Reforma: ':'Melhoria: ')+c.model);c.paid+=cost;c.value=worth(c);drop();
 }else if(a=='list'){c.price=Math.round(val);drop();msg='Carro anunciado.';
 }else if(a=='client'){
  pay(300,'Publicidade: '+c.model);
  let v=c.value*(.9+Math.random()*.2)*(1+u.rep/1000+u.decor*.02);
  msg=['Marina','Rafael','Dona Célia','Bruno','Aiko','Otávio'][Math.floor(Math.random()*6)];
  if(lv>=4&&Math.random()<.15+u.rep/1000){v*=1.15;msg+=' (cliente VIP)'}
  if(c.price>v*1.35){drop();msg+=' achou caro e foi embora.'}
  else{c.offer=Math.round(Math.min(c.price,v));c.client=msg;msg+=' fez uma proposta.'}
 }else if(a=='accept'||a=='counter'){
  if(!c.offer)fail('Não há proposta.');
  let v=c.offer;
  if(a=='counter'){
   if(!(val>v))fail('A contraproposta deve ser maior.');
   if(Math.random()>1-(val/v-1)*8){msg=c.client+' desistiu.';drop();v=0}else v=Math.round(val);
  }
  if(v){
   const gain=v-c.paid;u.money+=v;u.sales++;u.profit+=gain;u.xp+=100+Math.floor(Math.max(gain,0)/50);
   u.rep=Math.min(100,Math.max(0,u.rep+(gain>=0?3:-2)));note('Venda: '+c.model+' (resultado '+gain+')',v);
   T.cars=T.cars.filter(x=>x!=c);msg='Vendido!';
   if(u.sales%3==0){pay(Math.min(u.money,1500*u.lots+500*u.decor),'Despesas da concessionária');msg+=' Despesas da loja pagas.'}
  }
 }else if(a=='land'){
  if(lv<u.lots+1)fail('Requer nível '+(u.lots+1)+'.');
  pay(60000*u.lots,'Novo terreno');u.lots++;
 }else if(a=='decor'){
  if(u.decor>=5)fail('Loja no nível máximo.');
  pay(40000*(u.decor+1),'Reforma da loja');u.decor++;u.rep=Math.min(100,u.rep+10);
 }
 if(u.money<0)fail('Saldo insuficiente.');
 T.log=T.log.slice(0,100);S=T;
 try{localStorage.setItem('cds',JSON.stringify(S))}catch(e){}
 return msg;
}
let db,view='home',P,cars=[],log=[];
const tabs={home:'Início',shop:'Comprar carros',garage:'Garagem',admin:'Administrar',report:'Finanças'};
const colors={Popular:'#aaa','Sedã':'#eee',SUV:'#68727d',Esportivo:'#a32626',Luxo:'#c9a45c',Superesportivo:'#e0a800'};
const art=c=>{const h={SUV:22,'Sedã':34,Popular:30,Luxo:32}[c.category]||44;
 return `<svg viewBox="0 0 200 90" role="img" aria-label="${c.model}"><path fill="${colors[c.category]}" d="M10 68V52L45 46 75 ${h}H128L158 46 190 54V68Z"/><g fill="#000" stroke="#ddd" stroke-width="4"><circle cx="52" cy="68" r="14"/><circle cx="150" cy="68" r="14"/></g></svg>`};
const btn=(act,text,id='',off=false)=>`<button data-a="${act}" data-id="${id}" ${off?'disabled':''}>${text}</button>`;
const box=(html,cls='')=>`<article class="${cls}">${html}</article>`;
const card=c=>{let h=`${art(c)}<h3>${c.maker} ${c.model}</h3><p>${c.category}, ${c.year}<br>${c.km.toLocaleString('pt-BR')} km, conservação ${c.cond}%<br>Mercado: ${money(c.value)}</p>`;
 if(!c.owned)return box(h+`<b>${money(c.ask)}</b><br>`+btn('buy','Comprar',c.id));
 h+=`<p>Investido: ${money(c.paid)}${c.price?'<br>Anunciado: '+money(c.price):''}</p>`+
  btn('restore','Reformar '+money(Math.round((100-c.cond)*c.base*.003)),c.id,c.cond==100)+
  btn('upgrade','Melhorar '+money(Math.round(c.base*.05)),c.id,c.upgraded)+`<input id="v${c.id}" inputmode="numeric" placeholder="Valor em R$ (só números)" aria-label="Valor">`+btn('list','Anunciar por este valor',c.id);
 if(c.price)h+=btn('client','Atrair cliente (R$ 300)',c.id);
 if(c.offer)h+=`<p>${c.client} oferece <b>${money(c.offer)}</b></p>`+btn('accept','Aceitar',c.id)+btn('counter','Contrapropor',c.id);
 return box(h)};
function render(){
 const level=1+Math.floor(P.xp/600), own=cars.filter(c=>c.owned);
 $('nav').innerHTML=Object.entries(tabs).map(([k,v])=>`<button data-v="${k}" class="${k==view?'on':''}">${v}</button>`).join('')+(LOCAL?'':'<button data-v="out">Sair</button>');
 let h='';
 if(view=='home'){
  const ach=[['Primeira venda',P.sales>=1],['10 vendas',P.sales>=10],['Lucro de R$ 100 mil',P.profit>=1e5],['Primeiro milhão',P.money>=1e6],['Três terrenos',P.lots>=3],['Loja premium',P.decor>=5]];
  h=box(`<h2>Concessionária de ${P.username}</h2><h2>${money(P.money)}</h2><p>Nível ${level} (${P.xp%600}/600 XP)<br>Reputação ${P.rep}/100<br>Veículos ${own.length}/${P.lots*4}<br>Fachada ${'★'.repeat(P.decor)||'simples'}</p>`,'wide')+
   box('<h3>Conquistas</h3>'+ach.map(([n,ok])=>`<p>${ok?'🏆':'🔒'} ${n}</p>`).join(''),'wide');
 }
 if(view=='shop')h=box('Níveis liberam: sedãs 2, SUVs 3, esportivos 5, luxo 7, superesportivos 9.<br>'+btn('refresh','Novas ofertas (R$ 500)'),'wide')+cars.filter(c=>!c.owned).map(card).join('');
 if(view=='garage')h=own.map(card).join('')||box('Sua garagem está vazia. Toque em “Comprar carros”.','wide');
 if(view=='admin')h=box(`<h3>Novo terreno (+4 vagas)</h3>`+btn('land',money(60000*P.lots)+`, nível ${P.lots+1}`))+
   box(`<h3>Melhorar fachada</h3><p>Atrai propostas melhores.</p>`+btn('decor',P.decor<5?money(40000*(P.decor+1)):'Máximo','',P.decor>=5))+
   box(`A cada 3 vendas: despesas de ${money(1500*P.lots+500*P.decor)}.`);
 if(view=='report'){
  h=box(`<h3>Desempenho</h3><p>Vendas: ${P.sales}<br>Lucro bruto nas vendas: ${money(P.profit)}<br>Lucro médio: ${money(P.sales?P.profit/P.sales:0)}</p>`,'wide')+
   box('<h3>Últimas 100 movimentações</h3>'+log.map(l=>`<p>${new Date(l.at).toLocaleString('pt-BR')}<br>${l.label}: <b>${money(l.amount)}</b></p>`).join(''),'wide');
 }
 $('main').innerHTML=h;
}
async function load(){
 if(LOCAL){({P,cars,log}=S);return render()}
 const r=await Promise.all([db.from('profiles').select('*').single(),db.from('cars').select('*').order('id'),db.from('ledger').select('*').order('id',{ascending:false}).limit(100)]);
 const bad=r.find(x=>x.error); if(bad)throw bad.error;
 [P,cars,log]=r.map(x=>x.data); render();
}
async function run(a,id,val){
 if(LOCAL){say(local(a,id,val));return load()}
 const {data,error}=await db.rpc('act',{p_do:a,p_car:id||null,p_val:val||null});
 if(error)throw error; say(data); await load();
}
async function enter(session){
 $('#auth').hidden=!!session; $('#game').hidden=!session;
 if(session){await run('market'); }
}
document.addEventListener('click',async e=>{
 const b=e.target.closest('#game button'); if(!b)return;
 const {v,a,id}=b.dataset;
 try{
  if(v=='out'){await db.auth.signOut();location.reload();return}
  if(v){view=v;say('');await load();return}
  let val;
  if(a=='list'||a=='counter'){
   val=Number($('#v'+id).value.replace(/\./g,'').replace(',','.'));
   if(!(val>0))return say('Digite o valor no campo do carro.');
  }
  b.disabled=true; await run(a,Number(id),val);
 }catch(err){say(err.message);b.disabled=false}
});
$('#auth').addEventListener('submit',async e=>{
 e.preventDefault();
 const email=$('#email').value,password=$('#pass').value,username=$('#user').value;
 try{
  const up=e.submitter.value=='up';
  if(up&&!username)return say('Escolha um nome de usuário.');
  const {data,error}=up?await db.auth.signUp({email,password,options:{data:{username}}}):await db.auth.signInWithPassword({email,password});
  if(error)throw error;
  if(!data.session)return say('Confirme seu e-mail e depois entre.');
  await enter(data.session);
 }catch(err){say('Não foi possível: '+err.message)}
});
(async()=>{
 if(LOCAL){$('#game').hidden=false;await run('market');return say('Modo de teste: progresso salvo só neste aparelho.')}
 try{db=supabase.createClient(URL_SB,KEY);await enter((await db.auth.getSession()).data.session)}
 catch(err){say(err.message)}
})();
