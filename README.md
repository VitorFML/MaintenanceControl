# Backend (Node-RED)

Flow do Node-RED que roda o backend com as rotas CRUD da aplicação de controle de manutenções.

## Como importar

Node-RED → Menu ☰ → Import → `controle-manutencao.json`

## Rotas

| Método | Rota | Descrição |
|---|---|---|
| GET | /api/manutencoes | Lista MPs ativas (filtros: search, status, page, limit) |
| GET | /api/manutencoes/resumo | Totais do painel (ativas, atrasadas, vencem hoje, próximos 7 dias) |
| GET | /api/manutencoes/saude | Verifica a conexão do backend com o banco de dados |
| GET | /api/manutencoes/removidas | Lista MPs removidas |
| GET | /api/manutencoes/:id | Busca uma MP |
| POST | /api/manutencoes | Cadastra MP |
| PUT | /api/manutencoes/:id | Atualiza MP |
| DELETE | /api/manutencoes/:id | Remove MP (exclusão lógica: marca como inativa) |
| POST | /api/manutencoes/:id/reativar | Reativa MP removida |
| POST | /api/manutencoes/:id/concluir | Registra a execução e calcula a data da próxima manutenção |
| GET | /api/manutencoes/:id/historico | Histórico de execuções da MP |
| GET | /api/manutencoes/:id/auditoria | Registro de alterações da MP (antes/depois) |