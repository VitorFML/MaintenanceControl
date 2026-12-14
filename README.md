# Controle de Manutenção Preventiva

Sistema para cadastrar, acompanhar e registrar manutenções preventivas
de equipamentos das linhas de produção.

## Funcionalidades
- Painel com MPs atrasadas, que vencem hoje e próximas
- Cadastro, edição e remoção de MPs
- Registro de execução com cálculo automático da próxima data
- Histórico de execuções e auditoria de alterações

## Tecnologias
- Frontend: HTML, CSS e JavaScript
- Backend: Node-RED
- Banco: PostgreSQL

## Estrutura do projeto
- `/` — frontend (index.html, app.js, styles.css)
- `node-red/` — flow do backend e rotas da API ([ver documentação](node-red/README.md))
- `database/` — estrutura do banco e dados de exemplo ([ver documentação](database/README.md))

## Como rodar
1. Crie o banco: siga `database/README.md`
2. Importe o backend: siga `node-red/README.md`
3. Frontend: (a ajustar)

## Telas

### Lista de manutenções
Pesquisa por serial, modelo ou equipamento, com status calculado (próxima, atrasada, vence hoje).

![Lista de manutenções preventivas](docs/lista_mp.png)

### Cartão de manutenção
Cartão no formato da etiqueta física do equipamento, com última e próxima MP em semanas (WK).

![Cartão de manutenção](docs/cartao_manutencao.png)

### Histórico de execuções
Registro de cada execução: técnico, serviço realizado, observações e a nova data calculada.

![Histórico de manutenção](docs/historico.png)