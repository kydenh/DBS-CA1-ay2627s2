CREATE OR REPLACE PROCEDURE create_comment(
    p_review_id         INTEGER,
    p_member_id         INTEGER,
    p_comment_text      TEXT,
    p_parent_comment_id INTEGER DEFAULT NULL   -- NULL = top-level comment
)
LANGUAGE plpgsql
AS $$
DECLARE
    v_author_id        INTEGER;
    v_parent_member_id INTEGER;
BEGIN
    IF p_comment_text IS NULL OR BTRIM(p_comment_text) = '' THEN
        RAISE EXCEPTION 'Comment cannot be empty.';
    END IF;

    SELECT member_id INTO v_author_id FROM review WHERE id = p_review_id;

    IF NOT FOUND THEN
        RAISE EXCEPTION 'Review not found.';
    END IF;

    IF p_parent_comment_id IS NULL THEN
        IF p_member_id = v_author_id THEN
            RAISE EXCEPTION 'You cannot start a comment on your own review.';
        END IF;
    ELSE
        SELECT member_id INTO v_parent_member_id
        FROM comment
        WHERE id = p_parent_comment_id AND review_id = p_review_id;

        IF NOT FOUND THEN
            RAISE EXCEPTION 'The comment you are replying to was not found on this review.';
        END IF;

        -- the review author may only reply to other members' comments
        IF p_member_id = v_author_id AND v_parent_member_id = v_author_id THEN
            RAISE EXCEPTION 'You can only reply to other members on your own review.';
        END IF;
    END IF;

    INSERT INTO comment (review_id, member_id, parent_comment_id, comment_text)
    VALUES (p_review_id, p_member_id, p_parent_comment_id, BTRIM(p_comment_text));
END;
$$;
