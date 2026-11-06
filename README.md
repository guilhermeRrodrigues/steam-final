# Dani Dani na Cidade Inteligente

Jogo 3D em primeira pessoa, que roda no navegador, sobre **Dani Dani**, um idoso recém-chegado a uma cidade inteligente que tenta arrumar um emprego. É um projeto escolar STEAM.

- Design do jogo: [`docs/GDD.md`](docs/GDD.md)
- Backlog e progresso: [`docs/BACKLOG.md`](docs/BACKLOG.md)

## Como rodar

Pré-requisito: [Node.js](https://nodejs.org) 20 ou superior.

```bash
npm install
```

```bash
npm run dev
```

Abra o endereço mostrado no terminal (normalmente http://localhost:5173).

### Build de produção

```bash
npm run build
```

```bash
npm run preview
```

## Controles

| Tecla | Ação |
|---|---|
| `W A S D` | Andar |
| Mouse | Olhar |
| `Shift` | Correr (gasta energia) |
| `E` | Interagir |
| `C` | Ligar para o neto(a) |
| `Esc` | Pausar |

## Estrutura

```
src/
├─ main.ts        # ponto de entrada
├─ core/          # Game, Input, StateMachine
├─ world/         # cidade, colisão, objetos interativos
├─ player/        # movimento e energia
├─ systems/       # flags, missões, diálogo, salvamento
├─ ui/            # HUD, diálogos, menus
├─ data/          # conteúdo em JSON (diálogos, missões); editável sem programar
└─ styles/        # CSS da interface
```

### Editando o conteúdo sem programar

- **Diálogos:** `src/data/dialogues.json`
- **Missões:** `src/data/quests.json`

## Deploy

O projeto é um site estático. Na Vercel: **Add New → Project**, importe este repositório e mantenha o preset **Vite** (build `npm run build`, output `dist`).
