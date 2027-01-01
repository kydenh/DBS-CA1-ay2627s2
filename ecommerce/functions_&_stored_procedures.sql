-- ST0525 CA1: all stored procedures and functions
-- Run CreateReviewCommentTables.sql first, then this file.


-- ===== create_review =====

CREATE OR REPLACE PROCEDURE create_review(
    p_member_id   INTEGER,
    p_product_id  INTEGER,
    p_rating      INTEGER,
    p_review_text TEXT
)
LANGUAGE plpgsql
AS $$
BEGIN
    IF p_rating IS NULL OR p_rating NOT BETWEEN 1 AND 5 THEN
        RAISE EXCEPTION 'Rating must be between 1 and 5.';
    END IF;

    IF NOT EXISTS (SELECT 1 FROM product WHERE id = p_product_id) THEN
        RAISE EXCEPTION 'Product not found.';
    END IF;

    IF NOT EXISTS (
        SELECT 1
        FROM sale_order so
        JOIN sale_order_item soi ON soi.sale_order_id = so.id
        WHERE so.member_id = p_member_id
          AND soi.product_id = p_product_id
          AND so.status = 'COMPLETED'
    ) THEN
        RAISE EXCEPTION 'You can only review products from your completed orders.';
    END IF;

    IF EXISTS (SELECT 1 FROM review
               WHERE member_id = p_member_id AND product_id = p_product_id) THEN
        RAISE EXCEPTION 'You have already reviewed this product.';
    END IF;

    INSERT INTO review (member_id, product_id, rating, review_text)
    VALUES (p_member_id, p_product_id, p_rating, p_review_text);
END;
$$;



-- ===== update_review =====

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



-- ===== delete_review =====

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



-- ===== get_reviews =====

CREATE OR REPLACE FUNCTION get_reviews(p_member_id INTEGER)
RETURNS TABLE (
    review_id    INTEGER,
    product_id   INTEGER,
    product_name VARCHAR,
    rating       SMALLINT,
    review_text  TEXT,
    updated_at   TIMESTAMP
)
LANGUAGE plpgsql
AS $$
BEGIN
    IF NOT EXISTS (SELECT 1 FROM member m WHERE m.id = p_member_id) THEN
        RAISE EXCEPTION 'Member not found.';
    END IF;

    RETURN QUERY
    SELECT r.id, p.id, p.name, r.rating, r.review_text, r.updated_at
    FROM review r
    JOIN product p ON p.id = r.product_id
    WHERE r.member_id = p_member_id
    ORDER BY r.updated_at DESC, r.id DESC;
END;
$$;



-- ===== create_comment =====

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



-- ===== get_comments =====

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



-- ===== delete_comment =====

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



-- ===== get_sale_order_summary =====

DROP FUNCTION IF EXISTS get_sale_order_summary;

