
-- Profiles: referral + pro
ALTER TABLE public.profiles
  ADD COLUMN IF NOT EXISTS referral_code TEXT UNIQUE,
  ADD COLUMN IF NOT EXISTS referred_by UUID,
  ADD COLUMN IF NOT EXISTS referrals_count INTEGER NOT NULL DEFAULT 0,
  ADD COLUMN IF NOT EXISTS is_pro BOOLEAN NOT NULL DEFAULT false,
  ADD COLUMN IF NOT EXISTS pro_expires_at TIMESTAMPTZ;

UPDATE public.profiles
  SET referral_code = UPPER(SUBSTRING(REPLACE(gen_random_uuid()::text, '-', ''), 1, 8))
  WHERE referral_code IS NULL;

ALTER TABLE public.topics
  ADD COLUMN IF NOT EXISTS icon TEXT DEFAULT '📘',
  ADD COLUMN IF NOT EXISTS xp_reward INTEGER NOT NULL DEFAULT 20;

CREATE TABLE IF NOT EXISTS public.lesson_progress (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL,
  topic_id UUID NOT NULL,
  status TEXT NOT NULL DEFAULT 'in_progress',
  best_score NUMERIC NOT NULL DEFAULT 0,
  stars INTEGER NOT NULL DEFAULT 0,
  completed_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE (user_id, topic_id)
);
ALTER TABLE public.lesson_progress ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Users view own progress" ON public.lesson_progress FOR SELECT USING (auth.uid() = user_id);
CREATE POLICY "Users insert own progress" ON public.lesson_progress FOR INSERT WITH CHECK (auth.uid() = user_id);
CREATE POLICY "Users update own progress" ON public.lesson_progress FOR UPDATE USING (auth.uid() = user_id);
CREATE TRIGGER lesson_progress_updated BEFORE UPDATE ON public.lesson_progress FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

CREATE TABLE IF NOT EXISTS public.pro_subscriptions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL,
  price_uzs INTEGER NOT NULL,
  discount_percent INTEGER NOT NULL DEFAULT 0,
  referral_count_at_purchase INTEGER NOT NULL DEFAULT 0,
  starts_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  expires_at TIMESTAMPTZ NOT NULL,
  status TEXT NOT NULL DEFAULT 'active',
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
ALTER TABLE public.pro_subscriptions ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Users view own subs" ON public.pro_subscriptions FOR SELECT USING (auth.uid() = user_id);
CREATE POLICY "Users create own subs" ON public.pro_subscriptions FOR INSERT WITH CHECK (auth.uid() = user_id);

CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path = public
AS $$
DECLARE code TEXT;
BEGIN
  code := UPPER(SUBSTRING(REPLACE(gen_random_uuid()::text, '-', ''), 1, 8));
  INSERT INTO public.profiles (user_id, display_name, referral_code)
  VALUES (NEW.id, COALESCE(NEW.raw_user_meta_data->>'display_name', NEW.email), code);
  INSERT INTO public.user_roles (user_id, role) VALUES (NEW.id, 'user');
  RETURN NEW;
END; $$;

CREATE OR REPLACE FUNCTION public.apply_referral(_code TEXT)
RETURNS JSONB LANGUAGE plpgsql SECURITY DEFINER SET search_path = public
AS $$
DECLARE referrer public.profiles; me public.profiles;
BEGIN
  SELECT * INTO me FROM public.profiles WHERE user_id = auth.uid();
  IF me.referred_by IS NOT NULL THEN RETURN jsonb_build_object('ok', false, 'error', 'already_referred'); END IF;
  SELECT * INTO referrer FROM public.profiles WHERE referral_code = UPPER(_code);
  IF NOT FOUND OR referrer.user_id = auth.uid() THEN RETURN jsonb_build_object('ok', false, 'error', 'invalid_code'); END IF;
  UPDATE public.profiles SET referred_by = referrer.user_id, gems = gems + 50 WHERE user_id = auth.uid();
  UPDATE public.profiles SET referrals_count = referrals_count + 1, gems = gems + 100 WHERE user_id = referrer.user_id;
  RETURN jsonb_build_object('ok', true, 'referrer_name', referrer.display_name);
