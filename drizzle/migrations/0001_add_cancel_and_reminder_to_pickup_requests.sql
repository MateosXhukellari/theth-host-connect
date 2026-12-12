ALTER TABLE public.pickup_requests DROP CONSTRAINT IF EXISTS pickup_requests_status_check;
ALTER TABLE public.pickup_requests
  ADD CONSTRAINT pickup_requests_status_check CHECK (status IN ('waiting','confirmed','declined','cancelled'));
ALTER TABLE public.pickup_requests ADD COLUMN cancelled_at timestamptz;
ALTER TABLE public.pickup_requests ADD COLUMN reminded_at timestamptz;