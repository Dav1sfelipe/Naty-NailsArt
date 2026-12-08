-- DADOS DE EXEMPLO (demonstracao): completa 5 espacos reservados por categoria (Nail Art, Gel, Alongamento).
-- A V3 ja criou os exemplos 1 a 3 (um de cada). Aqui entram 4 a 15, intercalando as categorias para a Home
-- mostrar uma mistura. Nao sao trabalhos reais: imagem_url fica NULL. Apague pelo painel ao publicar as fotos reais.
INSERT INTO portfolio (titulo, descricao, categoria, imagem_url, ordem)
SELECT 'Foto de exemplo ' || n,
       'Espaço reservado: substitua pela foto real.',
       (ARRAY['Nail Art', 'Gel', 'Alongamento'])[((n - 1) % 3) + 1],
       NULL,
       n
FROM generate_series(4, 15) AS n;
