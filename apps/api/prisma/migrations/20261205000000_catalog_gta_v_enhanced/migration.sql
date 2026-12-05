INSERT INTO "games" ("id", "title", "slug", "normalized_title", "steam_app_id", "updated_at")
VALUES (
    gen_random_uuid(),
    'Grand Theft Auto V Enhanced',
    'grand-theft-auto-v-enhanced',
    'grand theft auto v enhanced',
    3240220,
    CURRENT_TIMESTAMP
)
ON CONFLICT DO NOTHING;
