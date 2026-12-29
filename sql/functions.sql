-- File with lookup and submit functions

-- =====================================================================
-- 1. LOOKUP HOUSEHOLD
-- =====================================================================
CREATE OR REPLACE FUNCTION public.lookup_household(p_invite_code TEXT)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
DECLARE
    v_clean_code TEXT;
    v_household  RECORD;
    v_guests     JSONB;
BEGIN
    -- Normalize input: trim spaces and uppercase
    v_clean_code := UPPER(TRIM(COALESCE(p_invite_code, '')));

    IF v_clean_code = '' THEN
        RETURN NULL;
    END IF;

    -- Find the matching household
    SELECT household_id, household_name
    INTO v_household
    FROM public.households
    WHERE UPPER(invite_code) = v_clean_code;

    -- Return NULL cleanly if no invite code matches
    IF NOT FOUND THEN
        RETURN NULL;
    END IF;

    -- Build a JSON array of all guests in this household
    SELECT COALESCE(
        jsonb_agg(
            jsonb_build_object(
                'guest_id', g.guest_id,
                'first_name', g.first_name,
                'last_name', g.last_name,
                'rsvp_status', g.rsvp_status,
                'meal_choice', g.meal_choice,
                'dietary_notes', g.dietary_notes,
                'allows_plus_one', g.allows_plus_one,
                'is_plus_one', g.is_plus_one,
                'plus_one_of_guest_id', g.plus_one_of_guest_id,
                'updated_at', g.updated_at
            )
            ORDER BY g.is_plus_one ASC, g.guest_id ASC
        ),
        '[]'::JSONB
    )
    INTO v_guests
    FROM public.guests g
    WHERE g.household_id = v_household.household_id;

    -- Return household info + guests array as a single JSON object
    RETURN jsonb_build_object(
        'household_id', v_household.household_id,
        'household_name', v_household.household_name,
        'guests', v_guests
    );
END;
$$;


-- =====================================================================
-- 2. SUBMIT RSVP
-- =====================================================================
CREATE OR REPLACE FUNCTION public.submit_rsvp(
    p_invite_code TEXT,
    p_responses   JSONB
)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
DECLARE
    v_clean_code     TEXT;
    v_household_id   VARCHAR(50);
    v_item           JSONB;
    v_is_plus_one    BOOLEAN;
    v_guest_id       VARCHAR(50);
    v_host_id        VARCHAR(50);
    v_plus_one_id    VARCHAR(50);
    v_first_name     VARCHAR(50);
    v_last_name      VARCHAR(50);
    v_status         VARCHAR(50);
    v_meal           VARCHAR(50);
    v_notes          TEXT;
    v_host_status    VARCHAR(50);
