# Telão — Handoff (atualizado em 22/12/2026)

Documento para retomar o projeto em qualquer sessão nova. Leia inteiro antes de mexer.

## O que é
App web estilo Discord para um grupo de amigos: servidores com canais, transmissão de tela de jogos (com áudio), voz e chat de texto. Roda no navegador (Chrome/Edge no PC), sem backend próprio.

- **Site:** https://meutelao.vercel.app/ (o endereço antigo, guilhermewylde-stack.github.io/telao, só redireciona)
- **Repositório:** github.com/guilhermewylde-stack/telao (público; publicar = push na `main`, a Vercel publica sozinha em 1 a 2 min)
- **Cópia local:** `D:\Nova pasta\Telao` no PC do Guilherme (manter em dia junto com o repo)
- **Dono:** Guilherme (conta GitHub `guilhermewylde-stack`). Prefere tutorial completo de uma vez e respostas em português.

## Arquivos
| Arquivo | Para que serve |
|---|---|
| `index.html` | O app inteiro (HTML + CSS + JS num arquivo só) |
| `icon-192.png`, `icon-512.png`, `apple-touch-icon.png`, `favicon-64.png` | Ícones do app (marca rúnica) |
| `marca/` | Peças da marca (ícone 1024, logo horizontal, logo animado mp4) e **`marca/MARCA.md`** com cores, fonte e regras |
| `manifest.webmanifest` | Permite “Instalar como app” no Chrome |
| `avatars/` | 260 avatares de usuário (10 pacotes) + 46 brasões de servidor (`avatars/brasoes`), em SVG |
| `CREDITOS.md` | Autores e licenças dos avatares (obrigatório manter, CC BY) |
| `LEIA-ME.md` | Manual para os usuários |
| `HANDOFF.md` | Este documento |

Fora do repo: `D:\Nova pasta\Diagnostico Rede\Diagnostico-Rede.bat` (diagnóstico de rede para Windows; híbrido .bat + PowerShell; só lê, não altera nada; se o WoW estiver logado, detecta o servidor do jogo sozinho).

## Arquitetura
- **WebRTC P2P em malha** via **PeerJS 1.5.4** (arquivo em `lib/`). Sinalização no servidor público gratuito `0.peerjs.com`.
- **STUN** do Google + **TURN** Open Relay/Metered (conta do Guilherme, app `meutelao`, chave só na Vercel, em `METERED_API_KEY`, plano **Free 20 GB/mês**). Painel: dashboard.metered.ca. O TURN é necessário para pelo menos um amigo que está atrás de **CGNAT** da operadora.
- **Porteiro (diretório):** por servidor existe um peer com ID fixo `telao-v7-srv-<código>`. O primeiro que entra assume; se ele sair, outro assume sozinho. Cada membro manda `list` a cada 5 s (nome, canal, ao vivo, jogo, configuração do servidor) e recebe `peers` (todos do servidor + configuração mais nova). Quem some há mais de 30 a 40 s sai da lista.
- **Malha por canal:** cada um conecta (DataConnection) só com quem está no **mesmo canal**. Voz = chamadas de áudio entre todos do canal. Transmissão = sob demanda (o espectador pede `watch`, quem transmite liga com o vídeo).
- **Configuração do servidor** (nome, ícone, canais) é replicada: vence o maior `ts`. Viaja no `list`/`peers` do porteiro e por `cfg` direto no canal.
- **Persistência local** (localStorage do navegador): servidores salvos, último servidor/canal, apelido, avatar, jogo, tema, qualidade, layout. Abrindo o site, entra direto no último canal.
- **Convite:** `#s=<código>&n=<nome>&i=<ícone>`. Link de canal: `#s=<código>&c=<canal>`.

### Mensagens (DataConnection)
`hello` (v, name, ch, avatar, voice, live, muted, q, game) · `state` · `chat` · `cfg` · `watch` · `unwatch` · `bye` · `ping`. Ao porteiro: `list` → resposta `peers`. Chamadas de mídia: `metadata.kind` = `voice` ou `screen`.

