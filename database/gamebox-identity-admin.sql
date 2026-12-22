-- GameBox identity, username policy, nickname cooldown and admin RPCs.
-- Applied to Neon branch br-aged-firefly-bhuvecs2 / database gamebox.

CREATE SEQUENCE IF NOT EXISTS public.gamebox_user_id_seq START WITH 100000001 INCREMENT BY 1;
ALTER TABLE public.gamebox_profiles ADD COLUMN IF NOT EXISTS gamebox_id bigint;
ALTER TABLE public.gamebox_profiles ADD COLUMN IF NOT EXISTS username varchar(24);
ALTER TABLE public.gamebox_profiles ADD COLUMN IF NOT EXISTS nickname_changed_at timestamptz;
UPDATE public.gamebox_profiles SET gamebox_id=nextval('public.gamebox_user_id_seq') WHERE gamebox_id IS NULL;
UPDATE public.gamebox_profiles SET username='GameBox_user_'||gamebox_id::text WHERE username IS NULL;
UPDATE public.gamebox_profiles SET nickname_changed_at=updated_at WHERE nickname_changed_at IS NULL;
ALTER TABLE public.gamebox_profiles ALTER COLUMN gamebox_id SET NOT NULL;
ALTER TABLE public.gamebox_profiles ALTER COLUMN username SET NOT NULL;
ALTER TABLE public.gamebox_profiles ALTER COLUMN nickname_changed_at SET DEFAULT now();
CREATE UNIQUE INDEX IF NOT EXISTS gamebox_profiles_gamebox_id_key ON public.gamebox_profiles(gamebox_id);
CREATE UNIQUE INDEX IF NOT EXISTS gamebox_profiles_username_lower_key ON public.gamebox_profiles(lower(username));

-- Only active administrators may access these privileged routines.
CREATE OR REPLACE FUNCTION public.gamebox_is_active_user() RETURNS boolean
LANGUAGE sql STABLE SECURITY DEFINER SET search_path=pg_catalog,public,neon_auth
AS $$ SELECT EXISTS(SELECT 1 FROM neon_auth."user" u WHERE u.id::text=auth.user_id() AND COALESCE(u.banned,false)=false AND (u."banExpires" IS NULL OR u."banExpires"<=now())) $$;
CREATE OR REPLACE FUNCTION public.gamebox_is_admin() RETURNS boolean
LANGUAGE sql STABLE SECURITY DEFINER SET search_path=pg_catalog,public,neon_auth
AS $$ SELECT EXISTS(SELECT 1 FROM neon_auth."user" u WHERE u.id::text=auth.user_id() AND u.role='admin' AND COALESCE(u.banned,false)=false AND (u."banExpires" IS NULL OR u."banExpires"<=now())) $$;

