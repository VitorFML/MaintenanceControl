# Banco de dados (PostgreSQL)

Estrutura do banco de dados

## Como criar

1. Crie um banco vazio:

       createdb emotors_controle_de_manutencao

2. Crie a estrutura:

       psql -d emotors_controle_de_manutencao -f schema.sql

3. Carregue dados de exemplo:

       psql -d emotors_controle_de_manutencao -f seed.sql

## Estrutura

| Objeto | Tipo | Para que serve |
|---|---|---|
| manutencoes_preventivas | Tabela | Cadastro das MPs |
| historico_manutencoes | Tabela | Cada execução registrada |
| auditoria_manutencoes | Tabela | Alterações (antes/depois) |
| vw_cartoes_manutencao | View | MPs com status calculado |
| vw_resumo_manutencoes | View | Totais do painel |
| concluir_manutencao_preventiva() | Função | Registra a execução e calcula a próxima data |

## Tipos de MP (coluna tipo_mp)

| Código | Periodicidade | Próxima MP |
|---|---|---|
| D | Diária | +1 dia |
| S | Semanal | +7 dias |
| Q | Quinzenal | +15 dias |
| M | Mensal | +1 mês |
| TM | Trimestral | +3 meses |
| A | Anual | +1 ano |

## Regras no banco

- Ao concluir uma MP, `concluir_manutencao_preventiva()` grava o histórico e calcula a próxima data pelo tipo.
- O trigger `trg_auditoria_manutencoes` registra toda criação e alteração em `auditoria_manutencoes`, serve para manter historico de MP
- Remover uma MP não apaga o registro do banco: ela é marcada como inativa (`excluido_em`).