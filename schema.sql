create table profiles(id uuid primary key references auth.users on delete cascade,
 username text unique not null check(username ~ '^[A-Za-z0-9_]{3,20}$'),
 money numeric not null default 100000, xp int not null default 0, rep int not null default 0,
 lots int not null default 1, decor int not null default 0, sales int not null default 0, profit numeric not null default 0);
create table cars(id bigint generated always as identity primary key,
 user_id uuid not null references profiles on delete cascade,
 maker text, model text, category text, year int, km int, cond int, base numeric, value numeric,
 ask numeric, paid numeric default 0, upgraded boolean default false, owned boolean default false,
 price numeric, offer numeric, client text);
create table ledger(id bigint generated always as identity primary key,
 user_id uuid not null references profiles on delete cascade,
 label text, amount numeric, at timestamptz default now());

alter table profiles enable row level security;
alter table cars enable row level security;
alter table ledger enable row level security;
create policy p on profiles for select using(id=auth.uid());
create policy c on cars for select using(user_id=auth.uid());
create policy l on ledger for select using(user_id=auth.uid());
revoke insert,update,delete on profiles,cars,ledger from anon,authenticated;

create function new_player() returns trigger language plpgsql security definer set search_path=public as $$
begin insert into profiles(id,username) values(new.id,new.raw_user_meta_data->>'username'); return new; end$$;
create trigger on_signup after insert on auth.users for each row execute function new_player();

create function worth(b numeric,km int,cond int,up boolean) returns numeric language sql immutable as
$$select round(b*(0.45+cond*0.0055)*(1-least(km,200000)/600000.0)*(case when up then 1.08 else 1 end))$$;

