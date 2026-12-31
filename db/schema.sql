-- Reconstructed visible tables; non-destructive initialization.
create table if not exists "visits" (
    uuid uuid primary key default gen_random_uuid(),
    created_at timestamp default current_timestamp not null,
    updated_at timestamp default current_timestamp not null,
    deleted_at timestamp,
    username varchar not null
);

create table if not exists "role" (
    uuid uuid primary key default gen_random_uuid(),
    created_at timestamp default current_timestamp not null,
    updated_at timestamp default current_timestamp not null,
    deleted_at timestamp,
    role varchar not null unique
);

create table if not exists "auth" (
    uuid uuid primary key default gen_random_uuid(),
    created_at timestamp default current_timestamp not null,
    updated_at timestamp default current_timestamp not null,
    deleted_at timestamp,
    username varchar not null,
    role_uuid uuid references role(uuid),
    unique(username, role_uuid)
);

create table if not exists "links" (
    uuid uuid primary key default gen_random_uuid(),
    created_at timestamp default current_timestamp not null,
    updated_at timestamp default current_timestamp not null,
    deleted_at timestamp,
    title varchar not null,
    file_path varchar,
    "order" integer,
    order_ integer,
    link varchar not null,
    description varchar,
    active boolean default true not null
);

create table if not exists "categories" (
    uuid uuid primary key default gen_random_uuid(),
    created_at timestamp default current_timestamp not null,
    updated_at timestamp default current_timestamp not null,
    deleted_at timestamp,
    title varchar not null,
    group_title varchar not null
);

create table if not exists "subjects" (
    uuid uuid primary key default gen_random_uuid(),
    created_at timestamp default current_timestamp not null,
    updated_at timestamp default current_timestamp not null,
    deleted_at timestamp,
    title varchar not null,
    group_title varchar not null
);

create table if not exists "updates" (
    uuid uuid primary key default gen_random_uuid(),
    created_at timestamp default current_timestamp not null,
    updated_at timestamp default current_timestamp not null,
    deleted_at timestamp,
    username varchar,
    category_uuid uuid references categories(uuid),
    subject_uuid uuid references subjects(uuid),
    section_key varchar,
    title varchar not null,
    description varchar,
    active_from timestamp default current_timestamp not null,
    active_until timestamp
);

create table if not exists "contact" (
    uuid uuid primary key default gen_random_uuid(),
    created_at timestamp default current_timestamp not null,
    updated_at timestamp default current_timestamp not null,
    deleted_at timestamp,
    title varchar not null,
    subtitle varchar,
    description varchar,
    phone_number varchar,
    email varchar,
    category varchar,
    matkal_ext varchar,
    icon varchar,
    clickable boolean default false not null,
    link_url varchar,
    "order" integer,
    order_ integer,
    active boolean default true not null
);

create table if not exists "commander_message" (
    uuid uuid primary key default gen_random_uuid(),
    created_at timestamp default current_timestamp not null,
    updated_at timestamp default current_timestamp not null,
    deleted_at timestamp,
    title varchar not null,
    badge varchar,
    author varchar,
    letter_date timestamp,
    quote varchar,
    description varchar,
    file_path varchar,
    original_filename varchar,
    image_path varchar,
    display_mode varchar default 'text'
);

create table if not exists "domains" (
    uuid uuid primary key default gen_random_uuid(),
    created_at timestamp default current_timestamp not null,
    updated_at timestamp default current_timestamp not null,
    deleted_at timestamp,
    title varchar not null
);

create table if not exists "document_types" (
    uuid uuid primary key default gen_random_uuid(),
    created_at timestamp default current_timestamp not null,
    updated_at timestamp default current_timestamp not null,
    deleted_at timestamp,
    title varchar not null,
    category_uuid uuid references categories(uuid)
);

create table if not exists "documents" (
    uuid uuid primary key default gen_random_uuid(),
    created_at timestamp default current_timestamp not null,
    updated_at timestamp default current_timestamp not null,
    deleted_at timestamp,
    username varchar,
    document_type_uuid uuid references document_types(uuid),
    technical_title varchar default '',
    title varchar not null,
    description varchar,
    file_path varchar,
    original_filename varchar,
    unit_uuid uuid references units(uuid),
    active boolean default true not null,
    document_date timestamp,
    documnet_date timestamp
);

