CREATE TABLE public.guesthouses (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name text NOT NULL,
  host_name text NOT NULL,
  distance_km numeric(4,1) NOT NULL,
  walking_minutes integer NOT NULL,
  walking_hint text NOT NULL,
  sort_order integer NOT NULL DEFAULT 0,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE public.pickup_requests (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  guesthouse_id uuid NOT NULL REFERENCES public.guesthouses(id) ON DELETE CASCADE,
  arrival_point text NOT NULL,
  arrival_at timestamp NOT NULL,
  people integer NOT NULL CHECK (people BETWEEN 1 AND 20),
  luggage text NOT NULL CHECK (luggage IN ('small','large')),
  note text NOT NULL DEFAULT '',
  request_sq text NOT NULL,
  request_en text NOT NULL,
  status text NOT NULL DEFAULT 'waiting' CHECK (status IN ('waiting','confirmed','declined')),
  reply_option text CHECK (reply_option IN ('host','driver','neighbour','cannot')),
  meeting_point text,
  pickup_time text,
  vehicle text,
  price_lek integer CHECK (price_lek IS NULL OR price_lek >= 0),
  reply_sq text,
  reply_en text,
  replied_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX pickup_requests_guesthouse_id_idx ON public.pickup_requests (guesthouse_id);
CREATE INDEX pickup_requests_created_at_idx ON public.pickup_requests (created_at DESC);

GRANT SELECT ON public.guesthouses, public.pickup_requests TO anon, authenticated;
GRANT ALL ON public.guesthouses, public.pickup_requests TO service_role;

ALTER TABLE public.guesthouses ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.pickup_requests ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Anyone can read guesthouses" ON public.guesthouses FOR SELECT TO anon, authenticated USING (true);
CREATE POLICY "Anyone can read pickup requests" ON public.pickup_requests FOR SELECT TO anon, authenticated USING (true);

ALTER PUBLICATION supabase_realtime ADD TABLE public.pickup_requests;

INSERT INTO public.guesthouses (id, name, host_name, distance_km, walking_minutes, walking_hint, sort_order) VALUES
  ('a0000000-0000-4000-8000-000000000001', 'Bujtina Guri i Bardhë', 'Marta', 2.0, 30, 'Follow the main village road north past the church, then keep to the track along the river.', 1),
  ('a0000000-0000-4000-8000-000000000002', 'Bujtina Lugina', 'Pjetër', 3.5, 50, 'Take the valley road south from the bus stop and stay on the wide gravel track; do not cross the river.', 2),
  ('a0000000-0000-4000-8000-000000000003', 'Bujtina Shkurta', 'Dila', 4.5, 70, 'Walk south along the valley road, then take the signed path uphill to the left after the small bridge.', 3),
  ('a0000000-0000-4000-8000-000000000004', 'Bujtina Nderlysaj', 'Gjon', 6.0, 95, 'Follow the valley road south towards Nderlysaj. It is a long, mostly flat gravel road with little shade.', 4),
  ('a0000000-0000-4000-8000-000000000005', 'Bujtina Ura e Gurit', 'Lule', 8.0, 125, 'Follow the valley road south past Nderlysaj to the old stone bridge. Not advised after dark or with large luggage.', 5);