## Funções (v8)
- Servidores fixos com canais (criar, renomear, excluir canal; nome e ícone do servidor; trocar código e levar todos; sair do servidor). Barra de servidores à esquerda.
- Transmissão: 480p até nativa, 30/60 fps, taxa de bits automática ou manual (muda ao vivo); áudio do sistema em estéreo; **🔄 Trocar fonte** sem derrubar quem assiste (replaceTrack; se mudar de “sem áudio” para “com áudio”, religa a chamada do espectador).
- Assistir várias transmissões; layouts Grade/Destaque, arrastar para reorganizar, 📌, tela cheia, Picture in Picture, volume por vídeo.
- Voz com mutar/ensurdecer, indicador de fala, escolha de microfone, volume por pessoa.
- Perfil: apelido; avatar = pacote pronto (`{t:'pack', v:'rpg/dragon-head'}`), foto (JPEG 128 px em data URL, só vai para quem está no mesmo canal) ou emoji + cor. Avatares de pacote e emoji também aparecem para quem está em outros canais (vão no `list` do porteiro, campo `av`).
- Jogo atual: ao começar a transmitir sem jogo definido, aparece a barra “O que você está jogando?” com os últimos jogos (`telao-recent-games`) e populares; clicar no jogo embaixo do próprio nome reabre. **O Chrome não informa o título da janela transmitida** (o rótulo do track vem como `window:ID` ou `screen:ID`), então o reconhecimento automático por `findGame(track.label)` quase nunca acerta; ficou só como tentativa. **Ícones dos jogos:** são os ícones oficiais dos sites de cada jogo, carregados na hora pelo serviço de favicons do Google (`google.com/s2/favicons?domain=...&sz=64`) ou do DuckDuckGo (`icons.duckduckgo.com/ip3/<domínio>.ico`, quando `src:'d'`). Não ficam salvos no repositório. Cada jogo em `GAMES` tem o domínio `d`; jogo sem domínio ou digitado à mão usa um controle genérico. Para incluir um jogo, adicionar `{k: /regex/i, n: 'Nome', d: 'site-oficial.com'}`.
- Pacotes de avatar: gerados com `@iconify-json/game-icons` (RPG, CC BY 3.0) e `@dicebear/collection` 9.x (pixel-art CC0, adventurer CC BY 4.0, bottts livre, fun-emoji CC BY 4.0, big-ears CC BY 4.0). A lista fica embutida em `AVATAR_PACKS` no `index.html`; para acrescentar, gerar os SVGs em `avatars/<pacote>/` e atualizar a constante e o `CREDITOS.md`. Não usar arte de personagens de jogos (direitos autorais).
- Marca (v9): ícone e logo rúnicos criados pelo Guilherme no Gemini; tema **Rúnico** é o padrão (violeta `#8B7CF6`, ciano `#67D4F5`, bronze `#C89B52`, fundo `#0B0C12`); fonte **Cinzel** (Google Fonts) nos títulos; logo animado como **abertura única por sessão** (aparece esmaecido no centro e some; clique pula; controle em `sessionStorage['telao-splash']`). Favicon e ícone da barra usam o ícone **inteiro** (o recorte ficou estranho). Ver `marca/MARCA.md`.
- Temas: Rúnico (padrão), Escuro, Meia-noite, Roxo, Neon, Vinho, Claro + cor de destaque.
- Avisos de versão antiga, indicador “⚠️ rede” para quem não conecta, “v7 · TURN” no topo quando o TURN carregou.

