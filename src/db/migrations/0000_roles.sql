CREATE ROLE app_readonly NOLOGIN;
CREATE ROLE app_pilot NOLOGIN;
CREATE ROLE app_mechanic NOLOGIN;
CREATE ROLE app_service_manager NOLOGIN;
CREATE ROLE maintenance_app LOGIN PASSWORD 'maintenance_app_demo' NOSUPERUSER NOBYPASSRLS;

GRANT app_readonly, app_pilot, app_mechanic, app_service_manager TO maintenance_app;
GRANT USAGE ON SCHEMA public TO app_readonly, app_pilot, app_mechanic, app_service_manager;

ALTER DEFAULT PRIVILEGES IN SCHEMA public
  GRANT SELECT ON TABLES TO app_readonly, app_pilot, app_mechanic, app_service_manager;
ALTER DEFAULT PRIVILEGES IN SCHEMA public
  GRANT INSERT, UPDATE, DELETE ON TABLES TO app_service_manager;
ALTER DEFAULT PRIVILEGES IN SCHEMA public
  GRANT USAGE, SELECT ON SEQUENCES TO app_pilot, app_mechanic, app_service_manager;