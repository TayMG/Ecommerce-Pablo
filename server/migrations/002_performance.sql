-- Ajustes de manutenção e desempenho para uma vitrine com muitas leituras
-- e poucas escritas (somente super admin + newsletter).
--
-- O conteúdo público é servido do cache em memória da API; o PostgreSQL
-- guarda a fonte da verdade. Ainda assim, mantemos as tabelas saudáveis
-- para que escritas do admin, login e newsletter continuem rápidos mesmo
-- depois de muito tempo no ar.

-- site_content tem uma única linha atualizada com frequência:
-- fillfactor 90 permite HOT updates e o autovacuum age cedo.
ALTER TABLE site_content SET (
  fillfactor = 90,
  autovacuum_vacuum_scale_factor = 0.02,
  autovacuum_vacuum_threshold = 50,
  autovacuum_analyze_scale_factor = 0.01,
  autovacuum_analyze_threshold = 50
);

-- Newsletter é append-only (e-mails únicos): sem espaço extra por linha.
ALTER TABLE newsletter_subscribers SET (
  fillfactor = 100,
  autovacuum_vacuum_scale_factor = 0.05,
  autovacuum_vacuum_threshold = 50,
  autovacuum_analyze_scale_factor = 0.05,
  autovacuum_analyze_threshold = 50
);

-- Sessões entram e saem constantemente (login/logout/expiração).
ALTER TABLE admin_sessions SET (
  fillfactor = 90,
  autovacuum_vacuum_scale_factor = 0.05,
  autovacuum_vacuum_threshold = 50,
  autovacuum_analyze_scale_factor = 0.05,
  autovacuum_analyze_threshold = 50
);

-- Tabela minúscula, mas mantém estatísticas frescas para o login.
ALTER TABLE admin_users SET (
  fillfactor = 90,
  autovacuum_vacuum_scale_factor = 0.05,
  autovacuum_vacuum_threshold = 50,
  autovacuum_analyze_scale_factor = 0.05,
  autovacuum_analyze_threshold = 50
);

COMMENT ON TABLE site_content IS
  'Fonte da verdade do conteúdo da vitrine. Uma linha (id=1), revisão otimista e cache em memória na API.';
COMMENT ON TABLE newsletter_subscribers IS
  'Assinantes da newsletter. Sem histórico de pedidos: a compra é fechada no WhatsApp.';
COMMENT ON TABLE admin_sessions IS
  'Sessões do super admin. Tokens são guardados apenas como hash SHA-256.';

-- Estatísticas iniciais para o planejador de consultas.
ANALYZE site_content;
ANALYZE newsletter_subscribers;
ANALYZE admin_sessions;
ANALYZE admin_users;
