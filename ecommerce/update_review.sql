CREATE OR REPLACE PROCEDURE update_review(
    p_review_id   INTEGER,
    p_member_id   INTEGER,
    p_rating      INTEGER,
    p_review_text TEXT
)
LANGUAGE plpgsql
AS $$
DECLARE
    v_owner_id INTEGER;
BEGIN
    IF p_rating IS NULL OR p_rating NOT BETWEEN 1 AND 5 THEN
        RAISE EXCEPTION 'Rating must be between 1 and 5.';
    END IF;

    SELECT member_id INTO v_owner_id FROM review WHERE id = p_review_id;

    IF NOT FOUND THEN
        RAISE EXCEPTION 'Review not found.';
    END IF;

    IF v_owner_id IS DISTINCT FROM p_member_id THEN
        RAISE EXCEPTION 'You can only update your own reviews.';
    END IF;

    UPDATE review
    SET rating      = p_rating,
        review_text = p_review_text,
        updated_at  = NOW()
    WHERE id = p_review_id;
END;
$$;