BEGIN
    -- Verify invite code and get household_id
    v_clean_code := UPPER(TRIM(COALESCE(p_invite_code, '')));

    SELECT household_id
    INTO v_household_id
    FROM public.households
    WHERE UPPER(invite_code) = v_clean_code;

    IF NOT FOUND THEN
        RAISE EXCEPTION 'Invalid invite code.';
    END IF;

    -- Ensure p_responses is a JSON array
    IF p_responses IS NULL OR jsonb_typeof(p_responses) <> 'array' THEN
        RAISE EXCEPTION 'Responses must be a JSON array.';
    END IF;

    -- Process each submitted guest entry
    FOR v_item IN
        SELECT * FROM jsonb_array_elements(p_responses)
    LOOP
        v_is_plus_one := COALESCE((v_item ->> 'is_plus_one')::BOOLEAN, FALSE);
        v_status      := TRIM(COALESCE(v_item ->> 'rsvp_status', ''));
        v_meal        := NULLIF(TRIM(COALESCE(v_item ->> 'meal_choice', '')), '');
        v_notes       := NULLIF(TRIM(COALESCE(v_item ->> 'dietary_notes', '')), '');

        -- Clear meal and notes unless the guest is Attending
        IF v_status <> 'Attending' THEN
            v_meal  := NULL;
            v_notes := NULL;
        END IF;

        IF NOT v_is_plus_one THEN
            -- ----------------------------
            -- PRIMARY GUEST UPDATE
            -- ----------------------------
            v_guest_id := TRIM(COALESCE(v_item ->> 'guest_id', ''));

            UPDATE public.guests
            SET rsvp_status   = v_status,
                meal_choice   = v_meal,
                dietary_notes = v_notes,
                updated_at    = now()
            WHERE guest_id     = v_guest_id
              AND household_id = v_household_id
              AND is_plus_one  = FALSE;

            IF NOT FOUND THEN
                RAISE EXCEPTION 'Primary guest % not found in this household.', v_guest_id;
            END IF;

            -- If the primary guest declined, automatically decline their plus-one (if one exists)
            IF v_status = 'Declined' THEN
                UPDATE public.guests
                SET rsvp_status   = 'Declined',
                    meal_choice   = NULL,
                    dietary_notes = NULL,
                    updated_at    = now()
                WHERE plus_one_of_guest_id = v_guest_id
                  AND household_id         = v_household_id;
            END IF;

        ELSE
            -- ----------------------------
            -- PLUS-ONE INSERT OR UPDATE
            -- ----------------------------
            v_host_id    := TRIM(COALESCE(v_item ->> 'plus_one_of_guest_id', ''));
            v_first_name := TRIM(COALESCE(v_item ->> 'first_name', ''));
            v_last_name  := TRIM(COALESCE(v_item ->> 'last_name', ''));

            -- Verify the host belongs to this household and is allowed a plus-one
            SELECT rsvp_status
            INTO v_host_status
            FROM public.guests
            WHERE guest_id        = v_host_id
              AND household_id    = v_household_id
              AND allows_plus_one = TRUE;

            IF NOT FOUND THEN
                RAISE EXCEPTION 'Guest % is not permitted a plus-one in this household.', v_host_id;
            END IF;

            -- Enforce valid names
            IF v_first_name = '' OR v_last_name = '' THEN
                RAISE EXCEPTION 'Plus-one first and last name are required.';
            END IF;

            -- Keep plus-one declined if their host is declined
            IF v_host_status = 'Declined' THEN
                v_status := 'Declined';
                v_meal   := NULL;
                v_notes  := NULL;
            END IF;

            -- Build deterministic ID (e.g., G-301 -> G-301-P1)
            v_plus_one_id := v_host_id || '-P1';

            INSERT INTO public.guests (
                guest_id,
                household_id,
                first_name,
                last_name,
                rsvp_status,
                meal_choice,
                dietary_notes,
                updated_at,
                allows_plus_one,
                is_plus_one,
                plus_one_of_guest_id
            )
            VALUES (
                v_plus_one_id,
                v_household_id,
                v_first_name,
                v_last_name,
                v_status,
                v_meal,
                v_notes,
                now(),
                FALSE,
                TRUE,
                v_host_id
            )
            ON CONFLICT (plus_one_of_guest_id) DO UPDATE
            SET first_name    = EXCLUDED.first_name,
                last_name     = EXCLUDED.last_name,
                rsvp_status   = EXCLUDED.rsvp_status,
                meal_choice   = EXCLUDED.meal_choice,
                dietary_notes = EXCLUDED.dietary_notes,
                updated_at    = now();
        END IF;
    END LOOP;

    -- Return the freshly updated household record
    RETURN public.lookup_household(v_clean_code);
END;
$$;


-- =====================================================================
-- 3. PERMISSIONS
-- =====================================================================
REVOKE EXECUTE ON FUNCTION public.lookup_household(TEXT) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.lookup_household(TEXT) TO anon;

REVOKE EXECUTE ON FUNCTION public.submit_rsvp(TEXT, JSONB) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.submit_rsvp(TEXT, JSONB) TO anon;