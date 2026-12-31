RÁDIO 92.5 FM — PRONTA PARA O RENDER
====================================

Como subir no Render:
1. Suba esta pasta para um repositório no GitHub (coloque seus .mp3 dentro de musicas/).
   - Se musicas/ estiver vazia, o servidor sobe mesmo assim e a 92.5 FM fica só chiando.
2. No Render, crie um Web Service apontando para o repositório:
   - Build Command: npm install
   - Start Command: npm start
   (ou deixe o Render detectar o render.yaml).
3. Após o deploy, você terá:
   - Painel web: https://SEU-SERVICO.onrender.com/
   - JSON da estação: https://SEU-SERVICO.onrender.com/api/station
   - Faixas diretas: https://SEU-SERVICO.onrender.com/musicas/NOME.mp3

Como ligar no seu jogo:
- Importe o `game-client.js` (ou faça fetch em `/api/station`) usando a URL do Render.
- Se `hasTracks === false`, toque chiado no jogo.
