CREATE OR REPLACE PROCEDURE delete_review(
    p_review_id INTEGER,
    p_member_id INTEGER
)
LANGUAGE plpgsql
AS $$
DECLARE
    v_owner_id INTEGER;
BEGIN
    SELECT member_id INTO v_owner_id FROM review WHERE id = p_review_id;

    IF NOT FOUND THEN
        RAISE EXCEPTION 'Review not found.';
    END IF;

    IF v_owner_id IS DISTINCT FROM p_member_id THEN
        RAISE EXCEPTION 'You can only delete your own reviews.';
    END IF;

    -- comments are removed by ON DELETE CASCADE on comment.review_id
    DELETE FROM review WHERE id = p_review_id;
END;
$$;
