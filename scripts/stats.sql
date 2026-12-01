-- Riepilogo degli ultimi 30 giorni per provenienza: visite, contatti (clic su WhatsApp ed email
-- inviate dal modulo) e tasso di conversione.
SELECT
  source                                         AS provenienza,
  SUM(type = 'view')                             AS visite,
  SUM(type = 'click')                            AS clic,
  SUM(type = 'click' AND cta = 'hero')           AS clic_hero,
  SUM(type = 'click' AND cta = 'footer')         AS clic_footer,
  SUM(type = 'click' AND cta = 'email-form')     AS email,
  ROUND(100.0 * SUM(type = 'click') / MAX(SUM(type = 'view'), 1), 1) AS conversione_pct
FROM events
WHERE ts >= datetime('now', '-30 days')
GROUP BY source
ORDER BY visite DESC;
