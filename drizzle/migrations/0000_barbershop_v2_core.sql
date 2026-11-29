CREATE EXTENSION IF NOT EXISTS btree_gist;

CREATE TYPE public.app_role AS ENUM ('admin');
CREATE TABLE public.user_roles (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid REFERENCES auth.users(id) ON DELETE CASCADE NOT NULL,
  role public.app_role NOT NULL,
  UNIQUE (user_id, role)
);
GRANT SELECT ON public.user_roles TO authenticated;
GRANT ALL ON public.user_roles TO service_role;
ALTER TABLE public.user_roles ENABLE ROW LEVEL SECURITY;
CREATE POLICY "own roles" ON public.user_roles FOR SELECT TO authenticated USING (user_id = (select auth.uid()));

CREATE OR REPLACE FUNCTION public.has_role(_user_id uuid, _role public.app_role)
RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT EXISTS (SELECT 1 FROM public.user_roles WHERE user_id = _user_id AND role = _role)
$$;
REVOKE EXECUTE ON FUNCTION public.has_role(uuid, public.app_role) FROM public, anon;
GRANT EXECUTE ON FUNCTION public.has_role(uuid, public.app_role) TO authenticated, service_role;

-- first account becomes admin
CREATE OR REPLACE FUNCTION public.grant_first_admin() RETURNS trigger
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM public.user_roles WHERE role = 'admin') THEN
    INSERT INTO public.user_roles (user_id, role) VALUES (NEW.id, 'admin');
  END IF;
  RETURN NEW;
END $$;
CREATE TRIGGER on_auth_user_created_admin AFTER INSERT ON auth.users
FOR EACH ROW EXECUTE FUNCTION public.grant_first_admin();

CREATE OR REPLACE FUNCTION public.is_admin() RETURNS boolean
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT public.has_role(auth.uid(), 'admin')
$$;
GRANT EXECUTE ON FUNCTION public.is_admin() TO anon, authenticated, service_role;

-- settings (locked V2.0 values)
CREATE TABLE public.business_settings (
  id boolean PRIMARY KEY DEFAULT true CHECK (id),
  default_duration_min int NOT NULL DEFAULT 20 CHECK (default_duration_min = 20),
  vip_threshold int NOT NULL DEFAULT 10 CHECK (vip_threshold = 10),
  fixed_rest_day text NOT NULL DEFAULT 'NONE' CHECK (fixed_rest_day = 'NONE'),
  hours_mode text NOT NULL DEFAULT 'CUSTOM' CHECK (hours_mode = 'CUSTOM'),
  whatsapp text NOT NULL DEFAULT '+972525887877' CHECK (whatsapp = '+972525887877'),
  location text NOT NULL DEFAULT 'Tayibe, Israel' CHECK (location = 'Tayibe, Israel'),
  timezone text NOT NULL DEFAULT 'Asia/Jerusalem',
  vip_reward_ar text NOT NULL DEFAULT 'حلاقة مجانية',
  vip_reward_he text NOT NULL DEFAULT 'תספורת חינם'
);
GRANT SELECT ON public.business_settings TO anon, authenticated;
GRANT UPDATE ON public.business_settings TO authenticated;
GRANT ALL ON public.business_settings TO service_role;
ALTER TABLE public.business_settings ENABLE ROW LEVEL SECURITY;
CREATE POLICY "read settings" ON public.business_settings FOR SELECT TO anon, authenticated USING (true);
CREATE POLICY "admin update settings" ON public.business_settings FOR UPDATE TO authenticated USING ((select public.is_admin())) WITH CHECK ((select public.is_admin()));
INSERT INTO public.business_settings (id) VALUES (true);

