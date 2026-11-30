-- Riepilogo degli ultimi 30 giorni: visite, clic su WhatsApp e tasso di conversione per provenienza.
SELECT
  source                                         AS provenienza,
  SUM(type = 'view')                             AS visite,
  SUM(type = 'click')                            AS clic,
  SUM(type = 'click' AND cta = 'hero')           AS clic_hero,
  SUM(type = 'click' AND cta = 'footer')         AS clic_footer,
  ROUND(100.0 * SUM(type = 'click') / MAX(SUM(type = 'view'), 1), 1) AS conversione_pct
FROM events
WHERE ts >= datetime('now', '-30 days')
GROUP BY source
ORDER BY visite DESC;