## Dono, admins e moderação (v11)
- **Identidade:** cada navegador gera um par de chaves ECDSA P-256 (`localStorage['telao-id']`); `uid` = 9 bytes do SHA-256 da chave pública. Vai no `hello` (`uid`, `pub`) e no `list` do porteiro. Limpar o navegador = identidade nova (o banimento pode ser contornado assim; é a limitação de não ter servidor central).
- **Configuração do servidor assinada:** campos `owner`, `admins[{u,n}]`, `bans[{u,n}]`, `lock`, mais `by` (chave pública de quem editou) e `sig`. `cfgAllowed(atual, nova)` decide: dono só muda se não havia dono (reivindicação, `/dono`); só o dono mexe em admins; admins mexem em banidos, trava e troca de código; com `lock`, só admins mudam nome, ícone e canais. A primeira configuração que um recém-chegado vê é aceita se a assinatura for válida (confiança no primeiro contato, como no convite). O porteiro também valida antes de repassar.
- **Comandos de admin:** mensagem `{t:'admin', act, target(uid ou '*'), arg, srv, ts, by, sig}`; o alvo verifica assinatura, se quem mandou é admin e se tem menos de 2 min. Ações: `kick`, `mute`/`unmute` (silêncio forçado, o alvo não consegue desmutar), `stopstream`, `move` (canal), `clear` (canal inteiro). Para quem está em outro canal abre uma conexão temporária com `metadata.kind='admin'`. Banir = `bans` na configuração + `kick`; banidos são barrados pelo porteiro e por todos.
- **Interface:** etiquetas DONO/ADMIN, botão ⋮ ao lado do nome (só para admins), painel em ⚙️ › Servidor › Administração, e comandos no chat: `/ajuda /dono /kick /ban /desban /mute /desmute /parar /mover nome canal /admin /desadmin /limpar /trancar /destrancar`.
- Servidores criados antes da v11 não têm dono: o criador deve usar **/dono** (ou o botão “Tornar-me dono”) primeiro, antes que outro faça.
- **Ícone do servidor:** `icon` pode ser emoji, `pack:<pacote>/<item>` (brasões e pacotes de avatar) ou `img:data:image/jpeg;base64,...` (upload 64 px, até ~14 KB). Servidores novos começam com `pack:brasoes/crown`.
- **Marca nos ícones:** favicon e barra lateral usam `marca/emblema-*.png` (emblema com fundo transparente tirado do logo); `icon-192/512.png` são o emblema num bloco escuro arredondado com brilho violeta.

## Chat, atalhos e notificações (v12)
- **Histórico:** cada navegador guarda as últimas 200 mensagens por canal (`localStorage['telao-hist:<servidor>:<canal>']`, mensagem = `{id, ts, uid, name, av, text}`; foto não vai, só avatar de pacote/emoji). Quem entra no canal pede `histreq` ao primeiro que conectar e recebe `hist` (até 100 mensagens); junta sem repetir pelo `id`. Avisos do sistema não ficam salvos. `/limpar` apaga o histórico do canal em todos que estão online (quem estava offline mantém o seu e pode reenviar).
- **Menções:** `@apelido` destaca a mensagem em dourado, toca o aviso e gera notificação.
- **Atalhos** (só com o Telão em foco): `S.keys` = mutar Ctrl+Shift+M, ensurdecer Ctrl+Shift+D, transmitir Ctrl+Shift+S, apertar para falar V (configuráveis em ⚙️ › Atalhos; Backspace apaga, Esc cancela). Apertar para falar: microfone só abre enquanto a tecla está segurada; perder o foco solta.
- **Fora do foco (jogando):** Media Session: `togglemicrophone` e `hangup` (botões que o Chrome mostra na janela flutuante ⧉) e, se ativado, a tecla ⏯ do teclado (`play`/`pause`) alterna o microfone; para isso toca um áudio silencioso enquanto a pessoa está na voz, o que pode tirar a tecla do Spotify/YouTube.
- **Notificações do Windows** (Notification API, só quando o Telão está em segundo plano): entrou na voz do meu canal, começou a transmitir (qualquer canal, via porteiro), menção, e opcionalmente toda mensagem. Preferências em `telao-notif`.

## Regras ao alterar
1. **Sempre aumentar `APP_VERSION` no `index.html` e o número em `version.json`** (o mesmo) a cada publicação. Quem estiver com o Telão aberto recebe o botão “Atualizar agora”.
2. Mudou o protocolo de forma incompatível? Troque também `CONFIG.ID_PREFIX` (ex.: `telao-v8-`), senão versões diferentes se misturam.
3. Manter tudo em um `index.html` (sem build). Sem dependências além do PeerJS.
4. Publicar: commit e push na `main` do repo; atualizar a cópia em `D:\Nova pasta\Telao`.
5. Não colocar chaves/segredos no repo (ele é público).

