-- =====================================================================
--  AstralFury — base de données en ligne (Supabase)
--  Classement, parrainage et statistiques anonymes.
--
--  Mode d'emploi : Supabase > SQL Editor > New query > coller TOUT ce fichier > Run.
--  On peut le relancer sans risque (il ne supprime aucune donnée).
--
--  Sécurité : la clé « anon public » mise dans le jeu ne peut RIEN lire ni écrire
--  directement dans les tables (sécurité RLS activée, aucune règle d'accès).
--  Le jeu passe uniquement par les fonctions ci-dessous, qui vérifient tout.
--  Les statistiques détaillées ne sont lisibles qu'avec la clé secrète « service_role »
--  (à ne JAMAIS mettre dans le jeu) ou depuis le tableau de bord Supabase.
-- =====================================================================

-- ---------- Tables ----------
create table if not exists public.joueurs (
  id uuid primary key,                         -- numéro au hasard tiré par le jeu (aucune donnée personnelle)
  pseudo text not null default 'Pilote',
  code text unique not null,                   -- code de parrainage (6 caractères)
  parrain uuid references public.joueurs(id) on delete set null,
  plateforme text,
  version text,
  cree_le timestamptz not null default now(),
  vu_le timestamptz not null default now()
);

-- Joueur écarté du classement (triche) : cocher « banni » dans Table Editor > joueurs. Ses données restent pour les statistiques.
alter table public.joueurs add column if not exists banni boolean not null default false;

create table if not exists public.scores (
  joueur uuid not null references public.joueurs(id) on delete cascade,
  tableau text not null,                       -- 'progression', 'survie', 'defi-20429', 'noel2026'…
  score bigint not null,
  maj_le timestamptz not null default now(),
  primary key (joueur, tableau)
);
create index if not exists scores_tableau_score on public.scores (tableau, score desc);

create table if not exists public.evenements (
  id bigint generated always as identity primary key,
  joueur uuid,
  nom text not null,                           -- 'niveau_debut', 'niveau_fin', 'session'…
  donnees jsonb,
  plateforme text,
  version text,
  le timestamptz not null default now()
);
create index if not exists evenements_nom_le on public.evenements (nom, le);
create index if not exists evenements_joueur on public.evenements (joueur, le);

alter table public.joueurs enable row level security;
alter table public.scores enable row level security;
alter table public.evenements enable row level security;
-- (volontairement aucune « policy » : accès direct fermé pour la clé publique)

-- ---------- Fonctions appelées par le jeu ----------

-- Le joueur se présente (à chaque lancement) : crée sa fiche si besoin, renvoie son code de parrainage.
create or replace function public.bonjour(p_id uuid, p_pseudo text, p_plateforme text default null, p_version text default null)
returns text language plpgsql security definer set search_path = public as $$
declare v_code text; v_pseudo text; i int;
begin
  if p_id is null then raise exception 'id manquant'; end if;
  v_pseudo := left(coalesce(nullif(trim(regexp_replace(coalesce(p_pseudo, ''), '[^[:alnum:] _.\-]', '', 'g')), ''), 'Pilote'), 16);
  select code into v_code from joueurs where id = p_id;
  if v_code is not null then
    update joueurs set pseudo = v_pseudo, vu_le = now(), plateforme = left(p_plateforme, 20), version = left(p_version, 20) where id = p_id;
    return v_code;
  end if;
  loop  -- code de 6 caractères sans lettres ambiguës (pas de 0/O, 1/I/L)
    v_code := '';
    for i in 1..6 loop v_code := v_code || substr('ABCDEFGHJKMNPQRSTUVWXYZ23456789', 1 + floor(random() * 31)::int, 1); end loop;
    exit when not exists (select 1 from joueurs where code = v_code);
  end loop;
  insert into joueurs (id, pseudo, code, plateforme, version) values (p_id, v_pseudo, v_code, left(p_plateforme, 20), left(p_version, 20))
  on conflict (id) do nothing;
  return (select code from joueurs where id = p_id);
end $$;

-- Envoie un score (on garde le meilleur de chaque joueur pour chaque tableau)
-- Anti-triche : le jeu compte 320 niveaux. Un niveau plus haut ne peut venir que d'un envoi trafiqué
-- (hors du jeu) : le joueur est alors écarté du classement. Les scores démesurés sont refusés.
-- Progression vérifiée : elle ne dépasse pas les niveaux réellement gagnés (journal « niveau_fin » de la campagne) ;
-- sans journal (statistiques coupées), elle peut monter d'un niveau par tranche de 40 s depuis la dernière hausse (10 au plus d'un coup).
create or replace function public.envoyer_score(p_id uuid, p_tableau text, p_score bigint)
returns void language plpgsql security definer set search_path = public as $$
declare v_cur bigint; v_maj timestamptz; v_gagnes int; v_ok bigint;
begin
  if p_tableau !~ '^[a-z0-9-]{1,32}$' or p_score is null or p_score < 0 then return; end if;
  if not exists (select 1 from joueurs where id = p_id and not banni) then return; end if;
  if p_tableau = 'progression' and p_score > 320 then
    update joueurs set banni = true where id = p_id;
    return;
  end if;
  if p_score > 500000000 then return; end if;
  if p_tableau = 'progression' then
    select score, maj_le into v_cur, v_maj from scores where joueur = p_id and tableau = 'progression';
    select count(distinct (e.donnees->>'niveau')::int) into v_gagnes from evenements e
    where e.joueur = p_id and e.nom = 'niveau_fin' and not (e.donnees ? 'mode')
      and e.donnees->>'niveau' ~ '^[0-9]{1,3}$' and (e.donnees->>'niveau')::int between 1 and 320;
    v_ok := greatest(coalesce(v_gagnes, 0) + 1,
                     coalesce(v_cur, 1) + least(10, floor(extract(epoch from (now() - coalesce(v_maj, now() - interval '40 seconds'))) / 40)::int));
    p_score := least(p_score, v_ok, 320);
  end if;
  insert into scores (joueur, tableau, score) values (p_id, p_tableau, p_score)
  on conflict (joueur, tableau) do update set score = greatest(scores.score, excluded.score), maj_le = now()
  where excluded.score > scores.score;