END; $$;

CREATE OR REPLACE FUNCTION public.referral_discount(_user_id UUID)
RETURNS INTEGER LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public
AS $$ SELECT LEAST(70, COALESCE(referrals_count, 0) * 10) FROM public.profiles WHERE user_id = _user_id; $$;

CREATE OR REPLACE FUNCTION public.purchase_pro(_months INTEGER DEFAULT 1)
RETURNS public.pro_subscriptions LANGUAGE plpgsql SECURITY DEFINER SET search_path = public
AS $$
DECLARE base_price INTEGER := 49000; disc INTEGER; me public.profiles; sub public.pro_subscriptions; final_price INTEGER;
BEGIN
  SELECT * INTO me FROM public.profiles WHERE user_id = auth.uid();
  disc := LEAST(70, COALESCE(me.referrals_count, 0) * 10);
  final_price := (base_price * _months) * (100 - disc) / 100;
  INSERT INTO public.pro_subscriptions (user_id, price_uzs, discount_percent, referral_count_at_purchase, expires_at)
    VALUES (auth.uid(), final_price, disc, me.referrals_count, now() + (_months || ' months')::interval)
    RETURNING * INTO sub;
  UPDATE public.profiles SET is_pro = true, pro_expires_at = sub.expires_at WHERE user_id = auth.uid();
  RETURN sub;
END; $$;

DELETE FROM public.topics;

INSERT INTO public.topics (subject_id, name, description, difficulty_level, order_index, icon, xp_reward)
SELECT s.id, t.n, t.d, t.lvl, t.ord, t.i, t.xp FROM public.subjects s,
(VALUES
  ('Sonlar va amallar','Natural sonlar, kasrlar, foizlar',1,1,'🔢',20),
  ('Algebra asoslari','Tenglamalar va tengsizliklar',2,2,'➕',25),
  ('Geometriya','Uchburchak, ko''pburchak, aylana',2,3,'📐',25),
  ('Funksiyalar','Chiziqli, kvadratik funksiyalar',3,4,'📈',30),
  ('Trigonometriya','Sinus, kosinus, tangens',4,5,'🌊',35),
  ('Ehtimollar','Statistika va kombinatorika',4,6,'🎲',35)
) AS t(n,d,lvl,ord,i,xp) WHERE s.name='Matematika';

INSERT INTO public.topics (subject_id, name, description, difficulty_level, order_index, icon, xp_reward)
SELECT s.id, t.n, t.d, t.lvl, t.ord, t.i, t.xp FROM public.subjects s,
(VALUES
  ('Mexanika','Tezlik, tezlanish, kuch',1,1,'⚙️',20),
  ('Termodinamika','Issiqlik va energiya',2,2,'🔥',25),
  ('Elektr','Tok, kuchlanish, qarshilik',2,3,'⚡',25),
  ('Magnetizm','Magnit maydoni, induksiya',3,4,'🧲',30),
  ('Optika','Yorug''lik va linzalar',3,5,'🔦',30),
  ('Atom fizikasi','Kvant va yadroviy fizika',4,6,'⚛️',35)
) AS t(n,d,lvl,ord,i,xp) WHERE s.name='Fizika';

INSERT INTO public.topics (subject_id, name, description, difficulty_level, order_index, icon, xp_reward)
SELECT s.id, t.n, t.d, t.lvl, t.ord, t.i, t.xp FROM public.subjects s,
(VALUES
  ('Hujayra','Hujayra tuzilishi va funksiyalari',1,1,'🦠',20),
  ('O''simliklar','Botanika asoslari',2,2,'🌱',25),
  ('Hayvonlar','Zoologiya',2,3,'🐾',25),
  ('Odam anatomiyasi','Tana tizimlari',3,4,'🫀',30),
  ('Genetika','Irsiyat va DNA',4,5,'🧬',35),
  ('Ekologiya','Tabiat va ekotizim',3,6,'🌍',30)
) AS t(n,d,lvl,ord,i,xp) WHERE s.name='Biologiya';