-- custom working days
CREATE TABLE public.working_days (
  day date PRIMARY KEY,
  open_time time NOT NULL,
  close_time time NOT NULL,
  updated_at timestamptz NOT NULL DEFAULT now(),
  CHECK (close_time > open_time)
);
GRANT SELECT ON public.working_days TO anon, authenticated;
GRANT INSERT, UPDATE, DELETE ON public.working_days TO authenticated;
GRANT ALL ON public.working_days TO service_role;
ALTER TABLE public.working_days ENABLE ROW LEVEL SECURITY;
CREATE POLICY "read days" ON public.working_days FOR SELECT TO anon, authenticated USING (true);
CREATE POLICY "admin insert days" ON public.working_days FOR INSERT TO authenticated WITH CHECK ((select public.is_admin()));
CREATE POLICY "admin update days" ON public.working_days FOR UPDATE TO authenticated USING ((select public.is_admin()));
CREATE POLICY "admin delete days" ON public.working_days FOR DELETE TO authenticated USING ((select public.is_admin()));

-- services (men & children only)
CREATE TYPE public.service_category AS ENUM ('haircut_adult','haircut_child','beard','facial');
CREATE TABLE public.services (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  category public.service_category NOT NULL,
  name_ar text NOT NULL,
  name_he text NOT NULL,
  price numeric(8,2) NOT NULL CHECK (price >= 0),
  duration_min int NOT NULL DEFAULT 20 CHECK (duration_min > 0 AND duration_min % 20 = 0),
  active boolean NOT NULL DEFAULT true,
  sort int NOT NULL DEFAULT 0
);
GRANT SELECT ON public.services TO anon, authenticated;
GRANT INSERT, UPDATE, DELETE ON public.services TO authenticated;
GRANT ALL ON public.services TO service_role;
ALTER TABLE public.services ENABLE ROW LEVEL SECURITY;
CREATE POLICY "read services" ON public.services FOR SELECT TO anon, authenticated USING (active OR (select public.is_admin()));
CREATE POLICY "admin insert services" ON public.services FOR INSERT TO authenticated WITH CHECK ((select public.is_admin()));
CREATE POLICY "admin update services" ON public.services FOR UPDATE TO authenticated USING ((select public.is_admin()));
CREATE POLICY "admin delete services" ON public.services FOR DELETE TO authenticated USING ((select public.is_admin()));
INSERT INTO public.services (category, name_ar, name_he, price, duration_min, sort) VALUES
 ('haircut_adult','حلاقة رجالي','תספורת גבר',60,20,1),
 ('haircut_child','حلاقة ولد','תספורת ילד',40,20,2),
 ('beard','ترتيب لحية','סידור זקן',30,20,3),
 ('haircut_adult','حلاقة + لحية','תספורת + זקן',80,40,4),
 ('facial','تنظيف بشرة للوجه','טיפול פנים',90,40,5);

-- products to buy with booking
CREATE TABLE public.products (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name_ar text NOT NULL,
  name_he text NOT NULL,
  price numeric(8,2) NOT NULL CHECK (price >= 0),
  active boolean NOT NULL DEFAULT true,
  sort int NOT NULL DEFAULT 0
);
GRANT SELECT ON public.products TO anon, authenticated;
GRANT INSERT, UPDATE, DELETE ON public.products TO authenticated;
GRANT ALL ON public.products TO service_role;
ALTER TABLE public.products ENABLE ROW LEVEL SECURITY;
CREATE POLICY "read products" ON public.products FOR SELECT TO anon, authenticated USING (active OR (select public.is_admin()));
CREATE POLICY "admin insert products" ON public.products FOR INSERT TO authenticated WITH CHECK ((select public.is_admin()));
CREATE POLICY "admin update products" ON public.products FOR UPDATE TO authenticated USING ((select public.is_admin()));
CREATE POLICY "admin delete products" ON public.products FOR DELETE TO authenticated USING ((select public.is_admin()));
INSERT INTO public.products (name_ar, name_he, price, sort) VALUES
 ('واكس للشعر','ווקס לשיער',45,1),
 ('زيت لحية','שמן זקן',55,2),
 ('شامبو رجالي','שמפו לגבר',40,3);

