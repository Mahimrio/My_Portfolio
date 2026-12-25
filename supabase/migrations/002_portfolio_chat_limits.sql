-- ============================================================================
-- Usage limits for the public "Ask my portfolio" chat (portfolio-chat function)
-- Run this in your Supabase SQL Editor before deploying the function.
-- ============================================================================

-- One row per visitor per hour, per visitor per day, and for the whole site per day.
-- Visitors are stored as a scrambled code that changes daily, never as an IP address.
CREATE TABLE IF NOT EXISTS public.chat_usage (
  bucket text NOT NULL,
  period_start timestamptz NOT NULL,
  questions int NOT NULL DEFAULT 0,
  PRIMARY KEY (bucket, period_start)
);

-- No policies on purpose: nobody can read or change this table from the website.
ALTER TABLE public.chat_usage ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public.chat_usage FROM PUBLIC, anon, authenticated;

-- Counts one question. Returns 'ok', or which limit was reached: 'visitor' or 'site'.
CREATE OR REPLACE FUNCTION public.use_chat_quota(
  p_visitor text,
  p_visitor_hourly int,
  p_visitor_daily int,
  p_site_daily int
)
RETURNS text
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
  this_hour timestamptz := date_trunc('hour', now());
  this_day timestamptz := date_trunc('day', now());
  hour_bucket text := 'hour:' || p_visitor;
  day_bucket text := 'day:' || p_visitor;
BEGIN
  -- One question at a time, so that many at once cannot slip past a limit.
  PERFORM pg_advisory_xact_lock(hashtext('portfolio-chat-quota'));

  DELETE FROM public.chat_usage WHERE period_start < now() - interval '2 days';

  IF COALESCE((SELECT questions FROM public.chat_usage
      WHERE bucket = 'site' AND period_start = this_day), 0) >= p_site_daily THEN
    RETURN 'site';
  END IF;

  IF COALESCE((SELECT questions FROM public.chat_usage
      WHERE bucket = hour_bucket AND period_start = this_hour), 0) >= p_visitor_hourly
    OR COALESCE((SELECT questions FROM public.chat_usage
      WHERE bucket = day_bucket AND period_start = this_day), 0) >= p_visitor_daily THEN
    RETURN 'visitor';
  END IF;

  INSERT INTO public.chat_usage AS usage (bucket, period_start, questions)
  VALUES ('site', this_day, 1), (hour_bucket, this_hour, 1), (day_bucket, this_day, 1)
  ON CONFLICT (bucket, period_start) DO UPDATE SET questions = usage.questions + 1;

  RETURN 'ok';
END;
$$;

-- Only the Edge Function may count questions.
REVOKE ALL ON FUNCTION public.use_chat_quota(text, int, int, int) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.use_chat_quota(text, int, int, int) TO service_role;
