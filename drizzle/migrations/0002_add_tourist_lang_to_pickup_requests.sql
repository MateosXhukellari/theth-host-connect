ALTER TABLE public.pickup_requests
  ADD COLUMN tourist_lang text NOT NULL DEFAULT 'en'
  CONSTRAINT pickup_requests_tourist_lang_check CHECK (tourist_lang IN ('en','de','it','fr','pl','cs','he'));
COMMENT ON COLUMN public.pickup_requests.request_en IS 'Meaning of request_sq in the tourist''s language (tourist_lang); English only for older rows.';
COMMENT ON COLUMN public.pickup_requests.reply_en IS 'Host reply translated into the tourist''s language (tourist_lang).';
COMMENT ON COLUMN public.pickup_requests.meeting_point IS 'Meeting point in the tourist''s language (tourist_lang).';
COMMENT ON COLUMN public.pickup_requests.vehicle IS 'Vehicle in the tourist''s language (tourist_lang).';