CREATE OR REPLACE FUNCTION public.gamebox_profiles_guard() RETURNS trigger
LANGUAGE plpgsql SECURITY DEFINER SET search_path=pg_catalog,public,neon_auth AS $
BEGIN
 IF TG_OP='INSERT' THEN
  IF NEW.gamebox_id IS NULL THEN NEW.gamebox_id:=nextval('public.gamebox_user_id_seq'); END IF;
  IF NEW.username IS NULL OR btrim(NEW.username)='' THEN NEW.username:='GameBox_user_'||NEW.gamebox_id::text; ELSE NEW.username:=lower(NEW.username); END IF;
  IF NEW.username !~ '^[a-z0-9_]{3,24}$' THEN RAISE EXCEPTION 'Username: используйте 3–24 символа a-z, 0-9 или _.'; END IF;
  NEW.nickname_changed_at:=COALESCE(NEW.nickname_changed_at,now()); RETURN NEW;
 END IF;
 IF NEW.gamebox_id IS DISTINCT FROM OLD.gamebox_id THEN RAISE EXCEPTION 'GameBox ID нельзя изменить.'; END IF;
 IF NEW.username IS DISTINCT FROM OLD.username AND NOT public.gamebox_is_admin() THEN RAISE EXCEPTION 'Username можно выбрать только один раз при регистрации.'; END IF;
 IF NEW.username IS DISTINCT FROM OLD.username THEN
  IF NEW.username IS DISTINCT FROM ('GameBox_user_'||NEW.gamebox_id::text) THEN NEW.username:=lower(NEW.username); END IF;
  IF NEW.username !~ '^[a-z0-9_]{3,24}$' THEN RAISE EXCEPTION 'Username: используйте 3–24 символа a-z, 0-9 или _.'; END IF;
 END IF;
 IF NEW.nickname IS DISTINCT FROM OLD.nickname THEN
  IF NOT public.gamebox_is_admin() AND OLD.nickname_changed_at>now()-interval '48 hours' THEN
   RAISE EXCEPTION 'Никнейм можно менять раз в 48 часов. Следующая смена доступна после %.',to_char(OLD.nickname_changed_at+interval '48 hours','DD.MM.YYYY HH24:MI');
  END IF;
  NEW.nickname_changed_at:=now();
 END IF;
 NEW.updated_at:=now(); RETURN NEW;
END $$;
DROP TRIGGER IF EXISTS gamebox_profiles_guard_trigger ON public.gamebox_profiles;
CREATE TRIGGER gamebox_profiles_guard_trigger BEFORE INSERT OR UPDATE ON public.gamebox_profiles FOR EACH ROW EXECUTE FUNCTION public.gamebox_profiles_guard();

INSERT INTO public.gamebox_profiles(user_id,nickname)
SELECT u.id::text,COALESCE(NULLIF(u.name,''),'Игрок') FROM neon_auth."user" u
ON CONFLICT(user_id) DO NOTHING;

CREATE OR REPLACE FUNCTION public.gamebox_username_available(candidate_username text) RETURNS boolean
LANGUAGE sql STABLE SECURITY DEFINER SET search_path=pg_catalog,public
AS $ SELECT candidate_username ~ '^[a-z0-9_]{3,24}
RETURNS TABLE(gamebox_id bigint,user_id text,username varchar,nickname varchar,email text,account_role text,is_banned boolean,created_at timestamptz,updated_at timestamptz,nickname_changed_at timestamptz,ban_reason text)
LANGUAGE plpgsql SECURITY DEFINER SET search_path=pg_catalog,public,neon_auth AS $$
BEGIN
 IF NOT public.gamebox_is_admin() THEN RAISE EXCEPTION 'Недостаточно прав.'; END IF;
 RETURN QUERY SELECT p.gamebox_id,u.id::text,p.username,p.nickname,u.email,u.role,COALESCE(u.banned,false),u."createdAt",p.updated_at,p.nickname_changed_at,u."banReason"
 FROM neon_auth."user" u LEFT JOIN public.gamebox_profiles p ON p.user_id=u.id::text
 WHERE search_query IS NULL OR search_query='' OR u.email ILIKE '%'||search_query||'%' OR p.username ILIKE '%'||search_query||'%' OR p.nickname ILIKE '%'||search_query||'%' OR p.gamebox_id::text ILIKE '%'||search_query||'%'
 ORDER BY u."createdAt" DESC LIMIT 200;
END $$;
CREATE OR REPLACE FUNCTION public.gamebox_admin_update_username(target_user_id text,new_username text) RETURNS void
LANGUAGE plpgsql SECURITY DEFINER SET search_path=pg_catalog,public,neon_auth AS $$
BEGIN
 IF NOT public.gamebox_is_admin() THEN RAISE EXCEPTION 'Недостаточно прав.'; END IF;
 IF new_username !~ '^[A-Za-z0-9_]{3,24}$' THEN RAISE EXCEPTION 'Username должен содержать 3–24 символа: латинские буквы, цифры или _.'; END IF;
 UPDATE public.gamebox_profiles SET username=lower(new_username) WHERE user_id=target_user_id;
 IF NOT FOUND THEN RAISE EXCEPTION 'Профиль не найден.'; END IF;
