# Meu Controle — Vida & Fitness

App pessoal de saúde e rotina: comida, água, treino, corpo, sono, humor, hábitos, remédios,
pressão, glicemia, consultas, exames, vacinas, metas e compras. Funciona sem internet, os dados
ficam no aparelho e não há cadastro nem mensalidade. É feito com HTML, CSS e JavaScript puro,
sem etapa de compilação.

## O que mudou na versão 5.1

- **Relógio ou pulseira** (`js/relogio*.js`, `js/paginas/relogio.js`): passos, sono com fases,
  batimentos, oxigênio e atividades do Samsung Health, pela conta Google ou por arquivo. Completam o
  que a pessoa não anotou, em todas as telas. Veja [Relógio e pulseira](#relógio-e-pulseira).

## O que mudou na versão 5.0

- **Registrar por frase** (`js/entender.js`, `js/registrar.js`): no **+**, a pessoa escreve ou fala
  “almocei arroz, feijão e frango”, “jantei o mesmo de ontem”, “pressão 12 por 8”, “dormi das 23h
  às 7h”, “terça corri 5 km”, “supino 3x10 40 kg”. Também entende o que não aconteceu: “esqueci o
  remédio”, “pulei o almoço”, “não treinei”. O app mostra o que entendeu antes de gravar, e tudo é
  interpretado no próprio aparelho.
- **Tela Saúde** (`js/saude.js`, `js/paginas/saude.js`): remédios com adesão e estoque; pressão,
  glicemia, batimentos, temperatura e oxigênio com a faixa de referência; consultas com as
  perguntas a fazer; exames com a evolução de cada um; vacinas com a próxima dose; ficha médica.
- **Aviso de alergia** (`js/saude.js`): um remédio registrado que tenha o nome, ou a substância
  das marcas mais comuns, de uma alergia da ficha médica ganha um aviso no cadastro, no registro
  e na lista. Ele não conhece todas as marcas e não substitui a bula.
- **PDF para o médico** (`js/pdf.js`, `js/consulta.js`): resumo da consulta, ficha médica e
  relatórios, gerados no aparelho.
- **Tela Hoje**: o dia num arco, com a próxima coisa a fazer no meio e o botão que resolve.
- **Mais de 700 alimentos** (`js/taco.js`): Tabela Brasileira de Composição de Alimentos (TACO,
  NEPA/Unicamp), itens do USDA e 32 pratos calculados pela receita mais comum (brigadeiro,
  parmegiana, sushi), com medidas de casa (colher, concha, fatia, bife).
- **Visual novo**: tudo refeito para o celular, com o app inteiro acompanhando a cor escolhida
  (`js/cores.js`), cinco temas, letra Gabarito e gráficos próprios (o Chart.js saiu).
- **Mais leve**: a tela é atualizada só onde mudou (`js/morfar.js`), sem piscar nem perder o foco.
- **Retrospectiva** do ano (`js/retrospectiva.js`), aviso de versão nova e número de doses
  atrasadas no ícone (`js/atualizacao.js`).

Os dados das versões anteriores abrem sem conversão, e um aparelho na 4.3 continua sincronizando
com outro na 5.0.

## Como usar

**Na web (GitHub Pages):** em Settings, Pages, escolha "Deploy from a branch", `main`, `/(root)`.
Em um ou dois minutos o app fica em `https://<usuario>.github.io/<repositorio>/`.

**No computador, sem internet:** abra o `index.html` no navegador.

**Instalado, com ícone próprio:**

| Aparelho | Como instalar |
| --- | --- |
| iPhone e iPad (Safari) | Compartilhar, Adicionar à Tela de Início |
| Android (Chrome) | menu do navegador, Instalar app |
| Computador (Chrome ou Edge) | ícone de instalar no fim da barra de endereço |
| Mac (Safari) | Arquivo, Adicionar ao Dock |

> No iPhone e no iPad, o app instalado guarda os dados separado do Safari e começa vazio. Quem já
> usava pelo Safari faz um backup antes e restaura dentro do app.

Segurando o ícone do app aparecem os atalhos Registrar, Refeição, Peso e Compras.

## As telas

1. **Hoje**: o arco do dia, comida e água, a lista do que falta em ordem de horário, a semana,
   destaques e observações. Dá para escolher o que aparece e em que ordem.
2. **Corpo**: peso, medidas e composição corporal, com gráfico, tendência e fotos de evolução.
3. **Alimentação**: diário com calorias, macros e água; cardápio da semana; tabela de alimentos;
   produtos e marcas com leitor de código de barras.
4. **Treino**: treino do dia com séries, repetições e carga, descanso cronometrado, fichas, plano da
   semana, calendário e evolução de carga.
5. **Saúde**: remédios, medidas, consultas, exames, vacinas e ficha médica.
6. **Bem-estar**: sono, humor, energia, estresse, passos, hábitos, desafios e jejum.
7. **Relógio**: o que a pulseira ou o relógio mediu no dia, gráficos, atividades e a conexão. Aparece
   no menu quando a pessoa liga um relógio ou traz um arquivo.
8. **Compras**: a lista do mês (falta comprar, já tenho, comprado), modo mercado, o que tem em casa e
   os gastos.
9. **Metas e conquistas**, **Relatórios** (PDF, Excel, CSV) e **Ajustes**.

As partes conversam entre si: a refeição planejada confere o estoque, o que falta entra na lista de
compras, o que foi comprado volta para o estoque e o que foi comido sai dele. Quem exclui da lista um
item que o app pôs sozinho não o vê voltar naquele mês.

## Limites de saúde

O app **não faz diagnóstico** e não substitui um profissional. As faixas usadas para dar contexto vêm
de fontes públicas, citadas na tela: Diretriz Brasileira de Hipertensão Arterial (2025), Sociedade
Brasileira de Diabetes, Sociedade Brasileira de Pediatria (febre), American Heart Association
(batimentos em repouso) e Organização Mundial da Saúde (IMC de adultos).

Por segurança, o jejum vai até 24 horas; a calculadora de metas é só para adultos, não sugere menos
de 1.200 kcal (mulheres) ou 1.500 kcal (homens) nem perda de peso para quem já está abaixo do peso; e a meta de peso avisa
quando o ritmo passa de 1 kg por semana ou o alvo fica abaixo do IMC 18,5.

## Para a família

Cada pessoa instala no próprio aparelho e responde três perguntas na primeira vez. Há perfis prontos
(Completo, Saúde e remédios, Criança ou adolescente, Fitness), e cada parte pode ser ligada ou
desligada depois: os dados continuam guardados. No perfil de criança não aparecem peso, calorias,
dietas nem jejum.

## Avatar

Emoji, foto ou personagem de anime. As fileiras vêm de `dados/personagens.json`, um arquivo que o próprio
repositório gera toda segunda-feira pelo GitHub Actions
(`.github/workflows/personagens.yml` + `scripts/atualizar-personagens.mjs`,
dados da [AniList](https://anilist.co)). Assim a galeria abre na hora, sem
depender da velocidade das APIs de anime. Para atualizar à mão: aba
**Actions** do GitHub → *Atualizar personagens do avatar* → *Run workflow*.
Para mudar os animes, edite a lista `SERIES` do script. A busca usa a
AniList e, se ela falhar, a Jikan.

A imagem escolhida é reduzida para 256 px e guardada no próprio aparelho:
aparece sem internet e vai junto no backup. As galerias precisam de
internet; sem conexão, a tela avisa e os emojis e a foto continuam
funcionando.

## Sincronização entre aparelhos (GitHub)

Em Ajustes, **Sincronização**: "Criar conta de sincronização" pede uma chave
de acesso do GitHub (*fine-grained token*, só com **Contents: Read and
write** num repositório **privado**, ex. `meu-controle-dados`). O app gera o
**código da conta** (texto e QR code); nos outros aparelhos, "Entrar com
código" (ou "Já uso em outro aparelho" nas boas-vindas).

- Cada conta é o arquivo `contas/<id>.json` do repositório, **criptografado**
  (AES-GCM 256, gzip) com a chave que está no código. O token também viaja
  só dentro do código e do arquivo criptografado.
- Sincroniza ao abrir, ao voltar ao app, alguns segundos depois de cada
  alteração e a cada 90 s com o app aberto. Mudanças feitas em dois
  aparelhos ao mesmo tempo são juntadas registro a registro (base de três
  vias guardada em IndexedDB); se o mesmo campo mudou nos dois, vale o do
  aparelho que está sincronizando.
- "Aparelhos conectados": renomear, remover (com opção de apagar os dados
  do aparelho removido) e desconectar. "Trocar código" cria chave e arquivo
  novos e apaga o antigo: use se um aparelho for perdido. Cada envio é um
  commit: o histórico do GitHub guarda todas as versões.
- O aviso de vencimento da chave do GitHub aparece 30 dias antes; a chave
  nova vai sozinha para os outros aparelhos.
- Um aparelho que já tinha registros pode **juntar** os dele aos da conta: os registros se somam,
  e o perfil, a aparência e os ajustes continuam os da conta.
- Fica fora da sincronização: as fotos, a pasta de backup e o PIN.

## Google Agenda

Em Ajustes, **Google Agenda**, "Conectar": o app cria a agenda **Meu
Controle** na conta Google da pessoa com remédios (repetindo nos dias certos,
alerta na hora), consultas marcadas,
treinos do plano semanal (alerta 30 min antes), jejum em andamento (alerta no fim) e, se quiser, refeições planejadas dos próximos 7
dias. Mudou no app, a agenda acompanha (sozinha enquanto o acesso do Google
vale; depois aparece o botão "Atualizar Google Agenda"). A permissão pedida
(`calendar.app.created`) só dá acesso à agenda que o app cria.

Configuração (uma vez, por quem cuida do app): criar um ID do cliente OAuth
"Aplicativo da Web" no Google Cloud com a origem
`https://mmendeswse.github.io`, ativar a Google Calendar API, cadastrar os
e-mails da família como usuários de teste e colocar o ID em
`CLIENT_ID_PADRAO` (js/agenda.js).

## Relógio e pulseira

Um app que roda no navegador não fala direto com o relógio nem abre o Samsung Health ou o Conexão
Saúde do Android. Os dados chegam por dois caminhos, e dá para usar os dois:

- **Pela conta Google** (`js/relogio-google.js`): relógio → Samsung Health → Conexão Saúde → app Google
  Health → conta Google → Google Health API v4, só leitura. Na primeira vez traz 90 dias; depois, só os
  últimos. Enquanto o acesso do Google vale (1 hora), busca sozinho ao abrir; depois, um toque renova.
  A conta precisa de um perfil no app Google Health. Sem ele, o login funciona, mas a API responde 400
  `FAILED_PRECONDITION` (`ACCOUNT_NOT_LINKED`), e a tela Relógio mostra o que fazer no celular.
  Cada permissão é uma caixa na tela do Google: o que ficar sem marcar não vem, e a tela Relógio diz o
  que falta, com um botão para liberar. Cada dado tem a própria marca de até onde veio
  (`config.relogio.buscas`), então o que for liberado depois também traz os 90 dias, e um dado que
  falhar não impede os outros.
- **Por arquivo** (`js/relogio-arquivo.js`): os CSV de "Baixar dados pessoais" do Samsung Health, soltos,
  numa pasta ou em .zip. Traz o histórico inteiro, com nota do sono e estresse. É lido no aparelho.

O que muda de relógio para relógio é só o nome: qualquer um que mande dados para o Samsung Health ou para
o Google Health serve.

O Samsung Health manda para o Conexão Saúde os passos do dia, mas só a distância e as calorias dos
exercícios, e não manda os minutos ativos
([tabela da Samsung](https://developer.samsung.com/health/blog/en/accessing-samsung-health-data-through-health-connect)).
Por isso, pelo Google, a distância do dia é estimada pelos passos e pela altura, e aparece com "≈". Pelo
arquivo vêm os números exatos; o app fica sempre com o maior, para a busca seguinte não apagar o do dia.

**Regras** (`js/relogio.js`): há um registro por dia em `relogio`, com o id feito da data, então dois
aparelhos que buscam o mesmo dia não duplicam. O que a pessoa escreveu no check-in vale mais; o relógio só
completa (`BemEstar.diaCompleto`), sem criar nem mudar check-in. Uma atividade vira treino com um toque, ou
sozinha se a pessoa ligar a opção. O peso vem desligado e só entra em dias sem pesagem.

Configuração (uma vez, por quem cuida do app), no mesmo projeto do Google Agenda: ativar a **Google Health
API**, incluir em "Acesso a dados" os escopos `googlehealth.activity_and_fitness.readonly`,
`googlehealth.sleep.readonly` e `googlehealth.health_metrics_and_measurements.readonly`, e cadastrar os
e-mails da família como usuários de teste. Até 100 pessoas, não precisa da verificação do Google.

## Bloqueio com PIN

Em Ajustes, **Segurança**, cada pessoa pode criar um PIN de 6 dígitos (e
ligar Face ID ou digital, quando o aparelho tem). O app pede o PIN ao abrir
e quando volta depois do tempo escolhido (ao sair, 1, 5 ou 15 min); nada
aparece na tela antes disso. Depois de 5 tentativas erradas, há pausas cada
vez maiores.

O PIN não é guardado: fica só um resumo PBKDF2-SHA256 com sal aleatório,
numa chave do próprio aparelho que **não vai no backup**. Se esquecer o PIN,
"Esqueci o PIN" apaga os dados do aparelho (inclusive as cópias internas) e
a pessoa restaura o último arquivo de backup. O bloqueio é uma tranca de
tela, não criptografia: proteja também o celular com senha ou biometria.

## Onde ficam os seus dados

No `localStorage` do navegador daquele aparelho; fotos e cópias automáticas ficam no IndexedDB. Nada
é enviado a nenhum servidor, a não ser que a pessoa ligue a sincronização ou o Google Agenda.

1. **Proteção do navegador:** o app pede para o navegador não apagar os dados sozinho (no iPhone, vale
   para o app instalado).
2. **Cópias no aparelho:** uma por dia (as últimas 14) e uma antes de restaurar ou apagar algo.
3. **Backup fora do aparelho:** um arquivo com todos os registros. No Chrome e no Edge do computador,
   dá para escolher uma pasta (a do Google Drive, por exemplo) e o app grava sozinho. No celular é um
   toque, e a tela Hoje lembra.

Antes de restaurar, o app mostra de quando é o arquivo e quantos registros ele tem.

## Lembretes

As notificações aparecem com o app aberto ou minimizado: sem servidor, nenhum app da web consegue
acordar o celular sozinho. Para avisar com tudo fechado, use o Google Agenda ou "Pôr no calendário"
(arquivo `.ics`), nas telas de remédios e de consultas.

## Para mexer no código

```
index.html          a casca: menu, barra de baixo, janela e a ordem dos scripts
sw.js               funciona sem internet
css/                base (cores, letra, barras, janelas), componentes, telas, modulos
js/nucleo.js        datas, unidades, listas fixas          js/armazenamento.js  dados e versões
js/app.js           rotas e toques (data-acao)             js/morfar.js         atualiza só o que mudou
js/ui.js            ícones, cartões, tabelas, janelas      js/graficos.js       gráficos em SVG
js/cores.js         tons a partir da cor escolhida         js/paginas/          uma tela por arquivo
```

As regras (`alimentacao`, `compras`, `fitness`, `bemestar`, `saude`, `relogio`, `metas`, `insights`, `relatorios`)
não tocam na tela: recebem os dados e devolvem números. Cada página se registra com
`App.registrarPagina(...)`; os botões usam `data-acao` e os campos, `data-mudar` ou `data-digitar`.

**Ao publicar uma versão:** troque o número em `VERSAO_APP` (`js/app.js`), nos `?v=` do `index.html` e
em `V` do `sw.js`, e aumente o `CACHE` do `sw.js`. Quem estiver com o app aberto vê "Versão nova pronta".

### Modelo de dados (versão 2)

Uma chave no `localStorage` (`meuControle:v1`, campo `versao: 2`), com coleções ligadas por `id`:

| Coleções | O que guardam |
| --- | --- |
| `usuarios`, `config` | perfil, aparência, rotina, lembretes, alertas, áreas ligadas |
| `alimentos`, `refeicoes`, `refeicaoItens`, `favoritas`, `agua` | comida e água |
| `compras`, `estoque`, `produtos` | lista por mês, o que tem em casa, marcas |
| `fichas`, `exercicios`, `treinos`, `series`, `planoSemanal` | treino |
| `pesagens`, `medidas`, `metas` | corpo e metas |
| `bemEstar`, `habitos`, `habitoRegistros`, `jejuns` | bem-estar |
| `relogio` | um registro por dia com o que o relógio mediu |
| `remedios`, `doses`, `sinais`, `consultas`, `exames`, `vacinas`, `ficha` | saúde |

Peso atual, IMC, calorias, gastos, sequências e progresso são sempre calculados, nunca gravados. Sem
dados suficientes, as telas dizem isso em vez de estimar.

## Licenças de terceiros

Fontes Gabarito e Nunito (OFL, em `assets/fonts`); leitor de código de barras zxing-wasm (MIT, em
`js/vendor`); jsQR e qrcode-generator, para o QR code da sincronização; TACO 4ª edição, NEPA/Unicamp, e USDA
FoodData Central, para os alimentos.
