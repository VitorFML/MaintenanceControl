Flow do Node-RED que roda o Backend com as rotas CRUD da aplicação para controle de manutenções

============================Como importar=======================================

Node-RED → Menu ☰ → Import → `controle-manutencao.json`

================================================================================

====================================Rotas=======================================

| GET | /api/manutencoes | Lista MPs ativas (filtros: search, status, page, limit) |
| GET | /api/manutencoes/resumo | Manutençoes totais do painel (ativas, atrasadas, vencem hoje, próximos 7 dias) |
| GET | /api/manutencoes/saude | Verifica conexão do backend com o Banco de dados|
| GET | /api/manutencoes/removidas | Lista MPs removidas do front |
| GET | /api/manutencoes/:id | Busca uma MP |
| POST | /api/manutencoes | Cadastra MP |
| PUT | /api/manutencoes/:id | Atualiza MP |
| DELETE | /api/manutencoes/:id | Remove MP do frontend|
| POST | /api/manutencoes/:id/reativar | Reativa MP removida |
| POST | /api/manutencoes/:id/concluir | Registra execução e calcula a data da proxima manutenção |
| GET | /api/manutencoes/:id/historico | Histórico de tarefas em cada MP |
| GET | /api/manutencoes/:id/auditoria | Registro de alterações em cada equipamento|

================================================================================