END $$;
CREATE OR REPLACE FUNCTION public.gamebox_admin_reset_username(target_user_id text) RETURNS void
LANGUAGE plpgsql SECURITY DEFINER SET search_path=pg_catalog,public,neon_auth AS $$
BEGIN
 IF NOT public.gamebox_is_admin() THEN RAISE EXCEPTION 'Недостаточно прав.'; END IF;
 UPDATE public.gamebox_profiles SET username='GameBox_user_'||gamebox_id::text WHERE user_id=target_user_id;
 IF NOT FOUND THEN RAISE EXCEPTION 'Профиль не найден.'; END IF;
END $$;
CREATE OR REPLACE FUNCTION public.gamebox_admin_update_nickname(target_user_id text,new_nickname text) RETURNS void
LANGUAGE plpgsql SECURITY DEFINER SET search_path=pg_catalog,public,neon_auth AS $$
BEGIN
 IF NOT public.gamebox_is_admin() THEN RAISE EXCEPTION 'Недостаточно прав.'; END IF;
 IF char_length(btrim(new_nickname))<2 OR char_length(btrim(new_nickname))>24 THEN RAISE EXCEPTION 'Никнейм должен содержать 2–24 символа.'; END IF;
 UPDATE public.gamebox_profiles SET nickname=btrim(new_nickname) WHERE user_id=target_user_id;
 IF NOT FOUND THEN RAISE EXCEPTION 'Профиль не найден.'; END IF;
END $$;
CREATE OR REPLACE FUNCTION public.gamebox_admin_set_ban(target_user_id text,should_ban boolean,reason text DEFAULT NULL) RETURNS void
LANGUAGE plpgsql SECURITY DEFINER SET search_path=pg_catalog,public,neon_auth AS $$
DECLARE target_role text;
BEGIN
 IF NOT public.gamebox_is_admin() THEN RAISE EXCEPTION 'Недостаточно прав.'; END IF;
 IF target_user_id=auth.user_id() THEN RAISE EXCEPTION 'Нельзя заблокировать собственный аккаунт.'; END IF;
 SELECT u.role INTO target_role FROM neon_auth."user" u WHERE u.id::text=target_user_id;
 IF target_role IS NULL THEN RAISE EXCEPTION 'Аккаунт не найден.'; END IF;
 IF target_role='admin' THEN RAISE EXCEPTION 'Нельзя заблокировать администратора.'; END IF;
 UPDATE neon_auth."user" SET banned=should_ban,"banReason"=CASE WHEN should_ban THEN NULLIF(btrim(reason),'') ELSE NULL END,"banExpires"=NULL,"updatedAt"=now() WHERE id::text=target_user_id;
 IF should_ban THEN DELETE FROM neon_auth.session WHERE "userId"::text=target_user_id; END IF;
END $$;

GRANT EXECUTE ON FUNCTION public.gamebox_is_active_user() TO authenticated;
GRANT EXECUTE ON FUNCTION public.gamebox_username_available(text) TO authenticated;
GRANT EXECUTE ON FUNCTION public.gamebox_is_admin() TO authenticated;
GRANT EXECUTE ON FUNCTION public.gamebox_admin_list_users(text) TO authenticated;
GRANT EXECUTE ON FUNCTION public.gamebox_admin_update_username(text,text) TO authenticated;
GRANT EXECUTE ON FUNCTION public.gamebox_admin_reset_username(text) TO authenticated;
GRANT EXECUTE ON FUNCTION public.gamebox_admin_update_nickname(text,text) TO authenticated;
GRANT EXECUTE ON FUNCTION public.gamebox_admin_set_ban(text,boolean,text) TO authenticated;