-- p_group_by : 'none' (one row per order item), 'product', 'product_type', 'member',
--              'gender', 'age_group', 'month', 'status', 'overall' (one total row)
-- p_sort_by  : 'order_date', 'total_amount', 'total_orders', 'total_quantity',
--              'customer_name', 'status'
-- Any filter left as NULL is ignored.
CREATE FUNCTION get_sale_order_summary(
    p_group_by     TEXT    DEFAULT 'none',
    p_sort_by      TEXT    DEFAULT 'order_date',
    p_start_date   DATE    DEFAULT NULL,
    p_end_date     DATE    DEFAULT NULL,
    p_product_type TEXT    DEFAULT NULL,
    p_gender       TEXT    DEFAULT NULL,
    p_status       TEXT    DEFAULT NULL,
    p_min_age      INTEGER DEFAULT NULL,
    p_max_age      INTEGER DEFAULT NULL
)
RETURNS TABLE (
    group_label     TEXT,       -- filled when grouping
    order_id        INTEGER,    -- order_id to status: filled only for 'none'
    customer_name   TEXT,
    gender          TEXT,
    product_name    TEXT,
    product_type    TEXT,
    unit_price      NUMERIC,
    status          TEXT,
    order_datetime  TIMESTAMP,  -- the latest order in the group
    total_orders    INTEGER,
    total_customers INTEGER,
    total_quantity  NUMERIC,
    total_amount    NUMERIC,
    avg_order_value NUMERIC
)
LANGUAGE plpgsql
AS $$
BEGIN
    -- 1. Validation
    IF p_group_by IS NULL OR p_group_by NOT IN ('none', 'product', 'product_type', 'member',
        'gender', 'age_group', 'month', 'status', 'overall') THEN
        RAISE EXCEPTION 'Invalid group by option.';
    END IF;

    IF p_sort_by IS NULL OR p_sort_by NOT IN ('order_date', 'total_amount', 'total_orders',
        'total_quantity', 'customer_name', 'status') THEN
        RAISE EXCEPTION 'Invalid sort option.';
    END IF;

    IF p_start_date > p_end_date THEN
        RAISE EXCEPTION 'Start date cannot be after end date.';
    END IF;

    IF p_min_age < 0 OR p_max_age < 0 OR p_min_age > p_max_age THEN
        RAISE EXCEPTION 'Invalid age range.';
    END IF;

    IF p_gender NOT IN ('M', 'F') THEN
        RAISE EXCEPTION 'Invalid gender.';
    END IF;

    IF p_status NOT IN ('COMPLETED', 'PACKING', 'CANCELLED') THEN
        RAISE EXCEPTION 'Invalid order status.';
    END IF;

    RETURN QUERY
    -- 2. Join the four tables, one row per order item
    WITH joined AS (
        SELECT soi.id AS item_id, so.id AS sale_order_id, so.order_datetime AS ordered_at,
               so.status::TEXT AS order_status,
               m.id AS member_id, m.username::TEXT AS username, m.gender::TEXT AS sex,
               p.id AS product_id, p.name::TEXT AS prod_name, p.product_type::TEXT AS prod_type,
               p.unit_price AS price, soi.quantity AS qty,
               -- age when the order was placed
               EXTRACT(YEAR FROM AGE(so.order_datetime, m.dob))::INTEGER AS age
        FROM sale_order so
        JOIN member m           ON m.id = so.member_id
        JOIN sale_order_item soi ON soi.sale_order_id = so.id
        JOIN product p          ON p.id = soi.product_id
    ),
    -- 3. Filter, and work out which group each row belongs to
    filtered AS (
        SELECT j.*,
               CASE p_group_by
                   WHEN 'product'      THEN j.prod_name
                   WHEN 'product_type' THEN j.prod_type
                   WHEN 'member'       THEN j.username
                   WHEN 'gender'       THEN CASE j.sex WHEN 'M' THEN 'Male' ELSE 'Female' END
                   WHEN 'age_group'    THEN CASE
                                                WHEN j.age < 25 THEN 'Under 25'
                                                WHEN j.age < 35 THEN '25-34'
                                                WHEN j.age < 45 THEN '35-44'
                                                ELSE '45 and above'
                                            END
                   WHEN 'month'        THEN TO_CHAR(j.ordered_at, 'YYYY-MM')
                   WHEN 'status'       THEN j.order_status
                   WHEN 'overall'      THEN 'Overall'
               END AS label,
               -- a different key per item keeps every row separate for 'none';
               -- the product key separates products that share a name
               CASE p_group_by
                   WHEN 'none'    THEN j.item_id
                   WHEN 'product' THEN j.product_id
               END AS group_key
        FROM joined j
        WHERE (p_start_date   IS NULL OR j.ordered_at >= p_start_date)
          AND (p_end_date     IS NULL OR j.ordered_at <  p_end_date + 1)  -- includes the end date
          AND (p_product_type IS NULL OR j.prod_type    = p_product_type)
          AND (p_gender       IS NULL OR j.sex          = p_gender)
          AND (p_status       IS NULL OR j.order_status = p_status)
          AND (p_min_age      IS NULL OR j.age >= p_min_age)
          AND (p_max_age      IS NULL OR j.age <= p_max_age)
    ),
    -- 4. Group and aggregate
    grouped AS (
        SELECT f.label,
               CASE WHEN p_group_by = 'none' THEN MIN(f.sale_order_id) END AS sale_order_id,
               CASE WHEN p_group_by = 'none' THEN MIN(f.username)      END AS username,
               CASE WHEN p_group_by = 'none' THEN MIN(f.sex)           END AS sex,
               CASE WHEN p_group_by = 'none' THEN MIN(f.prod_name)     END AS prod_name,
               CASE WHEN p_group_by = 'none' THEN MIN(f.prod_type)     END AS prod_type,
               CASE WHEN p_group_by = 'none' THEN MIN(f.price)         END AS price,
               CASE WHEN p_group_by = 'none' THEN MIN(f.order_status)  END AS order_status,
               MAX(f.ordered_at)                       AS latest_order,
               COUNT(DISTINCT f.sale_order_id)::INTEGER AS orders,
               COUNT(DISTINCT f.member_id)::INTEGER     AS customers,
               SUM(f.qty)                              AS qty,
               SUM(f.qty * f.price)                    AS amount,
               ROUND(SUM(f.qty * f.price) / COUNT(DISTINCT f.sale_order_id), 2) AS avg_value
        FROM filtered f
        GROUP BY f.label, f.group_key
    )
    -- 5. Sort: only the CASE matching p_sort_by has values, the others are all NULL
    SELECT g.label, g.sale_order_id, g.username, g.sex, g.prod_name, g.prod_type, g.price,
           g.order_status, g.latest_order, g.orders, g.customers, g.qty, g.amount, g.avg_value
    FROM grouped g
    ORDER BY
        CASE WHEN p_sort_by = 'total_amount'   THEN g.amount END DESC,
        CASE WHEN p_sort_by = 'total_orders'   THEN g.orders END DESC,
        CASE WHEN p_sort_by = 'total_quantity' THEN g.qty    END DESC,
        CASE WHEN p_sort_by = 'customer_name'  THEN COALESCE(g.username, g.label)     END,
        CASE WHEN p_sort_by = 'status'         THEN COALESCE(g.order_status, g.label) END,
        g.latest_order DESC, g.sale_order_id DESC, g.label, g.prod_name;
END;
$$;

