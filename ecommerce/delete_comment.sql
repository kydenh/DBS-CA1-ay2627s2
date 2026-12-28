CREATE OR REPLACE PROCEDURE delete_comment(
    p_comment_id INTEGER,
    p_member_id  INTEGER
)
LANGUAGE plpgsql
AS $$
DECLARE
    v_owner_id INTEGER;
BEGIN
    SELECT member_id INTO v_owner_id FROM comment WHERE id = p_comment_id;

    IF NOT FOUND THEN
        RAISE EXCEPTION 'Comment not found.';
    END IF;

    IF v_owner_id IS DISTINCT FROM p_member_id THEN
        RAISE EXCEPTION 'You can only delete your own comments.';
    END IF;

    -- replies are removed by ON DELETE CASCADE on fk_comment_parent
    DELETE FROM comment WHERE id = p_comment_id;
END;
$$;