DROP POLICY IF EXISTS gamebox_profiles_read_authenticated ON public.gamebox_profiles;
CREATE POLICY gamebox_profiles_read_authenticated ON public.gamebox_profiles FOR SELECT TO authenticated USING(public.gamebox_is_active_user());
DROP POLICY IF EXISTS gamebox_profiles_select_own ON public.gamebox_profiles;
CREATE POLICY gamebox_profiles_select_own ON public.gamebox_profiles FOR SELECT TO authenticated USING(user_id=auth.user_id() AND public.gamebox_is_active_user());
DROP POLICY IF EXISTS gamebox_profiles_update_own ON public.gamebox_profiles;
CREATE POLICY gamebox_profiles_update_own ON public.gamebox_profiles FOR UPDATE TO authenticated USING(user_id=auth.user_id() AND public.gamebox_is_active_user()) WITH CHECK(user_id=auth.user_id() AND public.gamebox_is_active_user());
CREATE POLICY gamebox_profiles_admin_update ON public.gamebox_profiles FOR UPDATE TO authenticated USING(public.gamebox_is_admin()) WITH CHECK(public.gamebox_is_admin());
DROP POLICY IF EXISTS gamebox_profiles_insert_own ON public.gamebox_profiles;
CREATE POLICY gamebox_profiles_insert_own ON public.gamebox_profiles FOR INSERT TO authenticated WITH CHECK(user_id=auth.user_id() AND public.gamebox_is_active_user());

DROP POLICY IF EXISTS gamebox_friend_requests_select_participant ON public.gamebox_friend_requests;
CREATE POLICY gamebox_friend_requests_select_participant ON public.gamebox_friend_requests FOR SELECT TO authenticated USING((requester_id=auth.user_id() OR addressee_id=auth.user_id()) AND public.gamebox_is_active_user());
DROP POLICY IF EXISTS gamebox_friend_requests_insert_sender ON public.gamebox_friend_requests;
CREATE POLICY gamebox_friend_requests_insert_sender ON public.gamebox_friend_requests FOR INSERT TO authenticated WITH CHECK(requester_id=auth.user_id() AND status='pending' AND public.gamebox_is_active_user());
DROP POLICY IF EXISTS gamebox_friend_requests_update_recipient ON public.gamebox_friend_requests;
CREATE POLICY gamebox_friend_requests_update_recipient ON public.gamebox_friend_requests FOR UPDATE TO authenticated USING(addressee_id=auth.user_id() AND status='pending' AND public.gamebox_is_active_user()) WITH CHECK(addressee_id=auth.user_id() AND status IN('accepted','declined') AND public.gamebox_is_active_user());
DROP POLICY IF EXISTS gamebox_friend_requests_delete_participant ON public.gamebox_friend_requests;
CREATE POLICY gamebox_friend_requests_delete_participant ON public.gamebox_friend_requests FOR DELETE TO authenticated USING((requester_id=auth.user_id() OR addressee_id=auth.user_id()) AND public.gamebox_is_active_user());
 AND NOT EXISTS(SELECT 1 FROM public.gamebox_profiles p WHERE lower(p.username)=lower(candidate_username)) $;
CREATE OR REPLACE FUNCTION public.gamebox_admin_list_users(search_query text DEFAULT NULL)
RETURNS TABLE(gamebox_id bigint,user_id text,username varchar,nickname varchar,email text,account_role text,is_banned boolean,created_at timestamptz,updated_at timestamptz,nickname_changed_at timestamptz,ban_reason text)
LANGUAGE plpgsql SECURITY DEFINER SET search_path=pg_catalog,public,neon_auth AS $$
BEGIN
 IF NOT public.gamebox_is_admin() THEN RAISE EXCEPTION 'Недостаточно прав.'; END IF;
 RETURN QUERY SELECT p.gamebox_id,u.id::text,p.username,p.nickname,u.email,u.role,COALESCE(u.banned,false),u."createdAt",p.updated_at,p.nickname_changed_at,u."banReason"
 FROM neon_auth."user" u LEFT JOIN public.gamebox_profiles p ON p.user_id=u.id::text
 WHERE search_query IS NULL OR search_query='' OR u.email ILIKE '%'||search_query||'%' OR p.username ILIKE '%'||search_query||'%' OR p.nickname ILIKE '%'||search_query||'%' OR p.gamebox_id::text ILIKE '%'||search_query||'%'
 ORDER BY u."createdAt" DESC LIMIT 200;