## Como testar sem os amigos
Servidor PeerJS local + Chrome headless com três perfis (contextos) separados:
```
npm i peer@1 peerjs@1.5.4
node -e "require('peer').PeerServer({port:9000,path:'/',host:'127.0.0.1'})"
```
Servir uma cópia do `index.html` com `peerjs.min.js` local e `PEER_OPTIONS` apontando para `host:'127.0.0.1', port:9000, secure:false`. Playwright com `--use-fake-ui-for-media-stream --use-fake-device-for-media-stream --auto-select-desktop-capture-source="Entire screen"` testa até transmissão e troca de fonte. Em 18/12 passaram: entrada por convite, malha de 3, chat, avatar, troca de canal com presença, renomear servidor/criar canal sincronizando entre canais, transmissão + assistir + trocar fonte, reentrada automática após recarregar.

## Histórico de problemas resolvidos
- “Fantasmas” na lista: entradas velhas no porteiro. Resolvido com limpeza por tempo.
- Dois amigos não se viam: CGNAT. Resolvido com TURN.
- Consumo alto do TURN e lag/quedas no WoW de um amigo: era o **Cloudflare WARP (Cloudflare One Client)** instalado. Desinstalado, parou. A latência dele de ~185 ms até o reino é rota/distância até os EUA (portal US), não problema do PC.
- Conta Metered estava no plano Trial de 500 MB: trocar para **Free 20 GB** (Select Plan no card Free).

## Ideias para depois (backlog)
- Detectar o jogo de verdade exige app desktop (Electron/Tauri) lendo o processo; o navegador não permite.
- Permissões (dono/moderador), senha no servidor.
- Servidor PeerJS próprio (Render/Fly) se o `0.peerjs.com` ficar instável.
- SFU (servidor de mídia) se o grupo crescer e muitos assistirem a mesma pessoa em alta qualidade.
- App desktop (Electron) para detectar o jogo pelo processo, mesmo transmitindo a tela inteira.


## v13 — Mudança de endereço (Vercel)
- `CONFIG.NEW_HOME`: vazio = nada muda. Preenchido (ex.: `https://xxx.vercel.app/`), quem abrir o endereço **github.io** é redirecionado para lá levando todos os `telao*` do localStorage, compactados (gzip + base64url), em `#import=...`. O convite `#s=...` é preservado.
- No destino, `maybeImportFromHash()` grava os dados (mescla: servidores por `ts` maior, histórico por `id`), limpa o hash e segue o boot normal.
- Configurações → "Meus dados": baixar/restaurar cópia em JSON (contém a chave de dono/admin).
- `vercel.json`: HTML e manifest com `no-cache` (atualização chega sem Ctrl+F5); avatares e marca com cache de 7 dias.
- O GitHub Pages continua no ar só como ponte de redirecionamento.

## v14 — Endereço oficial: https://meutelao.vercel.app/
- Projeto Vercel `meutelao` ligado ao repositório (deploy automático a cada push no `main`).
- `NEW_HOME` ligado: o GitHub Pages agora só redireciona para a Vercel levando os dados. Não desligar o Pages.

## v15 — Rede, fotos e chat
- **Qualidade da conexão**: a cada heartbeat (5 s), `measureNet()` lê `getStats()` da conexão de dados de cada membro (par de candidatos selecionado: RTT e se é `relay` = TURN) e, se houver voz/transmissão com a pessoa, a perda de pacotes do `inbound-rtp`. `S.netq` → `netIcon()` na lista (barras verde/amarela/vermelha; "T" = via TURN).
- **Fotos em todos os canais**: cache local por uid em `telao-photos` (máx. 60). O `list` ao porteiro leva `ph` (hash da foto); quem vê alguém com `ph` que não tem no cache abre conexão temporária `metadata.kind='photo'` e recebe `{t:'photo', av}`. `avFor(av, uid, ph)` decide o que mostrar (lista de outros canais, pendentes e histórico do chat).
- **Reações**: `{t:'react', mid, e, on}`; ficam na mensagem do histórico (`r: {emoji: [uids]}`), sincronizadas junto com o `hist` (união). Emojis permitidos em `REACTS`.
- **Digitando…**: `{t:'typing'}` no máximo a cada 3 s; some após 5 s ou quando a mensagem chega.