-- customers
CREATE TABLE public.customers (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  member_no serial UNIQUE,
  full_name text NOT NULL,
  phone text NOT NULL UNIQUE,
  language text NOT NULL DEFAULT 'ar' CHECK (language IN ('ar','he')),
  completed_visits int NOT NULL DEFAULT 0,
  rewards_redeemed int NOT NULL DEFAULT 0,
  created_at timestamptz NOT NULL DEFAULT now(),
  last_visit timestamptz
);
GRANT SELECT, UPDATE ON public.customers TO authenticated;
GRANT ALL ON public.customers TO service_role;
ALTER TABLE public.customers ENABLE ROW LEVEL SECURITY;
CREATE POLICY "admin read customers" ON public.customers FOR SELECT TO authenticated USING ((select public.is_admin()));
CREATE POLICY "admin update customers" ON public.customers FOR UPDATE TO authenticated USING ((select public.is_admin()));

-- appointments
CREATE TYPE public.appt_status AS ENUM ('PENDING','CONFIRMED','ARRIVED','COMPLETED','CANCELLED','NO_SHOW');
CREATE TABLE public.appointments (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  code text NOT NULL UNIQUE DEFAULT upper(substr(md5(gen_random_uuid()::text),1,6)),
  customer_id uuid NOT NULL REFERENCES public.customers(id) ON DELETE CASCADE,
  service_id uuid NOT NULL REFERENCES public.services(id),
  starts_at timestamptz NOT NULL,
  ends_at timestamptz NOT NULL,
  duration_min int NOT NULL,
  price numeric(8,2) NOT NULL DEFAULT 0,
  status public.appt_status NOT NULL DEFAULT 'PENDING',
  language text NOT NULL DEFAULT 'ar',
  notes text,
  stamped boolean NOT NULL DEFAULT false,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  CHECK (ends_at > starts_at),
  CONSTRAINT no_double_booking EXCLUDE USING gist (tstzrange(starts_at, ends_at, '[)') WITH &&)
    WHERE (status NOT IN ('CANCELLED','NO_SHOW'))
);
CREATE INDEX appointments_customer_idx ON public.appointments (customer_id);
CREATE INDEX appointments_service_idx ON public.appointments (service_id);
CREATE INDEX appointments_starts_idx ON public.appointments (starts_at);
GRANT SELECT ON public.appointments TO authenticated;
GRANT ALL ON public.appointments TO service_role;
ALTER TABLE public.appointments ENABLE ROW LEVEL SECURITY;
CREATE POLICY "admin read appts" ON public.appointments FOR SELECT TO authenticated USING ((select public.is_admin()));

CREATE TABLE public.appointment_products (
  appointment_id uuid NOT NULL REFERENCES public.appointments(id) ON DELETE CASCADE,
  product_id uuid NOT NULL REFERENCES public.products(id),
  price numeric(8,2) NOT NULL,
  PRIMARY KEY (appointment_id, product_id)
);
CREATE INDEX appointment_products_product_idx ON public.appointment_products (product_id);
GRANT SELECT ON public.appointment_products TO authenticated;
GRANT ALL ON public.appointment_products TO service_role;
ALTER TABLE public.appointment_products ENABLE ROW LEVEL SECURITY;
CREATE POLICY "admin read appt products" ON public.appointment_products FOR SELECT TO authenticated USING ((select public.is_admin()));

-- blocked time
CREATE TABLE public.blocked_times (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  starts_at timestamptz NOT NULL,
  ends_at timestamptz NOT NULL,
  reason text,
  created_at timestamptz NOT NULL DEFAULT now(),
  CHECK (ends_at > starts_at)
);
CREATE INDEX blocked_times_starts_idx ON public.blocked_times (starts_at);
GRANT SELECT, INSERT, DELETE ON public.blocked_times TO authenticated;
GRANT ALL ON public.blocked_times TO service_role;
ALTER TABLE public.blocked_times ENABLE ROW LEVEL SECURITY;
CREATE POLICY "admin read blocks" ON public.blocked_times FOR SELECT TO authenticated USING ((select public.is_admin()));
CREATE POLICY "admin insert blocks" ON public.blocked_times FOR INSERT TO authenticated WITH CHECK ((select public.is_admin()));
CREATE POLICY "admin delete blocks" ON public.blocked_times FOR DELETE TO authenticated USING ((select public.is_admin()));

