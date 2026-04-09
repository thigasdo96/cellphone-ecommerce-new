-- =============================================================================
-- ALECELL — Promover usuário a administrador (MySQL)
-- =============================================================================
-- Este projeto usa login OAuth; não há senha no banco. Após o primeiro login,
-- execute um dos comandos abaixo para dar permissão de admin pelo e-mail ou
-- defina OWNER_OPEN_ID no .env com o openId retornado pelo provedor OAuth.
--
-- Exemplo: tornar admin quem tem e-mail cadastrado como thiago@alecell.com.br
-- (ajuste o e-mail conforme sua conta após logar uma vez)
-- =============================================================================

-- UPDATE users SET role = 'admin' WHERE email = 'thiago@alecell.com.br' LIMIT 1;

-- Para listar usuários e ver openId / email:
-- SELECT id, openId, email, name, role FROM users;

-- Alternativa: variável de ambiente (primeiro login do "dono" vira admin automaticamente no código)
-- OWNER_OPEN_ID=o_openid_retornado_pelo_oauth
