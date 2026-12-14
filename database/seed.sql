-- Dados fictícios para teste local.
-- As datas são relativas ao dia em que o seed é executado,
-- para que todos os status apareçam na tela (atrasada, vence hoje, próxima, programada).

INSERT INTO manutencoes_preventivas
    (linha, equipamento, tecnico, numero_serial, modelo, tipo_mp, data_ultima_mp, data_proxima_mp, observacoes)
VALUES
    ('Linha 1', 'Esteira transportadora',  'João Silva',  'SN-0001', 'ET-200', 'M',  CURRENT_DATE - 40, CURRENT_DATE - 10, 'Exemplo de MP atrasada'),
    ('Linha 1', 'Parafusadeira',           'Maria Souza', 'SN-0002', 'PF-10',  'S',  CURRENT_DATE - 7,  CURRENT_DATE,      'Exemplo de MP que vence hoje'),
    ('Linha 2', 'Testador Hipot',          'João Silva',  'SN-0003', 'HT-5',   'TM', CURRENT_DATE - 85, CURRENT_DATE + 5,  'Exemplo de MP próxima'),
    ('Linha 2', 'Impressora de etiquetas', 'Ana Lima',    'SN-0004', 'ZT-410', 'M',  CURRENT_DATE - 5,  CURRENT_DATE + 25, 'Exemplo de MP programada'),
    ('Linha 3', 'Compressor de ar',        NULL,          'SN-0005', 'CA-50',  'A',  NULL,              CURRENT_DATE + 60, 'Exemplo sem técnico e sem última MP');

-- Registra uma execução, para o histórico não ficar vazio
SELECT * FROM concluir_manutencao_preventiva(
    (SELECT id FROM manutencoes_preventivas WHERE numero_serial = 'SN-0004'),
    CURRENT_DATE,
    'Ana Lima',
    'Limpeza do cabeçote e troca da fita',
    'Exemplo de execução registrada'
);