INSERT INTO public.topics (subject_id, name, description, difficulty_level, order_index, icon, xp_reward)
SELECT s.id, t.n, t.d, t.lvl, t.ord, t.i, t.xp FROM public.subjects s,
(VALUES
  ('Atom tuzilishi','Elementlar, izotoplar',1,1,'⚛️',20),
  ('Davriy jadval','Mendeleyev jadvali',2,2,'📊',25),
  ('Kimyoviy bog''lar','Ion, kovalent bog''lar',2,3,'🔗',25),
  ('Reaksiyalar','Oksidlanish va qaytarilish',3,4,'🧪',30),
  ('Organik kimyo','Uglevodorodlar',4,5,'🧬',35),
  ('Eritmalar','Kontsentratsiya, pH',3,6,'💧',30)
) AS t(n,d,lvl,ord,i,xp) WHERE s.name='Kimyo';

INSERT INTO public.topics (subject_id, name, description, difficulty_level, order_index, icon, xp_reward)
SELECT s.id, t.n, t.d, t.lvl, t.ord, t.i, t.xp FROM public.subjects s,
(VALUES
  ('Alifbo va talaffuz','Basic pronunciation',1,1,'🔤',20),
  ('Present Tense','Simple, Continuous, Perfect',2,2,'⏰',25),
  ('Past Tense','Simple past and continuous',2,3,'📅',25),
  ('Future Tense','Will, going to',2,4,'🔮',25),
  ('Modal Verbs','Can, must, should, would',3,5,'💬',30),
  ('IELTS Vocabulary','Academic words and phrases',4,6,'📚',35)
) AS t(n,d,lvl,ord,i,xp) WHERE s.name='Ingliz tili';

INSERT INTO public.topics (subject_id, name, description, difficulty_level, order_index, icon, xp_reward)
SELECT s.id, t.n, t.d, t.lvl, t.ord, t.i, t.xp FROM public.subjects s,
(VALUES
  ('Fonetika','Tovushlar va bo''g''inlar',1,1,'🔊',20),
  ('Leksika','So''z boyligi, ma''no',2,2,'📖',25),
  ('Morfologiya','So''z turkumlari',2,3,'🧩',25),
  ('Sintaksis','Gap bo''laklari',3,4,'✍️',30),
  ('Imlo qoidalari','To''g''ri yozish',3,5,'📝',30),
  ('Nutq madaniyati','Uslub va bayon',4,6,'🎤',35)
) AS t(n,d,lvl,ord,i,xp) WHERE s.name='Ona tili';

INSERT INTO public.topics (subject_id, name, description, difficulty_level, order_index, icon, xp_reward)
SELECT s.id, t.n, t.d, t.lvl, t.ord, t.i, t.xp FROM public.subjects s,
(VALUES
  ('Qadimgi davr','Dastlabki sivilizatsiyalar',1,1,'🏺',20),
  ('O''rta asrlar','Temuriylar davri',2,2,'🏰',25),
  ('Yangi davr','XVIII-XIX asrlar',2,3,'📜',25),
  ('Mustamlaka davri','Chor Rossiya va Sovet davri',3,4,'⛓️',30),
  ('Mustaqillik','O''zbekiston 1991-hozirgi',3,5,'🇺🇿',30),
  ('Jahon tarixi','Muhim voqealar',4,6,'🌐',35)
) AS t(n,d,lvl,ord,i,xp) WHERE s.name='Tarix';

