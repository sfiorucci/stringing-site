-- Eventi anonimi: visite alla pagina e clic sui pulsanti WhatsApp.
-- Nessun cookie, nessun IP, nessun dato personale.
CREATE TABLE events (
  id      INTEGER PRIMARY KEY,
  ts      TEXT NOT NULL DEFAULT (datetime('now')),
  type    TEXT NOT NULL CHECK (type IN ('view', 'click')),
  cta     TEXT,   -- quale pulsante: hero | footer (solo per i clic)
  source  TEXT,   -- utm_source, google-ads, dominio di provenienza o direct
  country TEXT    -- paese stimato da Cloudflare (es. IT)
);
CREATE INDEX events_ts ON events (ts);
