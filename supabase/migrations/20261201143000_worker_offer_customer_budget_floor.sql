-- Align technician counter-offers with the customer's actual budget.
-- The customer budget is the floor; do not impose a separate 5,000 IQD minimum.

CREATE OR REPLACE FUNCTION public.submit_worker_service_offer(_request_id uuid, _price integer, _message text DEFAULT NULL::text)
RETURNS uuid
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'pg_catalog', 'public'
AS $function$
DECLARE r public.service_requests%ROWTYPE; wp public.worker_profiles%ROWTYPE; v_offer uuid;
BEGIN
  IF auth.uid() IS NULL OR NOT public.has_role(auth.uid(),'worker') THEN RAISE EXCEPTION 'worker_role_required'; END IF;
  IF _price IS NULL OR _price < 0 OR _price > 500000 THEN RAISE EXCEPTION 'invalid_offer_price'; END IF;
  IF EXISTS(SELECT 1 FROM public.user_blocks b WHERE b.user_id=auth.uid() AND (b.expires_at IS NULL OR b.expires_at>now())) THEN RAISE EXCEPTION 'user_blocked'; END IF;

  SELECT * INTO r FROM public.service_requests WHERE id=_request_id FOR UPDATE;
  IF NOT FOUND OR r.type::text<>'service' OR r.pricing_mode<>'negotiable'
    OR r.status::text NOT IN ('pending','searching') OR r.provider_id IS NOT NULL THEN RAISE EXCEPTION 'service_offer_unavailable'; END IF;
  IF r.customer_id=auth.uid() THEN RAISE EXCEPTION 'cannot_offer_on_own_request'; END IF;
  IF _price < GREATEST(COALESCE(r.customer_price, r.customer_payable, r.price_estimate, 0), 0) THEN
    RAISE EXCEPTION 'invalid_offer_price';
  END IF;

  SELECT * INTO wp FROM public.worker_profiles
  WHERE user_id=auth.uid() AND status='approved' AND available=true
    AND (suspended_until IS NULL OR suspended_until<=now())
    AND (r.level_required IS NULL OR level=r.level_required)
    AND EXISTS(SELECT 1 FROM public.worker_services ws WHERE ws.worker_id=auth.uid() AND ws.service_id=r.service_id)
  FOR UPDATE;
  IF NOT FOUND THEN RAISE EXCEPTION 'worker_not_eligible'; END IF;
  IF coalesce(wp.team_size,1)<greatest(coalesce(r.workers_count,1),1) THEN
    RAISE EXCEPTION 'worker_team_capacity_insufficient';
  END IF;
  IF EXISTS(SELECT 1 FROM public.service_requests sr WHERE sr.provider_id=auth.uid() AND sr.provider_role='worker' AND sr.status IN ('pending','searching','accepted','in_progress'))
    OR EXISTS(SELECT 1 FROM public.service_request_providers srp JOIN public.service_requests sr ON sr.id=srp.request_id
      WHERE srp.provider_id=auth.uid() AND sr.status IN ('pending','searching','accepted','in_progress')) THEN
    RAISE EXCEPTION 'provider_has_active_request';
  END IF;

  UPDATE public.request_offers
  SET proposed_price=_price,offer_message=NULLIF(LEFT(TRIM(COALESCE(_message,'')),500),''),
    status='pending',sent_at=now(),expires_at=now()+interval '24 hours',responded_at=NULL
  WHERE request_id=_request_id AND provider_id=auth.uid() AND provider_role='worker'
    AND status IN ('pending','rejected','expired')
  RETURNING id INTO v_offer;
  IF v_offer IS NULL THEN RAISE EXCEPTION 'request_offer_expired'; END IF;

  INSERT INTO public.notifications(user_id,type,title,body,link,data)
  VALUES(r.customer_id,'worker_service_price_offer','عرض سعر لخدمتك',
    'أرسل الفني عرضاً بقيمة '||_price::text||' دينار.','/request/'||r.id::text,
    jsonb_build_object('request_id',r.id,'offer_id',v_offer,'price_iqd',_price,'provider_role','worker'));
  RETURN v_offer;
END;
$function$;

REVOKE ALL ON FUNCTION public.submit_worker_service_offer(uuid, integer, text) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.submit_worker_service_offer(uuid, integer, text) TO authenticated;