END $$;
CREATE OR REPLACE FUNCTION public.gamebox_admin_update_username(target_user_id text,new_username text) RETURNS void
LANGUAGE plpgsql SECURITY DEFINER SET search_path=pg_catalog,public,neon_auth AS $$
BEGIN
 IF NOT public.gamebox_is_admin() THEN RAISE EXCEPTION 'Недостаточно прав.'; END IF;
 IF new_username !~ '^[A-Za-z0-9_]{3,24}$' THEN RAISE EXCEPTION 'Username должен содержать 3–24 символа: латинские буквы, цифры или _.'; END IF;
 UPDATE public.gamebox_profiles SET username=lower(new_username) WHERE user_id=target_user_id;
 IF NOT FOUND THEN RAISE EXCEPTION 'Профиль не найден.'; END IF;
END $$;
CREATE OR REPLACE FUNCTION public.gamebox_admin_reset_username(target_user_id text) RETURNS void
LANGUAGE plpgsql SECURITY DEFINER SET search_path=pg_catalog,public,neon_auth AS $$
BEGIN
 IF NOT public.gamebox_is_admin() THEN RAISE EXCEPTION 'Недостаточно прав.'; END IF;
 UPDATE public.gamebox_profiles SET username='GameBox_user_'||gamebox_id::text WHERE user_id=target_user_id;
 IF NOT FOUND THEN RAISE EXCEPTION 'Профиль не найден.'; END IF;
END $$;
CREATE OR REPLACE FUNCTION public.gamebox_admin_update_nickname(target_user_id text,new_nickname text) RETURNS void
LANGUAGE plpgsql SECURITY DEFINER SET search_path=pg_catalog,public,neon_auth AS $$
BEGIN
 IF NOT public.gamebox_is_admin() THEN RAISE EXCEPTION 'Недостаточно прав.'; END IF;
 IF char_length(btrim(new_nickname))<2 OR char_length(btrim(new_nickname))>24 THEN RAISE EXCEPTION 'Никнейм должен содержать 2–24 символа.'; END IF;
 UPDATE public.gamebox_profiles SET nickname=btrim(new_nickname) WHERE user_id=target_user_id;
 IF NOT FOUND THEN RAISE EXCEPTION 'Профиль не найден.'; END IF;
END $$;
CREATE OR REPLACE FUNCTION public.gamebox_admin_set_ban(target_user_id text,should_ban boolean,reason text DEFAULT NULL) RETURNS void
LANGUAGE plpgsql SECURITY DEFINER SET search_path=pg_catalog,public,neon_auth AS $$
DECLARE target_role text;
BEGIN
 IF NOT public.gamebox_is_admin() THEN RAISE EXCEPTION 'Недостаточно прав.'; END IF;
 IF target_user_id=auth.user_id() THEN RAISE EXCEPTION 'Нельзя заблокировать собственный аккаунт.'; END IF;
 SELECT u.role INTO target_role FROM neon_auth."user" u WHERE u.id::text=target_user_id;
 IF target_role IS NULL THEN RAISE EXCEPTION 'Аккаунт не найден.'; END IF;
 IF target_role='admin' THEN RAISE EXCEPTION 'Нельзя заблокировать администратора.'; END IF;
 UPDATE neon_auth."user" SET banned=should_ban,"banReason"=CASE WHEN should_ban THEN NULLIF(btrim(reason),'') ELSE NULL END,"banExpires"=NULL,"updatedAt"=now() WHERE id::text=target_user_id;
 IF should_ban THEN DELETE FROM neon_auth.session WHERE "userId"::text=target_user_id; END IF;
