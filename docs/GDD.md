# GDD — Dani Dani na Cidade Inteligente

> Documento de design do jogo. Projeto escolar STEAM.

## 1. Visão geral

| Item | Definição |
|---|---|
| Gênero | Exploração narrativa em primeira pessoa, 3D low-poly |
| Plataforma | Navegador de computador (teclado + mouse), publicado na Vercel |
| Tom | Crítico e reflexivo |
| Duração alvo | 20–30 minutos por partida |
| Tecnologia | Vite + TypeScript + Three.js |

**Frase-resumo:** Dani Dani, um idoso recém-chegado a uma cidade inteligente, tenta arrumar um emprego, e descobre que a cidade "para todos" não foi pensada para ele.

## 2. Premissa e história

Daniel, conhecido como **Dani Dani**, se mudou para **Nova Aurora**, uma cidade inteligente premiada, para ficar perto da família. Com a aposentadoria curta e vontade de se sentir útil, ele precisa de um emprego.

Em Nova Aurora tudo é automatizado: documentos, transporte, contratação. Não há mais balcões de atendimento humano. Cada etapa do processo de busca de emprego é uma pequena barreira que o jogador sente na pele.

### Pergunta central
*Uma cidade é inteligente se deixa parte das pessoas para trás?*

## 3. Personagens

- **Dani Dani (jogador):** idoso, gentil, teimoso, com experiência de vida e pouca familiaridade com tecnologia. Não aparece na tela (primeira pessoa); sua personalidade surge nos pensamentos e diálogos.
- **Neto(a) (por chamada):** ajuda pelo celular com dicas, mas trabalha e estuda, então nem sempre atende. O número de chamadas por dia é limitado.
- **AURA (assistente da cidade):** voz e interface da cidade, sempre educada, e frequentemente inútil.
- **Moradores (NPCs):** outros idosos com os mesmos problemas, jovens apressados, trabalhadores. São fonte de relatos e assinaturas.

## 4. Obstáculos (o que a cidade faz com Dani)

1. **Burocracia digital:** cadastro em app, senha com regras absurdas, token por SMS, reconhecimento facial que "não reconhece rugas", QR code.
2. **Acessibilidade:** totens altos, letras pequenas, contraste baixo, sessões que expiram, nenhum atendimento humano.
3. **Entrevista com IA:** um recrutador algorítmico que penaliza "lacunas no currículo", "anos de experiência excessivos" e respostas lentas.

## 5. Mecânicas

### 5.1 Exploração livre + objetivos
O bairro é aberto. O painel de objetivos mostra o que fazer, mas não a ordem exata. Há várias vagas, e cada uma tem pré-requisitos diferentes.

### 5.2 Energia e cansaço
- A energia cai lentamente com o tempo e rapidamente ao correr (`Shift`).
- Com energia baixa, Dani anda mais devagar e não consegue correr.
- **Bancos** recuperam energia, mas são poucos ("bancos atrapalham o fluxo de pedestres", diz a placa).

### 5.3 Pressão de tempo nas interfaces
Totens e apps têm um timer de sessão curto. Se expirar: "Sessão encerrada por inatividade", e é preciso recomeçar.

### 5.4 Celular (tecla `C`)
Liga para o neto(a). A dica depende da missão atual. As chamadas são limitadas, e às vezes ninguém atende.

### 5.5 Paciência
Cada falha (sessão expirada, reconhecimento recusado, entrevista ruim) reduz a paciência. Paciência zerada leva ao final da desistência.

### 5.6 Flags e missões
Todo progresso é registrado em **flags** (ex.: `has_digital_id`). As missões avançam quando suas flags são atingidas. O conteúdo fica em `src/data/*.json`.

## 6. Missões (rascunho)

1. **Chegada:** sair de casa e encontrar o Totem Cidadão.
2. **Obter ID Digital:** cadastro, senha e reconhecimento facial.
3. **Centro de Empregos:** consultar as vagas (exige ID Digital).
4. **Candidatar-se:** escolher uma vaga e cumprir os pré-requisitos.
5. **Entrevista com IA.**
6. *(Opcional)* **Abaixo-assinado:** coletar relatos de moradores para reabrir o atendimento humano.

## 7. Finais

| Final | Condição | Mensagem |
|---|---|---|
| **Contratado** | Passa na entrevista com IA | Dani consegue o emprego, mas vê quem ficou para trás. |
| **Desistência** | Paciência ou energia esgotadas | Dani volta para casa. A cidade nem percebe. |
| **Mudança na cidade** | Reúne assinaturas e leva à prefeitura | O atendimento humano é reaberto para todos. |

Todos os finais terminam com uma tela de **dados reais** sobre idosos e exclusão digital, com as fontes citadas.

## 8. Controles

| Tecla | Ação |
|---|---|
| `W A S D` | Andar |
| Mouse | Olhar |
| `Shift` | Correr (gasta energia) |
| `E` | Interagir |
| `C` | Ligar para o neto(a) |
| `Esc` | Pausar |

## 9. Direção de arte e som

- Low-poly, paleta clara e "asséptica" para a cidade, com cores quentes apenas nas pessoas e nos bancos.
- Interfaces dos totens propositalmente "modernas demais": fonte fina, contraste baixo, muitos ícones.
- Som ambiente de cidade silenciosa e elétrica, com vozes sintéticas nos totens.

## 10. Escopo e marcos

Veja `docs/BACKLOG.md`.
