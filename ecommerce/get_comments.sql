CREATE OR REPLACE FUNCTION get_comments(p_review_id INTEGER)
RETURNS TABLE (
    comment_id        INTEGER,
    parent_comment_id INTEGER,
    member_id         INTEGER,
    member_username   VARCHAR,
    comment_text      TEXT,
    created_at        TIMESTAMP,
    depth             INTEGER
)
LANGUAGE plpgsql
AS $$
BEGIN
    IF NOT EXISTS (SELECT 1 FROM review r WHERE r.id = p_review_id) THEN
        RAISE EXCEPTION 'Review not found.';
    END IF;

    RETURN QUERY
    WITH RECURSIVE tree AS (
        -- start: top-level comments
        SELECT c.id, c.parent_comment_id, c.member_id, c.comment_text, c.created_at,
               0 AS depth, ARRAY[c.id] AS path
        FROM comment c
        WHERE c.review_id = p_review_id AND c.parent_comment_id IS NULL

        UNION ALL

        -- repeat: replies to the rows found in the previous step
        SELECT c.id, c.parent_comment_id, c.member_id, c.comment_text, c.created_at,
               t.depth + 1, t.path || c.id
        FROM comment c
        JOIN tree t ON c.parent_comment_id = t.id
    )
    SELECT t.id, t.parent_comment_id, t.member_id, m.username,
           t.comment_text, t.created_at, t.depth
    FROM tree t
    JOIN member m ON m.id = t.member_id
    ORDER BY t.path;   -- each reply sits directly under its parent
END;
$$;