create table if not exists "document_subject" (
    uuid uuid primary key default gen_random_uuid(),
    created_at timestamp default current_timestamp not null,
    updated_at timestamp default current_timestamp not null,
    deleted_at timestamp,
    document_uuid uuid references documents(uuid),
    subject_uuid uuid references subjects(uuid)
);

create table if not exists "document_domain" (
    uuid uuid primary key default gen_random_uuid(),
    created_at timestamp default current_timestamp not null,
    updated_at timestamp default current_timestamp not null,
    deleted_at timestamp,
    document_uuid uuid references documents(uuid),
    domain_uuid uuid references domains(uuid)
);

create table if not exists "reference_types" (
    uuid uuid primary key default gen_random_uuid(),
    created_at timestamp default current_timestamp not null,
    updated_at timestamp default current_timestamp not null,
    deleted_at timestamp,
    title varchar not null
);

create table if not exists "references" (
    uuid uuid primary key default gen_random_uuid(),
    created_at timestamp default current_timestamp not null,
    updated_at timestamp default current_timestamp not null,
    deleted_at timestamp,
    reference_type_uuid uuid references reference_types(uuid),
    start_date timestamp,
    end_date timestamp,
    title varchar not null,
    description varchar,
    file_path varchar,
    original_filename varchar
);

create table if not exists "reference_subject" (
    uuid uuid primary key default gen_random_uuid(),
    created_at timestamp default current_timestamp not null,
    updated_at timestamp default current_timestamp not null,
    deleted_at timestamp,
    reference_uuid uuid references "references"(uuid),
    subject_uuid uuid references subjects(uuid)
);

create table if not exists "reference_domain" (
    uuid uuid primary key default gen_random_uuid(),
    created_at timestamp default current_timestamp not null,
    updated_at timestamp default current_timestamp not null,
    deleted_at timestamp,
    reference_uuid uuid references "references"(uuid),
    domain_uuid uuid references domains(uuid)
);

create table if not exists "system_versions" (
    uuid uuid primary key default gen_random_uuid(),
    created_at timestamp default current_timestamp not null,
    updated_at timestamp default current_timestamp not null,
    deleted_at timestamp,
    title varchar not null,
    description varchar,
    file_path varchar,
    version_date timestamp
);

create table if not exists "system_version_subject" (
    uuid uuid primary key default gen_random_uuid(),
    created_at timestamp default current_timestamp not null,
    updated_at timestamp default current_timestamp not null,
    deleted_at timestamp,
    system_version_subject_uuid uuid references system_versions(uuid),
    subject_uuid uuid references subjects(uuid)
);

create table if not exists "system_version_document" (
    uuid uuid primary key default gen_random_uuid(),
    created_at timestamp default current_timestamp not null,
    updated_at timestamp default current_timestamp not null,
    deleted_at timestamp,
    system_version_subject_uuid uuid references system_versions(uuid),
    document_uuid uuid references documents(uuid)
);

create table if not exists "units" (
    uuid uuid primary key default gen_random_uuid(),
    created_at timestamp default current_timestamp not null,
    updated_at timestamp default current_timestamp not null,
    deleted_at timestamp,
    unit_code varchar,
    pkd varchar,
    pkd_t varchar,
    ugd varchar,
    ugd_t varchar,
    htv varchar,
    htv_t varchar,
    unit varchar,
    unit_t varchar
);

create table if not exists "assessments" (
    uuid uuid primary key default gen_random_uuid(),
    created_at timestamp default current_timestamp not null,
    updated_at timestamp default current_timestamp not null,
    deleted_at timestamp,
    unit_uuid uuid references units(uuid),
    title varchar not null,
    status varchar,
    assessment_date timestamp,
    score decimal(5,1),
    file_path varchar,
    original_filename varchar,
    description varchar,
    document_uuid uuid references documents(uuid)
);