create function act(p_do text,p_car bigint default null,p_val numeric default null)
returns text language plpgsql security definer set search_path=public as $$
declare u profiles; c cars; lv int; v numeric; cost numeric; msg text:='Feito.';
begin
 select * into u from profiles where id=auth.uid() for update;
 if u.id is null then raise 'Faça login.'; end if;
 if p_val is not null and (p_val='NaN' or p_val<=0 or p_val>1000000000) then raise 'Valor inválido.'; end if;
 lv:=1+u.xp/600;
 if p_car is not null then
  select * into c from cars where id=p_car and user_id=u.id;
  if c.id is null then raise 'Carro não encontrado.'; end if;
  if c.owned = (p_do='buy') then raise 'Ação indisponível.'; end if;
 elsif p_do in ('buy','restore','upgrade','list','client','accept','counter') then raise 'Escolha um carro.';
 end if;

 if p_do in ('market','refresh') then
  if p_do='market' and exists(select 1 from cars where user_id=u.id and not owned) then return ''; end if;
  if p_do='refresh' then
   u.money:=u.money-500; insert into ledger(user_id,label,amount) values(u.id,'Busca de novas ofertas',-500);
  end if;
  delete from cars where user_id=u.id and not owned;
  insert into cars(user_id,maker,model,category,year,km,cond,base,value,ask)
  select u.id,mk,md,cat,yr,km,cd,b,worth(b,km,cd,false),round(worth(b,km,cd,false)*(0.9+random()*0.16))
  from (select mk,md,cat,b,
    case when nv then 2026 else 2012+floor(random()*13)::int end yr,
    case when nv then 0 else 8000+floor(random()*140000)::int end km,
    case when nv then 100 else 35+floor(random()*55)::int end cd
   from (select *, random()<0.2 nv from (values
    (1,'Popular','Aurora','Pino 1.0',52000),(1,'Popular','Vento','Brisa',64000),
    (2,'Sedã','Aurora','Solene',98000),(2,'Sedã','Kaido','Senda',125000),
    (3,'SUV','Vento','Serra 4x4',155000),(3,'SUV','Kaido','Trilha',190000),
    (5,'Esportivo','Falke','RS2',290000),(5,'Esportivo','Corsaro','GT',360000),
    (7,'Luxo','Regent','Imperial',620000),(7,'Luxo','Falke','Sovereign',780000),
    (9,'Superesportivo','Corsaro','Fulmine V12',1900000),(9,'Superesportivo','Volta','Zero',2600000)
   ) t(l,cat,mk,md,b), generate_series(1,4) where l<=lv order by random() limit 8) s) q;
  msg:='Ofertas atualizadas.';
 elsif p_do='buy' then
  if (select count(*) from cars where user_id=u.id and owned)>=u.lots*4 then raise 'Garagem cheia. Compre um terreno.'; end if;
  u.money:=u.money-c.ask;
  update cars set owned=true,paid=c.ask where id=c.id;
  insert into ledger(user_id,label,amount) values(u.id,'Compra: '||c.maker||' '||c.model,-c.ask);
 elsif p_do in ('restore','upgrade') then
  if p_do='restore' then
   if c.cond=100 then raise 'Já está impecável.'; end if;
   cost:=round((100-c.cond)*c.base*0.003); c.cond:=100;
  else
   if c.upgraded then raise 'Já foi melhorado.'; end if;
   cost:=round(c.base*0.05); c.upgraded:=true;
  end if;
  u.money:=u.money-cost;
  update cars set cond=c.cond,upgraded=c.upgraded,paid=paid+cost,offer=null,
   value=worth(c.base,c.km,c.cond,c.upgraded) where id=c.id;
  insert into ledger(user_id,label,amount) values(u.id,case when p_do='restore' then 'Reforma: ' else 'Melhoria: ' end||c.model,-cost);
 elsif p_do='list' then
  if p_val is null then raise 'Informe o preço.'; end if;
  update cars set price=round(p_val),offer=null where id=c.id; msg:='Carro anunciado.';
 elsif p_do='client' then
  if c.price is null then raise 'Anuncie o carro primeiro.'; end if;
  u.money:=u.money-300; insert into ledger(user_id,label,amount) values(u.id,'Publicidade: '||c.model,-300);
  v:=c.value*(0.9+random()*0.2)*(1+u.rep/1000.0+u.decor*0.02);
  msg:=(array['Marina','Rafael','Dona Célia','Bruno','Aiko','Otávio'])[1+floor(random()*6)::int];
  if lv>=4 and random()<0.15+u.rep/1000.0 then v:=v*1.15; msg:=msg||' (cliente VIP)'; end if;
  if c.price>v*1.35 then update cars set offer=null,client=null where id=c.id; msg:=msg||' achou caro e foi embora.';
  else update cars set offer=round(least(c.price,v)),client=msg where id=c.id; msg:=msg||' fez uma proposta.'; end if;
 elsif p_do in ('accept','counter') then
  if c.offer is null then raise 'Não há proposta.'; end if;
  v:=c.offer;
  if p_do='counter' then
   if p_val is null or p_val<=c.offer then raise 'A contraproposta deve ser maior.'; end if;
   if random() > 1-(p_val/c.offer-1)*8 then
    update cars set offer=null,client=null where id=c.id; return c.client||' desistiu.';
   end if;
   v:=round(p_val);
  end if;
  u.money:=u.money+v; u.sales:=u.sales+1; u.profit:=u.profit+v-c.paid;
  u.xp:=u.xp+100+greatest(v-c.paid,0)::int/50; u.rep:=least(100,greatest(0,u.rep+case when v>=c.paid then 3 else -2 end));
  insert into ledger(user_id,label,amount) values(u.id,'Venda: '||c.model||' (resultado '||(v-c.paid)||')',v);
  delete from cars where id=c.id; msg:='Vendido!';
  if u.sales%3=0 then
   cost:=least(u.money,1500*u.lots+500*u.decor); u.money:=u.money-cost;
   insert into ledger(user_id,label,amount) values(u.id,'Despesas da concessionária',-cost);
   msg:=msg||' Despesas da loja pagas.';
  end if;
 elsif p_do in ('land','decor') then
  if p_do='land' then
   if lv<u.lots+1 then raise 'Requer nível %.',u.lots+1; end if;
   cost:=60000*u.lots; u.lots:=u.lots+1;
  else
   if u.decor>=5 then raise 'Loja no nível máximo.'; end if;
   cost:=40000*(u.decor+1); u.decor:=u.decor+1; u.rep:=least(100,u.rep+10);
  end if;
  u.money:=u.money-cost;
  insert into ledger(user_id,label,amount) values(u.id,case when p_do='land' then 'Novo terreno' else 'Reforma da loja' end,-cost);
 else raise 'Ação desconhecida.';
 end if;
 if u.money<0 then raise 'Saldo insuficiente.'; end if;
 update profiles set money=u.money,xp=u.xp,rep=u.rep,lots=u.lots,decor=u.decor,sales=u.sales,profit=u.profit where id=u.id;
 return msg;
end$$;
revoke execute on function act from public,anon;
grant execute on function act to authenticated;