end $$;

-- Les meilleurs d'un tableau (+ « moi » mis en avant)
create or replace function public.meilleurs_scores(p_tableau text, p_nombre int default 50, p_id uuid default null)
returns table (rang bigint, pseudo text, score bigint, moi boolean)
language sql security definer set search_path = public stable as $$
  select rank() over (order by s.score desc) as rang, j.pseudo, s.score, (s.joueur = p_id) as moi
  from scores s join joueurs j on j.id = s.joueur
  where s.tableau = p_tableau and not j.banni
  order by s.score desc, s.maj_le asc
  limit least(greatest(coalesce(p_nombre, 50), 1), 100);
$$;

-- Mon rang dans un tableau
create or replace function public.mon_rang(p_tableau text, p_id uuid)
returns table (rang bigint, score bigint, total bigint)
language sql security definer set search_path = public stable as $$
  select (select count(*) + 1 from scores x join joueurs jx on jx.id = x.joueur where x.tableau = p_tableau and not jx.banni and x.score > s.score) as rang,
         s.score,
         (select count(*) from scores y join joueurs jy on jy.id = y.joueur where y.tableau = p_tableau and not jy.banni) as total
  from scores s join joueurs j on j.id = s.joueur where s.tableau = p_tableau and s.joueur = p_id and not j.banni;
$$;

-- Parrainage : le filleul donne le code de son parrain (une seule fois)
-- Réponses : 'ok', 'inconnu' (code introuvable), 'deja' (déjà parrainé), 'soi-meme'
create or replace function public.parrainer(p_id uuid, p_code text)
returns text language plpgsql security definer set search_path = public as $$
declare v_parrain uuid;
begin
  select id into v_parrain from joueurs where code = upper(trim(p_code));
  if v_parrain is null then return 'inconnu'; end if;
  if v_parrain = p_id then return 'soi-meme'; end if;
  if not exists (select 1 from joueurs where id = p_id) then return 'inconnu'; end if;
  update joueurs set parrain = v_parrain where id = p_id and parrain is null;
  if not found then return 'deja'; end if;
  return 'ok';
end $$;

-- Nombre d'amis parrainés (pour donner les récompenses au parrain)
create or replace function public.nb_filleuls(p_id uuid)
returns int language sql security definer set search_path = public stable as $$
  select count(*)::int from joueurs where parrain = p_id;
$$;

-- Statistiques anonymes : le jeu envoie ses événements par paquets (50 au plus par appel)
create or replace function public.journal(p_id uuid, p_evenements jsonb)
returns void language plpgsql security definer set search_path = public as $$
begin
  if jsonb_typeof(p_evenements) <> 'array' or length(p_evenements::text) > 40000 then return; end if;
  insert into evenements (joueur, nom, donnees, plateforme, version, le)
  select p_id,
         left(e->>'nom', 40),
         case when length((e->'donnees')::text) <= 2000 then e->'donnees' else null end,
         left(e->>'plateforme', 20),
         left(e->>'version', 20),
         case when e->>'t' ~ '^[0-9]{10,14}$' then least(to_timestamp((e->>'t')::double precision / 1000), now()) else now() end
  from jsonb_array_elements(p_evenements) with ordinality as a(e, n)
  where n <= 50 and e->>'nom' is not null;
