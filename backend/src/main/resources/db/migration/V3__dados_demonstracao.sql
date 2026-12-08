-- DADOS DE EXEMPLO (demonstracao). Remova esta migration em producao, ou apague os registros pelo painel.
INSERT INTO servico (nome, descricao, preco, duracao_minutos) VALUES
 ('Manicure em Gel (exemplo)',       'Exemplo de serviço. Edite descrição, preço e duração no painel.', 80.00,  90),
 ('Alongamento (exemplo)',           'Exemplo de serviço. Edite descrição, preço e duração no painel.', 150.00, 150),
 ('Esmaltação Tradicional (exemplo)','Exemplo de serviço. Edite descrição, preço e duração no painel.', 40.00,  60),
 ('Nail Art (exemplo)',              'Exemplo de serviço. Edite descrição, preço e duração no painel.', 30.00,  45);

-- imagem_url NULL = espaco reservado ("foto sera adicionada"); nao sao trabalhos reais.
INSERT INTO portfolio (titulo, descricao, categoria, imagem_url, ordem) VALUES
 ('Foto de exemplo 1', 'Espaço reservado: substitua pela foto real.', 'Nail Art',   NULL, 1),
 ('Foto de exemplo 2', 'Espaço reservado: substitua pela foto real.', 'Gel',        NULL, 2),
 ('Foto de exemplo 3', 'Espaço reservado: substitua pela foto real.', 'Alongamento',NULL, 3);
