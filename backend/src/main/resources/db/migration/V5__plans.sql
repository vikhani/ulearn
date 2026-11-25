CREATE TABLE goals (
    id             UUID PRIMARY KEY,
    course_id      UUID        NOT NULL REFERENCES courses (id) ON DELETE CASCADE,
    target_type    TEXT        NOT NULL,
    target_date    DATE,
    target_percent INTEGER,
    created_at     TIMESTAMPTZ NOT NULL,
    updated_at     TIMESTAMPTZ NOT NULL,
    CONSTRAINT goals_course_unique UNIQUE (course_id)
);

CREATE TABLE study_plans (
    id                UUID PRIMARY KEY,
    course_id         UUID        NOT NULL REFERENCES courses (id) ON DELETE CASCADE,
    target_date       DATE        NOT NULL,
    weekly_commitment INTEGER     NOT NULL,
    start_date        DATE        NOT NULL,
    created_at        TIMESTAMPTZ NOT NULL,
    updated_at        TIMESTAMPTZ NOT NULL,
    CONSTRAINT study_plans_course_unique UNIQUE (course_id)
);
