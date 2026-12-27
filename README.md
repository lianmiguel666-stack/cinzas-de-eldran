# Cinzas de Eldran

RPG de clique em 3D para celular, em um único arquivo HTML (`index.html`). Sem instalação: é só abrir o arquivo no navegador.

## ▶ Jogar agora

**[https://lianmiguel666-stack.github.io/cinzas-de-eldran/](https://lianmiguel666-stack.github.io/cinzas-de-eldran/)**

(O link funciona depois de ativar o GitHub Pages: *Settings → Pages → Deploy from a branch → main → / (root)*.)

## O que tem no jogo

- **13 classes jogáveis**, entre elas Guerreiro, Mago, Vampiro, Lobisomem, Druida, Bardo, Alquimista e a costureira Dora, com personalização de nome, cores e adornos.
- **Combate por toque** com combo, crítico, 4 magias por herói (a última é o golpe especial) e invocações de animais do Druida.
- **15 regiões** com mapa, monstros e chefes próprios, cada um com ataque especial. Monstros elite têm modificadores (Blindado, Veloz, Regenerante, Vampírico, Explosivo, Furioso).
- **Dificuldade crescente**: chefes ficam furiosos depois de 30 s, cair custa ouro, e a evolução de nível é lenta.
- **Mana** para as magias, que regenera sozinha e a cada toque.
- **Evolução de classe** em 4 formas, com bônus de atributos e visual novo em 3D.
- **Equipamento por herói** (6 espaços), inclusive peças que mudam a aparência, e armas especiais aprimoráveis com essências.
- **Runas**: minijogo de combinar peças no estilo match-3.
- **Som** sintetizado no próprio jogo (ataques, magias, monstros), com botão de ligar/desligar e controle de volume.
- Progresso salvo no navegador (`localStorage`).

## Como jogar

Abra `index.html` no navegador do celular ou do computador. O jogo carrega o Three.js e as fontes pela internet.

Também dá para publicar com o GitHub Pages: em *Settings → Pages*, escolha a branch `main` e a pasta raiz.

## Testes

Os testes automáticos usam Playwright com um renderizador 3D simulado (`tests/mock3d.js`), que não desenha os modelos de verdade. O visual real em 3D (sombreamento, contornos, texturas) precisa ser conferido num navegador.

```bash
npm install -g playwright
cd tests
node smoke2.js   # inicialização e saves antigos
node v5.js       # mapa, viagem, essências e avisos de ataque
node v6.js       # magias das 13 classes e equipamentos
node v7.js       # zonas novas, elites, mana, evolução e mapa
node v8.js       # controles de som
node match.js    # minijogo de runas
```

As capturas de tela dos testes vão para `tests/out/`.

## Tecnologia

HTML, CSS e JavaScript puros, Three.js r128 (CDN) e Web Audio API.

## Créditos

Criado por **Lian Evangelista**, com a ajuda do [Claude](https://claude.com), a IA da Anthropic, na verificação de bugs e nos testes.