end $$;

-- Nettoyage : scores impossibles déjà enregistrés → joueur écarté du classement (réversible : décocher « banni »)
update public.joueurs set banni = true
where not banni and id in (select joueur from public.scores where (tableau = 'progression' and score > 320) or score > 500000000);

-- Le jeu (clé publique) peut appeler ces fonctions, et seulement elles
revoke all on function public.bonjour(uuid, text, text, text) from public;
revoke all on function public.envoyer_score(uuid, text, bigint) from public;
revoke all on function public.meilleurs_scores(text, int, uuid) from public;
revoke all on function public.mon_rang(text, uuid) from public;
revoke all on function public.parrainer(uuid, text) from public;
revoke all on function public.nb_filleuls(uuid) from public;
revoke all on function public.journal(uuid, jsonb) from public;
grant execute on function public.bonjour(uuid, text, text, text) to anon, authenticated, service_role;
grant execute on function public.envoyer_score(uuid, text, bigint) to anon, authenticated, service_role;
grant execute on function public.meilleurs_scores(text, int, uuid) to anon, authenticated, service_role;
grant execute on function public.mon_rang(text, uuid) to anon, authenticated, service_role;
grant execute on function public.parrainer(uuid, text) to anon, authenticated, service_role;
grant execute on function public.nb_filleuls(uuid) to anon, authenticated, service_role;
grant execute on function public.journal(uuid, jsonb) to anon, authenticated, service_role;

-- Clé secrète (analyse des statistiques, administration) : lecture des tables, et case « banni » modifiable.
-- Les projets Supabase récents ne donnent plus ces droits automatiquement.
grant select on public.joueurs, public.scores, public.evenements to service_role;
grant update (banni) on public.joueurs to service_role;

-- ---------- Vues d'analyse (lisibles seulement depuis le tableau de bord / la clé secrète) ----------
create schema if not exists statistiques;
revoke all on schema statistiques from anon, authenticated;

-- Joueurs : nouveaux et actifs par jour
create or replace view statistiques.joueurs_par_jour as
  select d::date as jour,
         (select count(*) from public.joueurs j where j.cree_le::date = d::date) as nouveaux,
         (select count(distinct e.joueur) from public.evenements e where e.le::date = d::date) as actifs
  from generate_series((select coalesce(min(cree_le), now()) from public.joueurs)::date, now()::date, '1 day') d
  order by 1 desc;

-- Niveaux : combien de départs, de victoires, d'échecs (pour repérer les niveaux trop durs)
create or replace view statistiques.niveaux as
  select (donnees->>'niveau')::int as niveau,
         count(*) filter (where nom = 'niveau_debut') as departs,
         count(*) filter (where nom = 'niveau_fin') as victoires,
         count(*) filter (where nom = 'niveau_echec') as echecs,
         round(100.0 * count(*) filter (where nom = 'niveau_echec') / nullif(count(*) filter (where nom in ('niveau_fin', 'niveau_echec')), 0)) as pct_echec,
         round(avg((donnees->>'duree')::numeric) filter (where nom = 'niveau_fin')) as duree_moy_s
  from public.evenements
  where nom in ('niveau_debut', 'niveau_fin', 'niveau_echec') and donnees ? 'niveau' and not donnees ? 'mode'
  group by 1 order by 1;

-- Où les joueurs s'arrêtent : niveau maximum atteint par chaque joueur
create or replace view statistiques.progression as
  select niveau_max, count(*) as joueurs from (
    select joueur, max((donnees->>'niveau_max')::int) as niveau_max
    from public.evenements where nom = 'session' and donnees ? 'niveau_max' group by joueur
  ) x group by 1 order by 1;

-- Retour des joueurs : jours différents où chacun a joué
create or replace view statistiques.fidelite as
  select jours_joues, count(*) as joueurs from (
    select joueur, count(distinct le::date) as jours_joues from public.evenements where joueur is not null group by joueur
  ) x group by 1 order by 1;

-- Événement de Noël : paliers atteints
create or replace view statistiques.noel as
  select (donnees->>'palier')::int as palier, count(distinct joueur) as joueurs
  from public.evenements where nom = 'evenement_palier' group by 1 order by 1;

revoke all on all tables in schema statistiques from anon, authenticated;
grant usage on schema statistiques to service_role;
grant select on all tables in schema statistiques to service_role;
