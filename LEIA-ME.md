# Telão — transmissão de tela entre amigos

App de uma página só (index.html). Roda no Chrome ou no Edge, sem instalar nada e sem servidor próprio.

## Como funciona
- O vídeo, a voz e o chat vão **direto de um computador para o outro** (WebRTC), sem passar por servidor.
- Para os computadores se acharem, o app usa o servidor gratuito do PeerJS (0.peerjs.com). Ele só faz a "apresentação"; não vê o conteúdo.
- Cada sala é identificada pelo código. Quem abre o mesmo código entra na mesma sala.

## Testar agora (sem hospedar)
1. Dê dois cliques no `index.html` (abre no Chrome/Edge).
2. Digite seu apelido, deixe a sala em branco ou gere uma com 🎲 e clique em Entrar.
3. Mande o arquivo `index.html` para os amigos (WhatsApp, Drive) junto com o **código da sala**. Cada um abre o arquivo no próprio PC e entra com o mesmo código.

## Hospedar com link (recomendado, de graça)
Assim os amigos só clicam no link de convite.

**Opção A, Netlify Drop (2 minutos):**
1. Acesse https://app.netlify.com/drop e crie uma conta grátis.
2. Arraste a pasta `Telao` para a página.
3. Pronto: ele gera um endereço tipo `https://nome-aleatorio.netlify.app`. Em "Site settings" dá para trocar o nome.

**Opção B, GitHub Pages:**
1. Crie um repositório público (ex.: `telao`) na sua conta do GitHub e suba o `index.html`.
2. Settings → Pages → Branch `main` / pasta `root` → Save.
3. O site fica em `https://SEU-USUARIO.github.io/telao/`.

Dentro da sala, o botão **"Copiar link de convite"** já gera o link com o código da sala.

## Virar "app" na barra de tarefas
No Chrome, com o site aberto: menu ⋮ → Transmitir, salvar e compartilhar → **Instalar página como app** (ou "Criar atalho" marcando "Abrir como janela"). Ele ganha ícone próprio e abre em janela separada, como um programa.

## Uso
- **Transmitir tela:** escolha a qualidade e clique em "Transmitir tela".
  - Para enviar o **som do jogo**, escolha **Tela inteira** e marque **"Compartilhar áudio do sistema"**. Transmitindo só uma janela, o Chrome não manda áudio.
  - Jogo em tela cheia exclusiva às vezes fica preto: use "janela sem bordas" no jogo.
- **Assistir:** quando alguém está AO VIVO, aparece o botão "Assistir". Dá para assistir várias pessoas ao mesmo tempo. Dois cliques = tela cheia. Barra embaixo do vídeo tem volume do jogo.
- **Voz:** "Entrar na voz", com mutar e ensurdecer. O contorno verde no avatar mostra quem está falando.
- **Use fone de ouvido** para não dar eco.

## Limites (importante)
- **Upload de quem transmite:** cada espectador recebe uma cópia direto de você. Valores aproximados por espectador: 480p30 ≈ 1,5 Mbps · 720p60 ≈ 4 Mbps · 1080p30 ≈ 5 Mbps · 1080p60 ≈ 8 Mbps. Com 4 amigos em 1080p60 são ~32 Mbps de upload. Para grupos de até uns 5 a 6 vai bem.
- **Redes restritas:** em algumas redes (internet móvel com CGNAT, redes corporativas) a conexão direta falha e o amigo fica em "Conectando…". A solução é um servidor **TURN**. Dá para criar um grátis em https://www.metered.ca/stun-turn (plano gratuito) e colar os dados no `index.html`, no bloco `iceServers` (há um exemplo comentado lá).
- **Servidor de apresentação:** o 0.peerjs.com é gratuito e às vezes fica lento. Se der problema frequente, dá para subir um servidor PeerJS próprio (ex.: no Render, grátis) e preencher `host`/`port`/`path` no `CONFIG`.
- **Privacidade da sala:** não há senha. Quem souber o código entra. Use códigos aleatórios (botão 🎲).

## Trocar o nome
No topo do `<script>`, em `CONFIG`, mude `APP_NAME`. O logo aparece em três lugares no HTML (procure por `Tel<span>ão</span>`) e no `<title>`.
