-- Configuracao inicial. NAO inventa endereco, telefone ou dados pessoais: ficam NULL ate a profissional preencher.
INSERT INTO estabelecimento (id, frase_apresentacao)
VALUES (1, 'Suas unhas ainda mais incríveis');

-- Horario padrao de EXEMPLO (segunda a sexta, 09h-18h, almoco 12h-13h). Ajustavel no painel.
INSERT INTO horario_funcionamento (dia_semana, ativo, abertura, fechamento, intervalo_inicio, intervalo_fim) VALUES
 (1, TRUE,  '09:00', '18:00', '12:00', '13:00'),
 (2, TRUE,  '09:00', '18:00', '12:00', '13:00'),
 (3, TRUE,  '09:00', '18:00', '12:00', '13:00'),
 (4, TRUE,  '09:00', '18:00', '12:00', '13:00'),
 (5, TRUE,  '09:00', '18:00', '12:00', '13:00'),
 (6, FALSE, NULL, NULL, NULL, NULL),
 (7, FALSE, NULL, NULL, NULL, NULL);
