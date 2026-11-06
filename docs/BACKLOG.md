# Backlog — Dani Dani na Cidade Inteligente

Fonte de verdade do projeto, do zero até o jogo pronto.
Ao concluir uma task, marque `[x]` no mesmo commit que a implementa.

Legenda: **Pronto quando** = critério de aceite · **Depende de** = tasks que precisam estar prontas antes.

---

## M0 – Fundação

- [x] **T01 — Inicializar o projeto**
  Vite + TypeScript + Three.js (`package.json`, `tsconfig.json`, `vite.config.ts`, `.gitignore`).
  **Pronto quando:** `npm install`, `npm run dev` e `npm run build` funcionam sem erros.
  **Depende de:** —

- [x] **T02 — Documentação inicial**
  `docs/GDD.md` (premissa, personagens, mecânicas, finais) e `README.md` (como rodar).
  **Pronto quando:** um colega novo consegue entender o jogo e rodá-lo só lendo os dois arquivos.
  **Depende de:** T01

- [x] **T03 — Cena base**
  Renderer, câmera, luz, céu, chão e loop de jogo com `deltaTime`.
  **Pronto quando:** a cena renderiza a 60 fps e se adapta ao redimensionar a janela.
  **Depende de:** T01

- [x] **T04 — Controles em primeira pessoa**
  PointerLock, WASD + mouse, tela "clique para jogar".
  **Pronto quando:** o jogador anda e olha em volta; `Esc` libera o mouse.
  **Depende de:** T03

- [x] **T05 — Bairro de teste**
  Prédios em cubos, ruas e calçadas (`src/world/City.ts`).
  **Pronto quando:** existe um bairro navegável com pelo menos 3 quarteirões.
  **Depende de:** T03

- [x] **T06 — Colisão**
  Colisão AABB entre jogador e prédios (`src/world/Colliders.ts`).
  **Pronto quando:** o jogador não atravessa prédios e desliza ao encostar neles.
  **Depende de:** T04, T05

- [ ] **T07 — Deploy na Vercel**
  `vercel.json` + primeiro deploy; link anotado no README.
  **Pronto quando:** o jogo abre por uma URL pública da Vercel.
  **Depende de:** T01
  **Status:** `vercel.json` criado; falta importar o repositório na Vercel e anotar o link no README.

## M1 – Sistemas

- [x] **T08 — Input e máquina de estados**
  `src/core/Input.ts` centralizado e `src/core/StateMachine.ts` (menu, jogo, pausa, UI, final).
  **Pronto quando:** nenhum outro módulo escuta teclado diretamente; trocar de estado pausa/retoma o jogo.
  **Depende de:** T04

- [x] **T09 — Interação**
  Raycast a partir da câmera + prompt "[E] Interagir" (`src/world/Interactable.ts`).
  **Pronto quando:** olhar para um objeto interativo mostra o prompt e `E` dispara sua ação.
  **Depende de:** T08

- [x] **T10 — Caixa de diálogo**
  Lê `src/data/dialogues.json`, mostra falas e opções de escolha.
  **Pronto quando:** um NPC de teste tem diálogo com pelo menos uma escolha que altera uma flag.
  **Depende de:** T09, T11

- [x] **T11 — Flags e missões**
  `src/systems/Flags.ts` e `src/systems/Quests.ts` + `src/data/quests.json`.
  **Pronto quando:** missões avançam automaticamente quando as flags exigidas são definidas.
  **Depende de:** T08

- [x] **T12 — HUD**
  Barra de energia, objetivo atual e relógio do jogo.
  **Pronto quando:** o HUD reflete energia, objetivo e hora em tempo real.
  **Depende de:** T11, T13

- [x] **T13 — Energia e cansaço**
  Correr gasta energia, o tempo reduz energia, velocidade cai com energia baixa.
  **Pronto quando:** com energia baixa o jogador fica visivelmente mais lento e não consegue correr.
  **Depende de:** T04

- [x] **T14 — Salvamento**
  Salvar/carregar em localStorage (posição, flags, missões, energia, hora).
  **Pronto quando:** recarregar a página e escolher "Continuar" restaura o estado.
  **Depende de:** T11, T13

- [x] **T15 — Menus**
  Menu principal (novo jogo, continuar, controles) e menu de pausa.
  **Pronto quando:** é possível começar, pausar, salvar, sair para o menu e continuar.
  **Depende de:** T08, T14

## M2 – Primeira fatia jogável

- [ ] **T16 — Tela de totem genérica**
  `src/ui/KioskScreen.ts` com timer de sessão que expira ("Sessão encerrada por inatividade").
  **Pronto quando:** qualquer totem abre uma tela com timer; ao expirar, volta ao início.
  **Depende de:** T09