create table if not exists "reviews" (
    uuid uuid primary key default gen_random_uuid(),
    created_at timestamp default current_timestamp not null,
    updated_at timestamp default current_timestamp not null,
    deleted_at timestamp,
    unit_uuid uuid references units(uuid),
    title varchar not null,
    description varchar,
    document_uuid uuid references documents(uuid)
);

create table if not exists "league_scores" (
    uuid uuid primary key default gen_random_uuid(),
    created_at timestamp default current_timestamp not null,
    updated_at timestamp default current_timestamp not null,
    deleted_at timestamp,
    unit_code varchar,
    unit_uuid uuid,
    pkd varchar not null,
    ugd varchar,
    htv varchar,
    unit varchar not null,
    score_date timestamp not null,
    score decimal(5,1) not null
);

-- New tables for Segal, Gallery, and Moreshet
create table if not exists "segal_dashboards" (
    uuid uuid primary key default gen_random_uuid(),
    created_at timestamp default current_timestamp not null,
    updated_at timestamp default current_timestamp not null,
    deleted_at timestamp,
    title varchar not null,
    description varchar,
    file_path varchar,
    original_filename varchar,
    dashboard_date timestamp default current_timestamp,
    "order" integer,
    order_ integer,
    active boolean default true not null
);

create table if not exists "gallery_subjects" (
    uuid uuid primary key default gen_random_uuid(),
    created_at timestamp default current_timestamp not null,
    updated_at timestamp default current_timestamp not null,
    deleted_at timestamp,
    title varchar not null,
    group_title varchar
);

create table if not exists "gallery_images" (
    uuid uuid primary key default gen_random_uuid(),
    created_at timestamp default current_timestamp not null,
    updated_at timestamp default current_timestamp not null,
    deleted_at timestamp,
    title varchar,
    description varchar,
    file_path varchar not null,
    image_date timestamp,
    gallery_subject_uuid uuid references gallery_subjects(uuid),
    "order" integer,
    order_ integer,
    active boolean default true not null
);

create table if not exists "moreshet_articles" (
    uuid uuid primary key default gen_random_uuid(),
    created_at timestamp default current_timestamp not null,
    updated_at timestamp default current_timestamp not null,
    deleted_at timestamp,
    title varchar not null,
    kicker varchar,
    period varchar,
    period_label varchar,
    date varchar,
    deck varchar,
    image varchar,
    file_path varchar,
    image_caption varchar,
    description varchar,
    full_content text,
    author varchar,
    read_time varchar,
    article_type varchar default 'main',
    "order" integer,
    order_ integer,
    active boolean default true not null
);

create table if not exists "moreshet_periods" (
    uuid uuid primary key default gen_random_uuid(),
    created_at timestamp default current_timestamp not null,
    updated_at timestamp default current_timestamp not null,
    deleted_at timestamp,
    title varchar not null,
    period_key varchar not null,
    order_ integer default 1,
    active boolean default true not null
);

create table if not exists "moreshet_milestones" (
    uuid uuid primary key default gen_random_uuid(),
    created_at timestamp default current_timestamp not null,
    updated_at timestamp default current_timestamp not null,
    deleted_at timestamp,
    year varchar not null,
    event varchar not null,
    order_ integer default 1,
    active boolean default true not null
);

create table if not exists "usage_logs" (
    uuid uuid primary key default gen_random_uuid(),
    created_at timestamp default current_timestamp not null,
    updated_at timestamp default current_timestamp not null,
    deleted_at timestamp,
    username varchar not null,
    action_type varchar not null,
    page_name varchar,
    details varchar,
    session_id varchar,
    duration_seconds integer
);

create table if not exists "navigation_tabs" (
    uuid uuid primary key default gen_random_uuid(),
    created_at timestamp default current_timestamp not null,
    updated_at timestamp default current_timestamp not null,
    deleted_at timestamp,
    tab_name varchar not null,
    sub_tab_name varchar,
    view_key varchar not null,
    order_ integer default 1 not null,
    active boolean default true not null
);
