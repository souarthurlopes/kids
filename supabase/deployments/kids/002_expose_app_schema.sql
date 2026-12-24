-- Existing API exposure verified before adding power_kids: public, graphql_public.
-- Apply only to the Kids project after 001_app_schema.
alter role authenticator set pgrst.db_schemas = 'public, graphql_public, power_kids';
notify pgrst, 'reload config';
notify pgrst, 'reload schema';
