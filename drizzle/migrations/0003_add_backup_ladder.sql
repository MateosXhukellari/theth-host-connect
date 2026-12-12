ALTER TABLE public.guesthouses
  ADD COLUMN backup_guesthouse_id uuid REFERENCES public.guesthouses(id);
CREATE INDEX guesthouses_backup_guesthouse_id_idx ON public.guesthouses (backup_guesthouse_id);

UPDATE public.guesthouses g
SET backup_guesthouse_id = COALESCE(p.next_id, p.prev_id)
FROM (
  SELECT id,
         lead(id) OVER (ORDER BY sort_order, name) AS next_id,
         lag(id) OVER (ORDER BY sort_order, name) AS prev_id
  FROM public.guesthouses
) p
WHERE p.id = g.id;

CREATE TABLE public.licensed_drivers (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name text NOT NULL,
  vehicle text NOT NULL,
  price_lek integer NOT NULL CHECK (price_lek >= 0),
  sort_order integer NOT NULL DEFAULT 0,
  created_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT ON public.licensed_drivers TO anon, authenticated;
GRANT ALL ON public.licensed_drivers TO service_role;
ALTER TABLE public.licensed_drivers ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Anyone can read licensed drivers" ON public.licensed_drivers
  FOR SELECT TO anon, authenticated USING (true);
INSERT INTO public.licensed_drivers (name, vehicle, price_lek) VALUES ('Agron', 'Furgon', 2000);

ALTER TABLE public.pickup_requests
  ADD COLUMN tier integer NOT NULL DEFAULT 1 CHECK (tier BETWEEN 1 AND 3),
  ADD COLUMN tier_history jsonb NOT NULL DEFAULT '[]'::jsonb;

ALTER TABLE public.pickup_requests DROP CONSTRAINT IF EXISTS pickup_requests_status_check;
ALTER TABLE public.pickup_requests
  ADD CONSTRAINT pickup_requests_status_check
  CHECK (status IN ('waiting','confirmed','declined','cancelled','unconfirmed'));

COMMENT ON COLUMN public.pickup_requests.tier IS 'Ladder step now responsible: 1 own host, 2 backup guesthouse, 3 licensed driver';
COMMENT ON COLUMN public.pickup_requests.tier_history IS 'Array of {tier, role, who, event, option?, note?, note_sq?, at}';