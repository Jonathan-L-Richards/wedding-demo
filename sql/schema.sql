CREATE TABLE households (
    household_id   VARCHAR(50) PRIMARY KEY,
    household_name VARCHAR(50) UNIQUE NOT NULL,
    invite_code    VARCHAR(50) UNIQUE NOT NULL
);

CREATE TABLE guests (
    guest_id             VARCHAR(50) PRIMARY KEY,
    household_id         VARCHAR(50) NOT NULL REFERENCES households(household_id) ON DELETE CASCADE,
    first_name           VARCHAR(50) NOT NULL,
    last_name            VARCHAR(50) NOT NULL,
    rsvp_status          VARCHAR(50) NOT NULL DEFAULT 'Pending' CHECK (rsvp_status IN ('Pending', 'Attending', 'Declined')),
    meal_choice          VARCHAR(50) CHECK (meal_choice IN ('Chicken', 'Fish', 'No Preference')),
    dietary_notes        TEXT,
    updated_at           TIMESTAMPTZ NOT NULL DEFAULT now(),
    allows_plus_one      BOOLEAN NOT NULL DEFAULT FALSE,
    is_plus_one          BOOLEAN NOT NULL DEFAULT FALSE,
    plus_one_of_guest_id VARCHAR(50) UNIQUE REFERENCES guests(guest_id) ON DELETE SET NULL,

    CHECK (NOT (is_plus_one AND allows_plus_one)),
    CHECK (plus_one_of_guest_id IS NULL OR is_plus_one = TRUE),
    CHECK (plus_one_of_guest_id IS DISTINCT FROM guest_id)
);