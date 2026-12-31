RÁDIO 92.5 FM — PASTAS POR CANTOR (RENDER)
=========================================

Estrutura esperada em musicas/:
  musicas/
    Nome do Cantor/
      nome_da_musica.mp3
      outra-musica.mp3

O que o servidor faz automaticamente:
- Lê subpastas dentro de musicas/ de forma recursiva.
- Usa o nome da pasta como `artist` (cantor). Se você renomear a pasta,
  o cantor muda automaticamente na próxima leitura de /api/station.
- Pega o nome do arquivo (sem extensão e trocando _ e - por espaço) como `title`.
- Se musicas/ estiver vazia, `hasTracks` volta `false` e a 92.5 FM fica só chiando.