## v16 — Correções de voz, vídeo e segurança dos dados
- **Voz se religa sozinha**: `healVoice()` (a cada 2 s) liga para quem está na voz e sem chamada. Antes, trocar de canal ou cair a conexão deixava as pessoas "na voz" sem áudio. Quem tem o menor id liga; o outro só liga depois de ~8 s.
- Trocar de canal mantém mutado/ensurdecido e respeita o silêncio imposto por admin.
- **Transmissão se religa**: `healStreams()` pede o vídeo de novo (até 6 vezes) se a chamada cair e a pessoa seguir ao vivo; `resumeWatch` volta a assistir quando a pessoa reconecta.
- **Importação por link** (`#import=`): pede confirmação (exceto vindo do github.io) e, se já existe identidade no navegador, só soma servidores e histórico. Restaurar por arquivo pergunta antes de trocar a identidade.
- **Relógio**: configuração com data mais de 1 h no futuro é recusada (`newerCfg`), e editar sempre gera data maior que a atual.
- **Interface**: `setHtml()` só mexe no DOM quando o conteúdo muda; as barrinhas de rede são atualizadas à parte (`updateNet`).
- PeerJS passou a ser servido do próprio site (`lib/`).
- **Testes**: `cd tests && npm install && npx playwright install chromium && npm test`.

## v17 — Vídeo mais leve, upload, TURN e atualização
- **Codec** (`S.codec`): em "Automático", `pickCodec()` pergunta ao navegador (`mediaCapabilities`) se H.264 é acelerado por hardware; se for, `preferCodec()` o põe na frente do SDP. Senão fica o padrão (VP8). O nome do bloco "Sua transmissão" mostra o codec e se é placa de vídeo ou processador.
- **Limite total de upload** (`S.upMbps`): `viewerKbps()` divide 90% do valor entre os espectadores e `retuneAll()` redistribui quando alguém entra ou sai.
- **Versão nova**: `version.json` é conferido ao entrar, a cada 15 min e quando aparece alguém com versão maior. "Atualizar agora" recarrega e volta para a voz (`telao-revoice`).
- **Prova de identidade** (`pf`): cada um assina o próprio id de conexão; vai no `hello` e no `list`. Sem prova válida não aparece etiqueta DONO/ADMIN, e da v17 em diante o `uid` é recusado. Limitação: banido ainda volta limpando o navegador.

### Chave do TURN
- Fica só na Vercel (`METERED_API_KEY`, ambiente Production) e é usada por `api/turn.js`. Para trocar: criar credencial nova em dashboard.metered.ca, atualizar a variável, fazer Redeploy, conferir `api/turn` = 200 e só então apagar a antiga.
- As prévias de branch não têm a variável, então rodam sem TURN (quem está atrás de CGNAT pode não conectar nelas).

## v18 — Celular, chat e voz
- **Celular** (até 760 px): uma tela por vez com abas embaixo (`#mobTabs`, `data-pane` no `#app`: `chans`, `stage`, `chat`). Transmitir fica escondido (`canShare`).
- **Mensagem**: ganhou `img {h,w,H}`, `re {id,name,text}`, `ed` (hora da edição) e `del`. Novas mensagens de dados: `edit`, `del`, `imgreq`, `img`; o `chat` com imagem leva `data`. Só o autor edita; autor e admins (com prova de identidade) apagam. Apagada vira marca `del` para o histórico de outro não trazê-la de volta.
- **Imagens**: reduzidas antes de enviar (até 1600 px), guardadas no IndexedDB `telao-img` (300 mais novas), conferidas pelo SHA-256 (`h`). Quem não tem pede às pessoas do canal. Não entram na cópia de "Meus dados".
- **Não lidas**: o `list` leva `lm` (hora da última mensagem do canal), o porteiro repassa e `telao-read:<servidor>` guarda até onde li. Limitação: só acende se houver alguém online naquele canal. No canal atual, `S.unseen` conta o que chegou com o chat fora da vista (título e botão 💬).
- **Voz**: volume por pessoa até 200% (`telao-vols`, por uid; acima de 100% passa por um GainNode) e escolha da saída de som (`telao-out`, `setSinkId`).
- O histórico recebido de outra pessoa passou a ser conferido na v19 (mensagens assinadas).

