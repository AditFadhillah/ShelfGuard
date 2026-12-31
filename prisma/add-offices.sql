CREATE TABLE IF NOT EXISTS "Office" (
  "id" TEXT NOT NULL PRIMARY KEY,
  "name" VARCHAR(255) NOT NULL
);

CREATE UNIQUE INDEX IF NOT EXISTS "Office_name_key" ON "Office"("name");
CREATE UNIQUE INDEX IF NOT EXISTS "Office_name_lower_key" ON "Office"(lower("name"));

INSERT INTO "Office" ("id", "name")
VALUES ('default-lyngby', 'Lyngby'),
       ('default-naestved', 'Næstved'),
       ('default-amager', 'Amager')
ON CONFLICT DO NOTHING;