INSERT INTO public.topics (subject_id, name, description, difficulty_level, order_index, icon, xp_reward)
SELECT s.id, t.n, t.d, t.lvl, t.ord, t.i, t.xp FROM public.subjects s,
(VALUES
  ('Python asoslari','O''zgaruvchilar, tiplar',1,1,'🐍',20),
  ('Shartlar va sikllar','if, for, while',2,2,'🔀',25),
  ('Funksiyalar','def, parametrlar',2,3,'⚙️',25),
  ('OOP','Klass va obyekt',3,4,'🏗️',30),
  ('Algoritmlar','Saralash va qidiruv',4,5,'🧠',35),
  ('JavaScript','Web dasturlash asoslari',3,6,'📜',30)
) AS t(n,d,lvl,ord,i,xp) WHERE s.name='Dasturlash';

INSERT INTO public.topics (subject_id, name, description, difficulty_level, order_index, icon, xp_reward)
SELECT s.id, t.n, t.d, t.lvl, t.ord, t.i, t.xp FROM public.subjects s,
(VALUES
  ('Xavfsizlik asoslari','CIA triadasi',1,1,'🛡️',20),
  ('Shifrlash','Simmetrik va asimmetrik',2,2,'🔐',25),
  ('Tarmoq xavfsizligi','Firewall, VPN',3,3,'🌐',30),
  ('Ijtimoiy injeneriya','Fishing va zararli',2,4,'🎣',25),
  ('Penetration testing','Etik hakerlik',4,5,'🕵️',35),
  ('Malware','Virus, troyan, ransomware',3,6,'🦠',30)
) AS t(n,d,lvl,ord,i,xp) WHERE s.name='Kiberxavfsizlik';

INSERT INTO public.topics (subject_id, name, description, difficulty_level, order_index, icon, xp_reward)
SELECT s.id, t.n, t.d, t.lvl, t.ord, t.i, t.xp FROM public.subjects s,
(VALUES
  ('Terminal','Buyruqlar qatori',1,1,'⬛',20),
  ('Fayl tizimi','ls, cd, mkdir, rm',1,2,'📁',20),
  ('Huquqlar','chmod, chown',2,3,'🔑',25),
  ('Paketlar','apt, yum, dpkg',2,4,'📦',25),
  ('Bash scripting','Shell skriptlar',3,5,'📝',30),
  ('Tizim xizmatlari','systemd, cron',4,6,'⚙️',35)
) AS t(n,d,lvl,ord,i,xp) WHERE s.name='Linux asoslari';

INSERT INTO public.topics (subject_id, name, description, difficulty_level, order_index, icon, xp_reward)
SELECT s.id, t.n, t.d, t.lvl, t.ord, t.i, t.xp FROM public.subjects s,
(VALUES
  ('SQL asoslari','SELECT, WHERE, ORDER',1,1,'🗄️',20),
  ('JOIN amallari','INNER, LEFT, RIGHT JOIN',2,2,'🔗',25),
  ('Normalizatsiya','1NF, 2NF, 3NF',3,3,'📐',30),
  ('Indekslar','B-tree, hash index',3,4,'📇',30),
  ('Tranzaksiyalar','ACID, isolation',4,5,'🔒',35),
  ('NoSQL','MongoDB, Redis',3,6,'🌿',30)
) AS t(n,d,lvl,ord,i,xp) WHERE s.name='Ma''lumotlar bazasi';

INSERT INTO public.topics (subject_id, name, description, difficulty_level, order_index, icon, xp_reward)
SELECT s.id, t.n, t.d, t.lvl, t.ord, t.i, t.xp FROM public.subjects s,
(VALUES
  ('OSI modeli','7 qatlam',1,1,'📶',20),
  ('TCP/IP','Protokollar steki',2,2,'🌐',25),
  ('IP manzillar','IPv4, IPv6, subnet',2,3,'🔢',25),
  ('Routing','Routerlar va marshrutlash',3,4,'🛰️',30),
  ('DNS va HTTP','Domen nomlari, web',2,5,'🔗',25),
  ('Wireless','Wi-Fi, 5G',3,6,'📡',30)
) AS t(n,d,lvl,ord,i,xp) WHERE s.name='Tarmoq';