-- activity log
CREATE TABLE public.activity_log (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  event_type text NOT NULL,
  appointment_id uuid,
  performed_by text NOT NULL DEFAULT 'system',
  description text,
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX activity_log_created_idx ON public.activity_log (created_at DESC);
GRANT SELECT ON public.activity_log TO authenticated;
GRANT ALL ON public.activity_log TO service_role;
ALTER TABLE public.activity_log ENABLE ROW LEVEL SECURITY;
CREATE POLICY "admin read log" ON public.activity_log FOR SELECT TO authenticated USING ((select public.is_admin()));

-- ===== Booking engine =====
CREATE OR REPLACE FUNCTION public.get_availability(_day date, _service_id uuid)
RETURNS TABLE (slot_time text, starts_at timestamptz, state text)
LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path = public AS $$
DECLARE
  wd public.working_days;
  dur int;
  step int;
  t timestamptz;
  close_ts timestamptz;
  e timestamptz;
BEGIN
  SELECT * INTO wd FROM public.working_days WHERE day = _day;
  IF NOT FOUND THEN RETURN; END IF;
  SELECT default_duration_min INTO step FROM public.business_settings LIMIT 1;
  SELECT duration_min INTO dur FROM public.services WHERE id = _service_id AND active;
  IF dur IS NULL THEN dur := step; END IF;
  t := (_day + wd.open_time) AT TIME ZONE 'Asia/Jerusalem';
  close_ts := (_day + wd.close_time) AT TIME ZONE 'Asia/Jerusalem';
  WHILE t + make_interval(mins => dur) <= close_ts LOOP
    e := t + make_interval(mins => dur);
    slot_time := to_char(t AT TIME ZONE 'Asia/Jerusalem', 'HH24:MI');
    starts_at := t;
    IF t <= now() THEN state := 'past';
    ELSIF EXISTS (SELECT 1 FROM public.blocked_times b WHERE tstzrange(b.starts_at,b.ends_at,'[)') && tstzrange(t,e,'[)')) THEN state := 'blocked';
    ELSIF EXISTS (SELECT 1 FROM public.appointments a WHERE a.status NOT IN ('CANCELLED','NO_SHOW') AND tstzrange(a.starts_at,a.ends_at,'[)') && tstzrange(t,e,'[)')) THEN state := 'booked';
    ELSE state := 'free';
    END IF;
    RETURN NEXT;
    t := t + make_interval(mins => step);
  END LOOP;
END $$;
GRANT EXECUTE ON FUNCTION public.get_availability(date, uuid) TO anon, authenticated, service_role;

CREATE OR REPLACE FUNCTION public.book_appointment(
  _service_id uuid, _day date, _time text, _full_name text, _phone text,
  _language text DEFAULT 'ar', _notes text DEFAULT NULL, _product_ids uuid[] DEFAULT '{}')
RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE
  svc public.services;
  wd public.working_days;
  st timestamptz; en timestamptz;
  clean_phone text;
  cust public.customers;
  appt public.appointments;
  total numeric := 0;
BEGIN
  IF _full_name IS NULL OR length(trim(_full_name)) < 2 OR length(_full_name) > 80 THEN RAISE EXCEPTION 'INVALID_NAME'; END IF;
  clean_phone := regexp_replace(coalesce(_phone,''), '[^0-9+]', '', 'g');
  IF clean_phone !~ '^(\+972|0)5[0-9]{8}$' THEN RAISE EXCEPTION 'INVALID_PHONE'; END IF;
  clean_phone := regexp_replace(clean_phone, '^\+972', '0');
  IF _language NOT IN ('ar','he') THEN _language := 'ar'; END IF;
  IF _notes IS NOT NULL AND length(_notes) > 300 THEN RAISE EXCEPTION 'INVALID_NOTES'; END IF;
  IF _time !~ '^[0-2][0-9]:[0-5][0-9]$' THEN RAISE EXCEPTION 'INVALID_TIME'; END IF;

  SELECT * INTO svc FROM public.services WHERE id = _service_id AND active;
  IF NOT FOUND THEN RAISE EXCEPTION 'INVALID_SERVICE'; END IF;
  SELECT * INTO wd FROM public.working_days WHERE day = _day;
  IF NOT FOUND THEN RAISE EXCEPTION 'DAY_CLOSED'; END IF;
  IF (_time::time) < wd.open_time OR (_time::time + make_interval(mins => svc.duration_min)) > wd.close_time
     OR (_time::time + make_interval(mins => svc.duration_min)) < _time::time THEN
    RAISE EXCEPTION 'OUTSIDE_HOURS';
  END IF;
  IF extract(epoch FROM (_time::time - wd.open_time))::int % (20*60) <> 0 THEN RAISE EXCEPTION 'INVALID_TIME'; END IF;
  st := (_day + _time::time) AT TIME ZONE 'Asia/Jerusalem';
  en := st + make_interval(mins => svc.duration_min);
  IF st <= now() THEN RAISE EXCEPTION 'PAST_TIME'; END IF;
  IF EXISTS (SELECT 1 FROM public.blocked_times b WHERE tstzrange(b.starts_at,b.ends_at,'[)') && tstzrange(st,en,'[)')) THEN
    RAISE EXCEPTION 'SLOT_BLOCKED';
  END IF;

  INSERT INTO public.customers (full_name, phone, language) VALUES (trim(_full_name), clean_phone, _language)
  ON CONFLICT (phone) DO UPDATE SET full_name = EXCLUDED.full_name, language = EXCLUDED.language
  RETURNING * INTO cust;

  BEGIN
    INSERT INTO public.appointments (customer_id, service_id, starts_at, ends_at, duration_min, price, language, notes)
    VALUES (cust.id, svc.id, st, en, svc.duration_min, svc.price, _language, nullif(trim(_notes),''))
    RETURNING * INTO appt;
  EXCEPTION WHEN exclusion_violation THEN
    RAISE EXCEPTION 'SLOT_TAKEN';
  END;

  IF _product_ids IS NOT NULL AND array_length(_product_ids,1) > 0 THEN
    INSERT INTO public.appointment_products (appointment_id, product_id, price)
    SELECT appt.id, p.id, p.price FROM public.products p WHERE p.id = ANY(_product_ids) AND p.active;
    SELECT coalesce(sum(price),0) INTO total FROM public.appointment_products WHERE appointment_id = appt.id;
  END IF;

  INSERT INTO public.activity_log (event_type, appointment_id, performed_by, description)
  VALUES ('createAppointment', appt.id, 'customer', cust.full_name || ' ' || to_char(st AT TIME ZONE 'Asia/Jerusalem','YYYY-MM-DD HH24:MI'));

  RETURN jsonb_build_object('code', appt.code, 'member_no', cust.member_no,
    'starts_at', appt.starts_at, 'ends_at', appt.ends_at, 'duration_min', appt.duration_min,
    'service_price', svc.price, 'products_total', total);
END $$;
GRANT EXECUTE ON FUNCTION public.book_appointment(uuid, date, text, text, text, text, text, uuid[]) TO anon, authenticated, service_role;

-- ===== VIP engine =====
CREATE OR REPLACE FUNCTION public.get_vip_card(_phone text, _member_no int)
RETURNS jsonb LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path = public AS $$
DECLARE c public.customers; th int; clean text;
BEGIN
  clean := regexp_replace(regexp_replace(coalesce(_phone,''), '[^0-9+]', '', 'g'), '^\+972', '0');
  SELECT * INTO c FROM public.customers WHERE phone = clean AND member_no = _member_no;
  IF NOT FOUND THEN RETURN NULL; END IF;
  SELECT vip_threshold INTO th FROM public.business_settings LIMIT 1;
  RETURN jsonb_build_object('full_name', c.full_name, 'member_no', c.member_no,
    'completed_visits', c.completed_visits, 'threshold', th,
    'stamps', c.completed_visits - c.rewards_redeemed * th,
    'reward_available', (c.completed_visits - c.rewards_redeemed * th) >= th,
    'rewards_redeemed', c.rewards_redeemed);
END $$;
GRANT EXECUTE ON FUNCTION public.get_vip_card(text, int) TO anon, authenticated, service_role;

CREATE OR REPLACE FUNCTION public.admin_set_status(_appointment_id uuid, _status public.appt_status)
RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE a public.appointments; c public.customers; th int;
BEGIN
  IF NOT public.is_admin() THEN RAISE EXCEPTION 'FORBIDDEN'; END IF;
  SELECT * INTO a FROM public.appointments WHERE id = _appointment_id FOR UPDATE;
  IF NOT FOUND THEN RAISE EXCEPTION 'NOT_FOUND'; END IF;
  IF a.stamped AND _status <> 'COMPLETED' THEN RAISE EXCEPTION 'ALREADY_COMPLETED'; END IF;
  BEGIN
    UPDATE public.appointments SET status = _status, updated_at = now() WHERE id = a.id;
  EXCEPTION WHEN exclusion_violation THEN RAISE EXCEPTION 'SLOT_TAKEN';
  END;
  IF _status = 'COMPLETED' AND NOT a.stamped THEN
    UPDATE public.appointments SET stamped = true WHERE id = a.id;
    UPDATE public.customers SET completed_visits = completed_visits + 1, last_visit = now()
      WHERE id = a.customer_id RETURNING * INTO c;
    SELECT vip_threshold INTO th FROM public.business_settings LIMIT 1;
    INSERT INTO public.activity_log (event_type, appointment_id, performed_by, description)
    VALUES ('completeAppointment', a.id, 'admin', 'visit #' || c.completed_visits);
    IF (c.completed_visits - c.rewards_redeemed * th) = th THEN
      INSERT INTO public.activity_log (event_type, appointment_id, performed_by, description)
      VALUES ('vipRewardUnlocked', a.id, 'system', c.full_name);
    END IF;
    RETURN jsonb_build_object('completed_visits', c.completed_visits,
      'reward_available', (c.completed_visits - c.rewards_redeemed * th) >= th);
  END IF;
  INSERT INTO public.activity_log (event_type, appointment_id, performed_by, description)
  VALUES ('status:' || _status, a.id, 'admin', NULL);
  RETURN jsonb_build_object('status', _status);
END $$;
REVOKE EXECUTE ON FUNCTION public.admin_set_status(uuid, public.appt_status) FROM public, anon;
GRANT EXECUTE ON FUNCTION public.admin_set_status(uuid, public.appt_status) TO authenticated, service_role;

CREATE OR REPLACE FUNCTION public.admin_redeem_reward(_customer_id uuid)
RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE c public.customers; th int;
BEGIN
  IF NOT public.is_admin() THEN RAISE EXCEPTION 'FORBIDDEN'; END IF;
  SELECT vip_threshold INTO th FROM public.business_settings LIMIT 1;
  SELECT * INTO c FROM public.customers WHERE id = _customer_id FOR UPDATE;
  IF (c.completed_visits - c.rewards_redeemed * th) < th THEN RAISE EXCEPTION 'NO_REWARD'; END IF;
  UPDATE public.customers SET rewards_redeemed = rewards_redeemed + 1 WHERE id = c.id;
  INSERT INTO public.activity_log (event_type, performed_by, description) VALUES ('vipRewardRedeemed','admin', c.full_name);
END $$;
REVOKE EXECUTE ON FUNCTION public.admin_redeem_reward(uuid) FROM public, anon;
GRANT EXECUTE ON FUNCTION public.admin_redeem_reward(uuid) TO authenticated, service_role;

CREATE OR REPLACE FUNCTION public.admin_block_time(_day date, _from text, _to text, _reason text)
RETURNS uuid LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE nid uuid;
BEGIN
  IF NOT public.is_admin() THEN RAISE EXCEPTION 'FORBIDDEN'; END IF;
  INSERT INTO public.blocked_times (starts_at, ends_at, reason)
  VALUES ((_day + _from::time) AT TIME ZONE 'Asia/Jerusalem', (_day + _to::time) AT TIME ZONE 'Asia/Jerusalem', _reason)
  RETURNING id INTO nid;
  INSERT INTO public.activity_log (event_type, performed_by, description) VALUES ('blockTime','admin', _day || ' ' || _from || '-' || _to);
  RETURN nid;
END $$;
REVOKE EXECUTE ON FUNCTION public.admin_block_time(date, text, text, text) FROM public, anon;
GRANT EXECUTE ON FUNCTION public.admin_block_time(date, text, text, text) TO authenticated, service_role;