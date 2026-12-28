# Skills do projeto (instaladas em 21/12/2026, a pedido do LM)

Cópias dos arquivos, sem o `.git` dos repositórios de origem. Cada pasta com `SKILL.md` na raiz é uma skill ativa. As licenças estão em `_licencas/` (MIT ×4, Apache 2.0 ×1: o aviso de cada uma tem que continuar junto).

| Origem | Commit | Licença | O que veio | O que ficou de fora |
|---|---|---|---|---|
| mankidev/codixel | 604a9dc | MIT | `codixel/` (SKILL.md + core/pixel.js) | `images/` (23 MB de exemplos), arquivos de comunidade |
| dris1153/pixel-anims | 2e217fa | MIT | `pixel-anims/` inteira | site, build do repositório |
| patch-gg/pixelfx | 5294518 | MIT | `pixelfx/` (SKILL.md + src, tools, docs/CATALOG.md) | galeria, 2 GIFs de demo (12 MB) |
| willibrandon/pixel-plugin | dee3506 | MIT | `pixel-art-creator`, `-exporter`, `-professional`, `-animator` | `bin/` (binários prontos do pixel-mcp), comandos do plugin, test-outputs |
| gamedev-skills/awesome-gamedev-agent-skills | 2edd54a | Apache 2.0 | 24 de ~90 skills: as 16 de `disciplines`, `platformer`, `survival-crafting`, `rpg`, `visual-novel`, `web-game-playtest`, `game-docs`, `game-loop`, `prototype-fast` | Godot, Unity, Unreal, Roblox, Bevy, Defold, LÖVE, pygame, Phaser/Pixi/three.js, publicação (Steam/itch), card-game, fps, puzzle, roguelike, tower-defense, router |

## Mudanças que fizemos nos arquivos copiados
- `pixel-art-*`: o campo `name:` era "Pixel Art Creator" etc. (com espaço); passou a ser igual ao nome da pasta.
- `pixelfx/SKILL.md`: uma nota no passo 1 dizendo que o "checkout" do pixelfx é a própria pasta da skill (`.claude/skills/pixelfx/`), pra não clonar de novo. Testado: `cd .claude/skills/pixelfx && node tools/render.mjs fire/torch` funciona.

## Limitações conhecidas
- **As 4 `pixel-art-*` (willibrandon) só funcionam com Aseprite instalado e o servidor MCP `pixel-mcp` configurado** (ferramentas `mcp__aseprite__*`). Isso não existe nas sessões na nuvem. Elas estão instaladas e ativas como o LM pediu, mas aqui não conseguem rodar. Se atrapalharem (a descrição delas dispara com "criar sprite", "ícone", etc.), é só apagar essas 4 pastas.
- **codixel** manda pedir uma imagem de referência ao usuário antes de desenhar. Isso combina com a regra do LM sobre sprites de personagem.
- O pixelfx cita um instalador opcional (`curl ... | sh`, CLI "pch"). Não rodamos e não é necessário.
- Para pôr de volta uma skill que ficou de fora do recorte, é só copiar a pasta do repositório de origem pra cá.