END $$;

GRANT EXECUTE ON FUNCTION public.gamebox_is_active_user() TO authenticated;
GRANT EXECUTE ON FUNCTION public.gamebox_is_admin() TO authenticated;
GRANT EXECUTE ON FUNCTION public.gamebox_admin_list_users(text) TO authenticated;
GRANT EXECUTE ON FUNCTION public.gamebox_admin_update_username(text,text) TO authenticated;
GRANT EXECUTE ON FUNCTION public.gamebox_admin_reset_username(text) TO authenticated;
GRANT EXECUTE ON FUNCTION public.gamebox_admin_update_nickname(text,text) TO authenticated;
GRANT EXECUTE ON FUNCTION public.gamebox_admin_set_ban(text,boolean,text) TO authenticated;

DROP POLICY IF EXISTS gamebox_profiles_read_authenticated ON public.gamebox_profiles;
CREATE POLICY gamebox_profiles_read_authenticated ON public.gamebox_profiles FOR SELECT TO authenticated USING(public.gamebox_is_active_user());
DROP POLICY IF EXISTS gamebox_profiles_select_own ON public.gamebox_profiles;
CREATE POLICY gamebox_profiles_select_own ON public.gamebox_profiles FOR SELECT TO authenticated USING(user_id=auth.user_id() AND public.gamebox_is_active_user());
DROP POLICY IF EXISTS gamebox_profiles_update_own ON public.gamebox_profiles;
CREATE POLICY gamebox_profiles_update_own ON public.gamebox_profiles FOR UPDATE TO authenticated USING(user_id=auth.user_id() AND public.gamebox_is_active_user()) WITH CHECK(user_id=auth.user_id() AND public.gamebox_is_active_user());
CREATE POLICY gamebox_profiles_admin_update ON public.gamebox_profiles FOR UPDATE TO authenticated USING(public.gamebox_is_admin()) WITH CHECK(public.gamebox_is_admin());
DROP POLICY IF EXISTS gamebox_profiles_insert_own ON public.gamebox_profiles;
CREATE POLICY gamebox_profiles_insert_own ON public.gamebox_profiles FOR INSERT TO authenticated WITH CHECK(user_id=auth.user_id() AND public.gamebox_is_active_user());

DROP POLICY IF EXISTS gamebox_friend_requests_select_participant ON public.gamebox_friend_requests;
CREATE POLICY gamebox_friend_requests_select_participant ON public.gamebox_friend_requests FOR SELECT TO authenticated USING((requester_id=auth.user_id() OR addressee_id=auth.user_id()) AND public.gamebox_is_active_user());
DROP POLICY IF EXISTS gamebox_friend_requests_insert_sender ON public.gamebox_friend_requests;
CREATE POLICY gamebox_friend_requests_insert_sender ON public.gamebox_friend_requests FOR INSERT TO authenticated WITH CHECK(requester_id=auth.user_id() AND status='pending' AND public.gamebox_is_active_user());
DROP POLICY IF EXISTS gamebox_friend_requests_update_recipient ON public.gamebox_friend_requests;
CREATE POLICY gamebox_friend_requests_update_recipient ON public.gamebox_friend_requests FOR UPDATE TO authenticated USING(addressee_id=auth.user_id() AND status='pending' AND public.gamebox_is_active_user()) WITH CHECK(addressee_id=auth.user_id() AND status IN('accepted','declined') AND public.gamebox_is_active_user());
DROP POLICY IF EXISTS gamebox_friend_requests_delete_participant ON public.gamebox_friend_requests;
CREATE POLICY gamebox_friend_requests_delete_participant ON public.gamebox_friend_requests FOR DELETE TO authenticated USING((requester_id=auth.user_id() OR addressee_id=auth.user_id()) AND public.gamebox_is_active_user());
