DROP TABLE IF EXISTS public.comment;
DROP TABLE IF EXISTS public.review;

CREATE TABLE public.review (
    id          SERIAL PRIMARY KEY,
    member_id   INTEGER NOT NULL REFERENCES public.member(id),
    product_id  INTEGER NOT NULL REFERENCES public.product(id),
    rating      SMALLINT NOT NULL CHECK (rating BETWEEN 1 AND 5),
    review_text TEXT,
    created_at  TIMESTAMP NOT NULL DEFAULT NOW(),
    updated_at  TIMESTAMP NOT NULL DEFAULT NOW(),
    CONSTRAINT uq_review_member_product UNIQUE (member_id, product_id)
);

CREATE TABLE public.comment (
    id                SERIAL PRIMARY KEY,
    review_id         INTEGER NOT NULL REFERENCES public.review(id) ON DELETE CASCADE,
    member_id         INTEGER NOT NULL REFERENCES public.member(id),
    parent_comment_id INTEGER,              -- NULL = top-level comment
    comment_text      TEXT NOT NULL CHECK (BTRIM(comment_text) <> ''),
    created_at        TIMESTAMP NOT NULL DEFAULT NOW(),
    CONSTRAINT uq_comment_id_review UNIQUE (id, review_id),
    CONSTRAINT fk_comment_parent FOREIGN KEY (parent_comment_id, review_id)
        REFERENCES public.comment (id, review_id) ON DELETE CASCADE
);