- [ ] **T17 — Totem de ID Digital**
  Cadastro, senha e reconhecimento facial que falha N vezes.
  **Pronto quando:** é possível obter o ID Digital após superar as falhas; flag `has_digital_id` definida.
  **Depende de:** T16, T11

- [ ] **T18 — Celular do Dani**
  Chamada para o neto(a) com `C`, dicas por contexto, chamadas limitadas e às vezes sem resposta.
  **Pronto quando:** a dica muda conforme a missão atual e o número de chamadas é limitado por dia; a tecla `C` aparece no menu de controles (`src/ui/Menu.ts`).
  **Depende de:** T11, T12

- [ ] **T19 — Bancos**
  Poucos bancos espalhados para sentar e recuperar energia.
  **Pronto quando:** sentar em um banco recupera energia ao longo do tempo.
  **Depende de:** T09, T13

- [ ] **T20 — Missão 1 "Obter ID Digital"**
  Missão completa, jogável do início ao fim.
  **Pronto quando:** um jogador novo conclui a missão sem ajuda externa.
  **Depende de:** T17, T18, T19

- [ ] **T21 — Playtest da fatia**
  Playtest com colegas; ajustes anotados neste backlog.
  **Pronto quando:** pelo menos 3 pessoas jogaram e os ajustes viraram tasks.
  **Depende de:** T20

## M3 – Conteúdo

- [ ] **T22 — Centro de Empregos**
  Interior + totem de vagas com QR code.
  **Pronto quando:** o jogador entra no prédio e consulta as vagas (exige ID Digital).
  **Depende de:** T20

- [ ] **T23 — Vagas**
  2 ou 3 vagas com pré-requisitos diferentes.
  **Pronto quando:** cada vaga exige flags diferentes e o jogador pode se candidatar.
  **Depende de:** T22

- [ ] **T24 — Entrevista com IA**
  Perguntas, avaliação com viés etário, resultado.
  **Pronto quando:** a entrevista tem resultado que depende das respostas e das flags, e o viés é perceptível.
  **Depende de:** T23

- [ ] **T25 — Mudança na cidade**
  Coletar relatos e assinaturas de NPCs para reabrir o atendimento humano.
  **Pronto quando:** juntar N assinaturas libera a ida à prefeitura.
  **Depende de:** T26

- [ ] **T26 — NPCs**
  Outros moradores com falas curtas.
  **Pronto quando:** existem pelo menos 5 NPCs com diálogo.
  **Depende de:** T10

- [ ] **T27 — Paciência e desistência**
  Acúmulo de falhas reduz a paciência; zerar leva ao final da desistência.
  **Pronto quando:** falhar repetidamente leva ao final da desistência.
  **Depende de:** T17, T24

## M4 – Finais e polimento

- [ ] **T28 — Lógica dos finais**
  Finais por flags (`src/data/endings.json`): Contratado, Desistência, Mudança na cidade.
  **Pronto quando:** os 3 finais são alcançáveis.
  **Depende de:** T24, T25, T27

- [ ] **T29 — Tela final com dados reais**
  Dados sobre idosos e exclusão digital, com fontes citadas.
  **Pronto quando:** todos os finais exibem a tela com fontes verificáveis.
  **Depende de:** T28

- [ ] **T30 — Modelos glTF**
  Trocar cubos por modelos low-poly CC0 (ex.: Kenney City Kit).
  **Pronto quando:** prédios, bancos e totens usam modelos; licenças listadas nos créditos.
  **Depende de:** T05

- [ ] **T31 — Áudio**
  Ambiente da cidade, vozes sintéticas dos totens, efeitos de UI.
  **Pronto quando:** há som ambiente e feedback sonoro nas interações, com controle de volume.
  **Depende de:** T16

- [ ] **T32 — Acessibilidade do jogo**
  Tamanho de fonte ajustável, legendas, sensibilidade do mouse.
  **Pronto quando:** as opções existem no menu e são salvas.
  **Depende de:** T15

- [ ] **T33 — Desempenho**
  Instancing, frustum culling, compressão de modelos; meta de 60 fps.
  **Pronto quando:** 60 fps estáveis em um notebook escolar comum.
  **Depende de:** T30

- [ ] **T34 — Playtest final e bugs**
  **Pronto quando:** nenhum bug bloqueante conhecido.
  **Depende de:** T28–T33

- [ ] **T35 — Créditos e deploy final**
  Página de créditos (equipe, assets CC0) e deploy final na Vercel.
  **Pronto quando:** versão final publicada na URL da Vercel.
  **Depende de:** T34

- [ ] **T36 — Apresentação STEAM**
  Roteiro de demo, prints, vídeo curto.
  **Pronto quando:** material pronto para a apresentação.
  **Depende de:** T35
