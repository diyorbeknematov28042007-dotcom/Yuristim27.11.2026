PRAGMA foreign_keys = ON;
CREATE TABLE interactive_calendar_versions (
 id TEXT PRIMARY KEY NOT NULL,
 workweek INTEGER NOT NULL CHECK(workweek IN (5,6)),
 valid_from TEXT NOT NULL,
 valid_to TEXT NOT NULL,
 scope TEXT NOT NULL CHECK(scope='ordinary_workweek'),
 sources_json TEXT NOT NULL CHECK(json_valid(sources_json)),
 verified_at TEXT NOT NULL
) STRICT;
CREATE TABLE interactive_calendar_days (
 calendar_id TEXT NOT NULL REFERENCES interactive_calendar_versions(id) ON DELETE RESTRICT,
 date TEXT NOT NULL,
 working INTEGER NOT NULL CHECK(working IN (0,1)),
 official_url TEXT NOT NULL,
 PRIMARY KEY(calendar_id,date)
) STRICT;
INSERT INTO interactive_calendar_versions VALUES('uz-2026-5d-v1',5,'2026-01-01','2026-12-31','ordinary_workweek','["https://lex.uz/docs/-6257288", "https://lex.uz/uz/docs/-7938920", "https://president.uz/oz/lists/view/9019", "https://gov.uz/oz/mfa/news/view/168327"]','2026-12-07T00:00:00+05:00');
INSERT INTO interactive_calendar_days VALUES('uz-2026-5d-v1','2026-01-01',0,'https://lex.uz/docs/-6257288');
INSERT INTO interactive_calendar_days VALUES('uz-2026-5d-v1','2026-01-02',0,'https://lex.uz/uz/docs/-7938920');
INSERT INTO interactive_calendar_days VALUES('uz-2026-5d-v1','2026-03-08',0,'https://lex.uz/docs/-6257288');
INSERT INTO interactive_calendar_days VALUES('uz-2026-5d-v1','2026-03-09',0,'https://lex.uz/uz/docs/-7938920');
INSERT INTO interactive_calendar_days VALUES('uz-2026-5d-v1','2026-03-20',0,'https://president.uz/oz/lists/view/9019');
INSERT INTO interactive_calendar_days VALUES('uz-2026-5d-v1','2026-03-21',0,'https://lex.uz/docs/-6257288');
INSERT INTO interactive_calendar_days VALUES('uz-2026-5d-v1','2026-03-23',0,'https://lex.uz/uz/docs/-7938920');
INSERT INTO interactive_calendar_days VALUES('uz-2026-5d-v1','2026-05-09',0,'https://lex.uz/docs/-6257288');
INSERT INTO interactive_calendar_days VALUES('uz-2026-5d-v1','2026-05-11',0,'https://lex.uz/uz/docs/-7938920');
INSERT INTO interactive_calendar_days VALUES('uz-2026-5d-v1','2026-05-27',0,'https://gov.uz/oz/mfa/news/view/168327');
INSERT INTO interactive_calendar_days VALUES('uz-2026-5d-v1','2026-05-28',0,'https://lex.uz/uz/docs/-7938920');
INSERT INTO interactive_calendar_days VALUES('uz-2026-5d-v1','2026-05-29',0,'https://lex.uz/uz/docs/-7938920');
INSERT INTO interactive_calendar_days VALUES('uz-2026-5d-v1','2026-08-31',0,'https://lex.uz/uz/docs/-7938920');
INSERT INTO interactive_calendar_days VALUES('uz-2026-5d-v1','2026-09-01',0,'https://lex.uz/docs/-6257288');
INSERT INTO interactive_calendar_days VALUES('uz-2026-5d-v1','2026-10-01',0,'https://lex.uz/docs/-6257288');
INSERT INTO interactive_calendar_days VALUES('uz-2026-5d-v1','2026-12-08',0,'https://lex.uz/docs/-6257288');
INSERT INTO interactive_calendar_days VALUES('uz-2026-5d-v1','2026-12-12',1,'https://lex.uz/uz/docs/-7938920');
INSERT INTO interactive_calendar_days VALUES('uz-2026-5d-v1','2026-12-31',0,'https://lex.uz/uz/docs/-7938920');
INSERT INTO interactive_calendar_versions VALUES('uz-2026-6d-v1',6,'2026-01-01','2026-12-31','ordinary_workweek','["https://lex.uz/docs/-6257288", "https://lex.uz/uz/docs/-7938920", "https://president.uz/oz/lists/view/9019", "https://gov.uz/oz/mfa/news/view/168327"]','2026-12-07T00:00:00+05:00');
INSERT INTO interactive_calendar_days VALUES('uz-2026-6d-v1','2026-01-01',0,'https://lex.uz/docs/-6257288');
INSERT INTO interactive_calendar_days VALUES('uz-2026-6d-v1','2026-01-02',0,'https://lex.uz/uz/docs/-7938920');
INSERT INTO interactive_calendar_days VALUES('uz-2026-6d-v1','2026-01-03',0,'https://lex.uz/uz/docs/-7938920');
INSERT INTO interactive_calendar_days VALUES('uz-2026-6d-v1','2026-03-08',0,'https://lex.uz/docs/-6257288');
INSERT INTO interactive_calendar_days VALUES('uz-2026-6d-v1','2026-03-09',0,'https://lex.uz/uz/docs/-7938920');
INSERT INTO interactive_calendar_days VALUES('uz-2026-6d-v1','2026-03-20',0,'https://president.uz/oz/lists/view/9019');
INSERT INTO interactive_calendar_days VALUES('uz-2026-6d-v1','2026-03-21',0,'https://lex.uz/docs/-6257288');
INSERT INTO interactive_calendar_days VALUES('uz-2026-6d-v1','2026-05-09',0,'https://lex.uz/docs/-6257288');
INSERT INTO interactive_calendar_days VALUES('uz-2026-6d-v1','2026-05-27',0,'https://gov.uz/oz/mfa/news/view/168327');
INSERT INTO interactive_calendar_days VALUES('uz-2026-6d-v1','2026-05-28',0,'https://lex.uz/uz/docs/-7938920');
INSERT INTO interactive_calendar_days VALUES('uz-2026-6d-v1','2026-05-29',0,'https://lex.uz/uz/docs/-7938920');
INSERT INTO interactive_calendar_days VALUES('uz-2026-6d-v1','2026-05-30',0,'https://lex.uz/uz/docs/-7938920');
INSERT INTO interactive_calendar_days VALUES('uz-2026-6d-v1','2026-08-31',0,'https://lex.uz/uz/docs/-7938920');
INSERT INTO interactive_calendar_days VALUES('uz-2026-6d-v1','2026-09-01',0,'https://lex.uz/docs/-6257288');
INSERT INTO interactive_calendar_days VALUES('uz-2026-6d-v1','2026-10-01',0,'https://lex.uz/docs/-6257288');
INSERT INTO interactive_calendar_days VALUES('uz-2026-6d-v1','2026-12-08',0,'https://lex.uz/docs/-6257288');
INSERT INTO interactive_calendar_days VALUES('uz-2026-6d-v1','2026-12-31',0,'https://lex.uz/uz/docs/-7938920');
CREATE TRIGGER calendar_version_no_update BEFORE UPDATE ON interactive_calendar_versions
BEGIN SELECT RAISE(ABORT,'calendar versions are immutable'); END;
CREATE TRIGGER calendar_days_no_update BEFORE UPDATE ON interactive_calendar_days
BEGIN SELECT RAISE(ABORT,'calendar facts are immutable'); END;