## v19 — Voz, qualidade por espectador e mensagens assinadas
- **Mensagens assinadas**: `k` (chave pública "x.y") e `s` (assinatura de `msgBody`: servidor, canal, id, hora, autor, nome, texto, imagem, resposta, edição). Apagada = `db`, `ds`, `da` (quem apagou, assinatura, hora), pelo autor ou por admin atual. `edit` e `del` levam a mensagem inteira em `m`. Avatar e **reações não são assinados**.
- Assinatura inválida é descartada. Mensagem sem assinatura vinda do `hist` (anterior à v19) entra com `nv` e o aviso "não verificada", e nunca altera o que já existe. Tudo passa pela fila `queued()` para manter a ordem.
- Mudou algo em `msgBody`/`sanitizeMsg`? As assinaturas antigas deixam de conferir: acrescente um campo de versão em vez de alterar os atuais.
- Edição e exclusão feitas por quem ainda está na v18 são ignoradas pela v19. A prova de identidade agora vale para qualquer versão.
- **Qualidade por espectador**: quem assiste manda `want {h}` (altura em pixels do vídeo na tela; 0 = máxima; 180 com o Telão escondido); quem transmite aplica `scaleResolutionDownBy` em passos (`STEPS`) e reduz a taxa. `shareUpload()` dá a sobra do limite de upload a quem precisa. Desliga em ⚙️ › Transmissão (`telao-adapt`).
- **Painel 📊**: `sampleCall()` mede, `verdictOut`/`verdictIn` dizem a causa e `diagFix` age. Quem transmite avisa os espectadores com `lim {r: cpu|bandwidth}`.
- **Jogo mais baixo quando alguém fala**: `duckTick()`, intensidade em `telao-duck` (padrão Médio = 45%).
- **Microfone**: `openMic()`; com sensibilidade (`telao-gate`, em dB; -60 = desligada, o padrão) o som passa por um AudioWorklet com 30 ms de antecipação para não cortar o começo da fala. Teste de microfone em ⚙️ › Áudio.

## v20 — Chave do TURN fora do código
- Removido o endereço direto da Metered; só `api/turn`, com uma segunda tentativa. A chave antiga continua no histórico do Git, por isso precisa ser apagada na Metered.

## v21 — Clipes e agenda
- **Clipes** (`telao-clips`, desligado por padrão, só no computador): `syncClips()` mantém um `MediaRecorder` (WebM VP8+Opus) por vídeo aberto. `clipBuffer()` lê o WebM e guarda os blocos na memória, descartando até o quadro-chave anterior aos últimos 30 s (teto de 90 MB por vídeo); `buildClip()` monta um WebM novo com duração e índice. O clipe pode sair alguns segundos maior que 30, porque só começa em quadro-chave.
- Só o som da transmissão entra no clipe; vozes não são gravadas (decisão de privacidade). Quem transmite vê "Fulano salvou um clipe da sua transmissão".
- Com clipes ligados, quem assiste pede no mínimo 720p, mesmo com a janela pequena ou escondida. Codificação é no processador. H.264 pela placa foi testado e descartado: o Chrome gera MKV, que abre em poucos lugares.
- **Agenda** (`telao-agenda:<servidor>`): jogatinas (`evBody`) e respostas (`rsBody`) assinadas por quem fez; cancelar vale para o autor ou admin e não tem volta. O porteiro manda o resumo `agh` no `peers`; se difere, as listas são trocadas (`{t:'agenda', list}`) e juntadas por `mergeAgenda()`. Some 12 h depois do horário.
- Lembretes: `agTick()` (15 min antes e na hora, em todos os servidores salvos), só com o Telão aberto; `evIcs()` gera arquivo de calendário.
- Trocar o código do servidor leva só as jogatinas de quem estava online (`moveAgenda`), e as respostas dos outros se perdem.
