# Power Kids 🚀

Aplicativo cristão infantil em português: Expo SDK 54, React Native, TypeScript e Expo Router, compatível com Web, Android e iOS. Esta base foi reconstruída no repositório inicialmente vazio `souarthurlopes/kids`, a partir dos recursos e tipos da demonstração anterior. Não é uma cópia integral dos arquivos antigos: parte deles não pôde ser recuperada da Vercel.

## Executar

```sh
npm ci
npm run web
# Expo Go compatível com SDK 54 ou development build
npm start
```

Sem variáveis, inicia uma demonstração com dados fictícios. Pais, Professores e Modo Kids são exploráveis sem login. A chave `powerkids-demo-v1` foi mantida para ler crianças, preferências, progresso, presença e observações já salvos no mesmo navegador e domínio. Faça uma cópia desses dados antes de migrar dados importantes. Lições e rascunhos demo persistem neste dispositivo; marcações de rotina são temporárias.

## Identidade visual

Logo original JPEG 1280 × 720 em `assets/brand/power-kids-original.jpeg`, extraída do ZIP fornecido e preservada sem redesenho. `BrandLogo` mantém a proporção. A paleta usa amarelo, azul, vermelho, roxo e turquesa; fundos suaves e botões roxos escuros preservam a leitura. Contrastes principais de texto ≥ 4,5:1. Não há competição. A autenticação usa animações curtas com redução de movimento.

## Funcionalidades

- Dashboards por perfil, seleção de criança e navegação inferior adaptável.
- Lições criadas pelos professores: rascunho, edição, publicação por turma, atividade, referência bíblica opcional e conclusão por criança. Nenhuma lição pronta é carregada.
- CAA: 21 cartões iniciais, frase, voz, velocidades, vozes em português disponíveis, cartões e categorias personalizados persistentes.
- Kids: jogo de bondade sem pontuação e rotina visual; retorno a adultos disponível somente na demonstração.
- Família: consentimento no cadastro de criança, avatar, progresso e envio do boletim escolar em PDF/foto.
- Professor: turmas autorizadas, planejamento, lista de alunos com progresso, boletins, observações e presença por data; responsável consulta o histórico.
- Acessibilidade: texto ampliado, alto contraste, redução de estímulos e alvos de toque de pelo menos 48 px nos botões.
- Formulários de login, cadastro de responsável, recuperação e troca de senha, integrados ao Supabase quando configurado.

## Supabase

**Projeto Kids publicado:** a integração usa `power_kids`, preservando a estrutura antiga de `public`. As migrações de implantação já foram aplicadas. Consulte [a configuração real, as URLs de autenticação e os limites](docs/supabase-production.md) antes de alterar o banco. As instruções genéricas abaixo são para projetos novos com a estrutura original em `public`.

Copie `.env.example` para `.env` e informe URL e chave pública anon do seu projeto. Nunca use `service_role` no aplicativo. Configure as URLs de recuperação Web `/reset-password` e `powerkids://reset-password` no Supabase. Recuperação PKCE deve abrir no navegador/dispositivo que fez a solicitação. SMTP e confirmação de e-mail exigem configuração do projeto.

**Projeto novo:** execute `supabase/migrations/001_initial.sql`, depois `supabase/migrations/002_publish_lessons.sql` e `supabase/migrations/003_school_reports.sql` e `supabase/migrations/004_daily_family_updates.sql`. **Banco anterior:** não execute essa migração como atualização; compare o esquema antes. Não foi aplicada nenhuma migração remota nesta entrega.

O trigger só cria responsáveis. Instituições, perfis de professores, turmas e matrículas são provisionados administrativamente com autorização do responsável; não há tela administrativa. Professores só leem crianças de turmas e instituições autorizadas. Presença exige matrícula composta; responsáveis leem seus próprios filhos. RLS de perfil não permite alterar função pelo cliente.

## Pendências e limites

Contas reais, e-mail, recuperação, RLS entre instituições e sincronização dependem de um Supabase configurado e ainda precisam de testes de integração. Mensagens e notificações reais não foram implementadas. A publicação em contas reais exige a migração `002_publish_lessons.sql` e as matrículas autorizadas na turma. Voz audível e vozes instaladas precisam de verificação no dispositivo; o teste automatizado apenas intercepta a chamada de fala.

Bundles JavaScript/Hermes de Android e iOS foram exportados; os aplicativos nativos ainda não foram compilados ou testados em aparelhos. Não há PIN seguro na demonstração: usa desafio simples e recarregar volta ao adulto sem dados reais. Na conta real, o Modo Kids não oferece troca para adultos; a rota anterior de senha do responsável foi desativada nesse modo. Isso não substitui controle do dispositivo. Sessões usam AsyncStorage: avaliar armazenamento seguro antes de produção nativa.

Antes de trabalhar com crianças reais: política de privacidade, retenção, revogação, exportação/exclusão, autorização institucional e atendimento ao titular. Consentimento registrado é uma base técnica, não uma declaração de conformidade LGPD. Não há telemetria de negócio, publicidade, ranking ou chat infantil.

## Verificações

```sh
npm run typecheck
npm test
EXPO_NO_TELEMETRY=1 npm run build:web
npm run test:e2e
```

Playwright usa Chromium em `/usr/bin/chromium`, servidor estático de testes na porta 3000 e larguras de celular/desktop. Ajuste esse caminho para outro ambiente. Os testes cobrem logo original carregada, quebra de saudação, progresso isolado, CAA e fala interceptada, confirmação adulta, atividade e rotina, observações e presença persistentes. Leitores de tela e teclado móvel ainda precisam de auditoria manual.

Não há credenciais no repositório. A pasta `dist` é gerada. A publicação anterior foi preservada durante a reconstrução; uma nova versão deve ser validada antes de substituir o link público.

### Integração da marca e espaçamentos

Cabeçalho único com logo e conta, fundo neutro contínuo com composição escura da logo (arquivo original intacto), cartões sem bordas decorativas e espaços reduzidos. Histórico e planejamento lado a lado no professor; lições compactas no celular. Botões mantêm altura mínima de 48 px. A composição da imagem ainda exige conferência em builds nativos.

## Bíblia por API

O app usa [bible-api.com](https://bible-api.com/) com a tradução **Bíblia Portuguesa Mundial**, identificador `bpm`, idioma Português (Brasil). A licença retornada no endpoint da tradução é `Public Domain`; a tela identifica edição, provedor e fonte. Esta integração é independente do plugin Bible Expert do ChatGPT.

Acesso em **Abrir Bíblia**, disponível em todos os perfis, ou **Ler passagem na Bíblia**, nas lições. O leitor tem 66 livros, capítulos, versículos numerados, intervalos das lições, anterior/próximo e leitura por voz. Recontos infantis continuam identificados separadamente; a API não reescreve o texto bíblico. O catálogo estático usa IDs e nomes consultados no provedor; a resposta de cada capítulo é validada quanto à edição, livro, capítulo e números de versículo.

Não exige chave, conta ou configuração do Supabase. O endpoint HTTPS é fixo; as consultas enviam apenas edição, livro e capítulo, sem nomes, IDs de crianças, diagnósticos ou tokens de conta. O provedor pode registrar informações técnicas de rede, como IP, de acordo com a política publicada no site. Não há busca automática de texto enquanto o leitor está fechado.

Cache local independente dos dados familiares: `powerkids-bible-bpm-v1`, no máximo 12 capítulos consultados, validade de 24 horas. Consultas simultâneas ao mesmo capítulo são deduplicadas. Após expirar, tenta atualizar; se houver falha, exibe a cópia anterior com aviso e data. Não é uma Bíblia inteira offline. Sem cache, mostra erro e permite tentar novamente; nunca usa um texto inventado como fallback. Timeout de 10 segundos. O limite publicado pelo serviço é 15 consultas a cada 30 segundos por IP, sujeito a mudanças. Não há coleta em massa nem garantia de disponibilidade do serviço.

Testes de serviço: validação, tradução incorreta, capítulo incorreto, intervalos, consultas concorrentes, cache, falha de rede, timeout e limite HTTP 429. Testes de interface usam respostas explicitamente fictícias de teste para simular rede e cache; consultas reais são verificadas separadamente. Áudio audível ainda depende do dispositivo.

## Publicação de lições

Professores → Planejar aula: selecione uma turma, preencha título e texto e, opcionalmente, referência bíblica e atividade. Salve como rascunho ou publique. A lista permite editar, publicar, retirar publicação e abrir prévia. Rascunhos não aparecem para pais/crianças. A aba Lições permanece vazia até a primeira publicação autorizada; as três lições fixas anteriores foram removidas, sem apagar o progresso antigo. O cartão da Bíblia foi movido para logo abaixo da saudação na tela inicial.

Em demonstração, as lições são salvas no navegador/dispositivo em `powerkids-demo-v1`, compartilhadas entre os perfis fictícios da turma demo. Não são transmitidas a outros dispositivos. Em contas reais, publicações são armazenadas em `lesson_plans`; apenas professores da turma podem escrever, e responsáveis leem publicações de turmas onde seus filhos estejam matriculados. A interface filtra também pela criança selecionada. Prévia de rascunho é exclusiva do professor.

**Banco já configurado com o esquema anterior:** execute apenas `supabase/migrations/002_publish_lessons.sql`. Planejamentos existentes viram rascunhos, sem publicação automática. A migração adiciona `activity`, `scripture`, `published_at` e a política de leitura dos responsáveis. Nenhuma migração foi executada remotamente nesta entrega. Testes reais de RLS com contas de instituições diferentes continuam pendentes.

Em contas reais, a lista é atualizada ao voltar à tela e também pelo botão Atualizar lições. Não há assinatura em tempo real; alterações de outro dispositivo aparecem após atualizar ou reabrir a área de lições.

## Autenticação com identidade Power Kids

A rota `/auth` usa um cenário com três crianças em 3D, Bíblia, jardim e foguete ocupando a tela inteira. A versão vertical `power-kids-cover-portrait-3d.png` atende celulares e tablets em retrato; `power-kids-cover-3d.png` atende telas horizontais. Logo, botões e formulários ficam sobre a imagem, com transições claras para leitura e ajustes de contraste/redução de estímulos. A logo original permanece separada da arte. A entrada única por e-mail, o cadastro e a recuperação ficam preservados. Sessões válidas são verificadas ao abrir essa rota e redirecionam para o app. O indicador Último acesso guarda somente o método usado. A arquitetura, os testes e as limitações estão em [docs/authentication.md](docs/authentication.md).

Apple/Google permanecem ocultos porque não possuem integração configurada. Sem Supabase, o envio dos formulários é desabilitado e a demonstração continua disponível. Os links legais dependem de `EXPO_PUBLIC_TERMS_URL` e `EXPO_PUBLIC_PRIVACY_URL` com documentos HTTPS aprovados; enquanto ausentes, a tela informa publicação pendente. Nenhum serviço externo ou documento legal foi simulado.

`npm run test:auth` testa o SDK em um export isolado com respostas de contrato interceptadas; não equivale a uma integração com contas reais. A entrada `/` continua preservando o modo de demonstração.

## Boletim escolar e acompanhamento de turma

**Pais:** selecione o filho e abra **Enviar e ver boletins escolares**, no Início ou em Família. Informe o período (ex.: 1º bimestre de 2026), a escola opcional e escolha um PDF, JPG ou PNG de até 10 MB. O arquivo é o boletim original recebido da escola: o app não gera notas, não extrai disciplinas por OCR e não transforma progresso bíblico em boletim escolar. Ver arquivo abre a foto ou PDF; Baixar original preserva o formato e os bytes recebidos. A remoção pelo responsável pede confirmação.

**Professores:** abra **Ver turma** ou a aba **Turma**. A lista mostra alunos matriculados, progresso das lições do ministério e participação, com busca por nome. **Boletim escolar** abre os documentos enviados pelo responsável daquele aluno. **Registrar acompanhamento** abre observações e presença. Os nomes deixaram de ser botões de seleção no início e no planejamento. Professores consultam e baixam o boletim, mas não enviam nem removem documentos dos responsáveis.

**Demonstração:** documentos ficam apenas neste navegador (IndexedDB `powerkids-school-reports-v1`) ou na área privada do app nativo. Professores demo do mesmo dispositivo veem o arquivo; outros aparelhos não recebem o envio. O aviso aparece antes do formulário. Nenhum boletim é gerado ou carregado ficticiamente pelo produto. Registros e arquivos demo ficam separados dos reais.

**Contas reais:** aplique `supabase/migrations/003_school_reports.sql` após as migrações existentes. Ela cria os metadados `school_reports`, o bucket privado `school-reports`, limite de 10 MB, formatos permitidos e políticas RLS. O responsável escreve apenas para seus filhos; professores leem documentos concluídos de crianças com matrícula autorizada pelas políticas existentes. O caminho do arquivo é gerado pelo banco e não pode ser escolhido pelo cliente. A finalização exige objeto existente. Envios incompletos ficam pendentes e visíveis somente ao responsável para remoção/reenvio.

Arquivos são acessados com autorização e URLs assinadas de 60 segundos, nunca links públicos permanentes. O envio compartilha o boletim com os professores autorizados da criança; isso é informado no formulário. Remover apaga primeiro o arquivo e depois os metadados. Antes de implementar exclusão de conta/criança, inclua também a limpeza dos arquivos do Storage; essa rotina administrativa ainda não existe. Atualize os documentos de privacidade e retenção antes do uso com documentos reais.

No Web, PDFs abrem no leitor do navegador e imagens aparecem dentro do app; downloads preservam o arquivo original. No nativo, fotos aparecem no app e PDFs usam as opções/leitor do aparelho via compartilhamento. A integração usa Expo Document Picker, File System e Sharing. As cópias usadas no compartilhamento nativo ficam no cache temporário do sistema.

Não foi aplicada migração remota nem configurado Storage nesta entrega. Contas reais, permissões entre instituições e envio entre aparelhos precisam de teste com Supabase configurado. Seleção/compartilhamento nativo precisam de validação em aparelhos reais. Os testes Web usam arquivos de teste explícitos e verificam persistência, conteúdo baixado idêntico ao original, isolamento por criança, consulta do professor e remoção.

A atividade familiar fixa anterior foi removida das telas e da rotina. Registros históricos dessa atividade não são apagados do banco/dispositivo; não geram qualquer boletim escolar.

## Meu dia e comportamento em casa/escola

**Modo Kids:** o cartão Como foi seu dia? abre uma pergunta simples com quatro sentimentos opcionais e texto de até 1.000 caracteres. A criança pode enviar somente o sentimento, somente texto ou ambos. O envio exige uma matrícula disponível. Não há histórico de relatos na área infantil ou dos responsáveis; o texto é limpo após a confirmação. Ouvir a pergunta lê apenas a orientação, nunca o relato escrito. Não há gravação de áudio ou análise automática de emoções.

**Pais:** em Família → Comportamento, ou pelo cartão Casa e escola do Início, selecione o filho e preencha Na escola e/ou Em casa, até 2.000 caracteres por campo. Os registros são compartilhados com os professores autorizados. O responsável consulta seu histórico e pode remover seu próprio registro, mediante confirmação. A troca de criança limpa o formulário e carrega o histórico correspondente. O boletim escolar continua em sua área própria.

**Professores:** Turma → Relatos e família de cada aluno. As opções Relatos da criança e Casa e escola consultam os dois históricos separadamente. A lista permite atualizar e carregar mais registros, em páginas de 20. O acesso exige turma autorizada e matrícula do aluno; as regras no banco também filtram por vínculo. Não há notificações, resposta ou encaminhamento automático dos relatos.

A migração `004_daily_family_updates.sql` cria `child_day_reports` e `family_updates`. Relatos infantis aceitam INSERT pela sessão do responsável proprietário do filho matriculado, usada pelo Modo Kids existente; **SELECT é exclusivo de professores autorizados**. Não se solicita retorno do conteúdo ao inserir, pois responsáveis não têm permissão de leitura. O servidor não distingue quem está fisicamente usando a sessão: Modo Kids é uma navegação delegada, sem conta infantil independente. Registros familiares permitem leitura pelo responsável autor/proprietário e pelos professores vinculados; somente o responsável remove seus próprios registros. Não há UPDATE. Remoção administrativa/retenção de relatos infantis depende de procedimento institucional.

**Demonstração:** usa chaves locais distintas `powerkids-demo-days-v1` e `powerkids-demo-family-updates-v1`, sem dados no contexto global compartilhado. Relatos infantis só são apresentados no perfil de professor, mas os perfis simulados podem ser trocados por um adulto no mesmo dispositivo. Portanto, o demo **não oferece privacidade real entre usuários do aparelho**; isso é informado nas telas. Não use relatos pessoais para testar privacidade no demo. Não há salvamento automático de rascunhos; os registros enviados ficam locais e não chegam a outros aparelhos.

Os testes de políticas executam PostgreSQL em memória via PGlite, com as migrações reais e identidades de teste. Verificam INSERT sem retorno, bloqueio de leitura para responsáveis, leitura pelo professor correto, bloqueio entre instituições, anonimato e permissões dos registros familiares. Isso não substitui aplicar e testar a migração no Supabase real. Nenhuma migração remota foi aplicada nesta entrega; contas, sincronização entre aparelhos e governança de acesso/retenção continuam dependendo da configuração institucional. Android/iOS requerem validação em aparelhos.

## Botão Voltar

O cabeçalho das telas de conteúdo mantém o botão **Voltar** visível durante a rolagem, incluindo Bíblia, lições, CAA, boletins, relatos e histórico. Ele retorna à tela anterior ou ao início quando a entrada foi direta. Nas abas internas da área dos pais, retorna ao início com a rolagem no topo. No Modo Kids, voltar permanece no ambiente infantil; o retorno a adultos existe apenas na demonstração, com confirmação.

## Organização dos botões

Atalhos do início usam cards inteiros como área de toque, com ícones e descrições curtas. Boletim escolar e Casa e escola ficam lado a lado; com texto ampliado, passam a ocupar linhas próprias. Perfis têm seleção explícita e a navegação inferior usa ícones consistentes com o destino ativo. Controles da Bíblia separam livro/capítulo da ação Abrir, com áudio e troca de capítulo em pares de botões. Rótulos acessíveis e botão Voltar fixo são preservados; a confirmação de adulto existe somente no demo. Os ícones usam a dependência já existente, sem serviços adicionais.

## Voz natural na CAA e na Bíblia

Integração ElevenLabs preparada via Edge Function autenticada do Supabase, com seleção por criança na área adulta, cache temporário, cancelamento e retorno à voz do aparelho em falhas. Ainda não foi ativada: conta/chave, vozes brasileiras, publicação da função e migração `005_voice_quota.sql` dependem de configuração. A demonstração mantém a voz do aparelho. Guia completo e limites em [docs/voice.md](docs/voice.md). Nenhuma chave secreta deve ser colocada em variáveis `EXPO_PUBLIC_*`.

## Início dos pais e navegação

O Início destaca a criança acompanhada, a Bíblia e os acessos ao boletim e ao comportamento. Os demais registros ficam em linhas de ação; lições mostram a publicação mais recente e o progresso real da criança, com **Ver todas** para abrir a lista completa. Nenhum progresso ou conteúdo fictício adicional é criado pelo layout. Cores de categoria aparecem principalmente nos ícones; a Bíblia recebe o destaque principal.

A troca de perfil saiu do conteúdo do Início: abra o ícone **Trocar perfil**, junto de Entrar/Conta no cabeçalho. O menu mostra somente os perfis já permitidos pela sessão. No Modo Kids de demonstração, existe **Adultos**, com o desafio de confirmação. Em contas reais, esse acesso não aparece e a rota é bloqueada. O menu aceita fechamento por Escape/voltar e a navegação inferior identifica a aba ativa. A escolha de criança continua disponível no início e nas abas de acompanhamento, sem alterar registros ou permissões.

## Kids: retorno a adultos somente no demo

O botão Adultos, a rota `/parent-gate` e a operação `unlockAdult` ficam restritos ao Modo Kids da demonstração. Em contas reais, nem senha do responsável abre esse caminho. As rotas de conta, boletins, histórico e turmas continuam fora da navegação infantil.

Ao abrir o Kids com uma conta real, o app grava primeiro `powerkids.kids-mode.v1`, contendo somente ID da conta e ID da criança. Ao recarregar, aguarda a restauração antes de montar as rotas; o marcador é aplicado somente à mesma conta validada pelo Supabase. Se a validação falhar, mantém o ambiente infantil com aviso, sem abrir a área adulta. A escolha fica vinculada ao aparelho/armazenamento atual. O menu avisa que a entrada real não tem troca para adultos.

Esse mecanismo controla a navegação do Modo Kids delegado que já existia: **não cria autenticação infantil independente nem muda os privilégios da sessão do responsável no backend**. Limpar/alterar o armazenamento ou trocar a sessão por meios externos não equivale a uma conta infantil protegida. Para isolamento de conta real contra manipulação do cliente, será necessário um modelo próprio de identidade infantil com autorização no servidor. Nenhuma conta, credencial ou política RLS foi alterada nesta etapa.

Os testes de contrato usam um Supabase fictício interceptado para verificar a ausência de troca em conta real, bloqueio por URL, persistência após recarregar, falha de validação e separação entre contas. O demo mantém o desafio de adulto nos testes normais. Não substituem teste no Supabase configurado e em dispositivos nativos.

## Usuário e senha infantis — acesso independente

Implementado no código: entrada **Sou criança**, gerenciamento pelo responsável em **Família → Acesso da criança**, provisionamento via Edge Function e migração `006_child_accounts.sql` com perfil `child`, isolamento por criança e revogação de sessões. A criança não informa e-mail pessoal; o Supabase usa um identificador técnico opaco criado pelo servidor. Senhas não são salvas nas tabelas do aplicativo.

A ativação depende de Supabase configurado, migração, função/segredos e `EXPO_PUBLIC_CHILD_LOGIN_ENABLED=true`. Sem isso, a entrada fica explicitamente desabilitada e o demo não cria contas fictícias. O acesso delegado anterior é mantido até a ativação; o novo login passa a usar uma identidade própria e RLS, em vez da sessão do responsável. Guia e limites: [docs/child-login.md](docs/child-login.md). Verificação específica: `npm run test:child-auth`.

## Design para celular

### Refinamentos de navegação e aprendizado

O início dos pais apresenta progresso somente das lições publicadas para a criança selecionada, com barra acessível e uma sugestão de lição ainda não concluída. Sem publicações, mostra um estado vazio compacto; não gera progresso, notas escolares ou lições fictícias.

A lista de lições usa cards responsivos com indicadores de conclusão. A área completa oferece filtros por status e busca por título quando há pelo menos quatro publicações; os filtros são reiniciados ao trocar de criança. O início mostra até três publicações e permite abrir a lista completa. Rascunhos continuam fora da lista de pais/crianças. Concluir uma lição informa salvamento, bloqueia toques repetidos durante a solicitação e mantém a leitura disponível após a conclusão.

Na CAA, a frase, os controles de voz e o botão Voltar permanecem juntos durante a rolagem em janelas com pelo menos 700 px de altura e texto padrão. Telas menores ou texto ampliado usam o layout de rolagem para preservar espaço. Frases extensas têm uma área própria de rolagem; todos os cartões continuam funcionais. Não há envio novo de textos, alteração de vozes ou mudança de autorização.

O acompanhamento de pais/professores usa um visual único ao trocar a criança selecionada. As preferências visuais do adulto ficam somente neste dispositivo, em `powerkids.adult-appearance.v1` (três booleanos, sem dados pessoais). Na primeira abertura do demo, usa o padrão já salvo da Lia como referência. Acessibilidade do Modo Kids, voz e cartões continuam individuais. Alterar voz ou vocabulário não sobrescreve as preferências visuais da criança com as do adulto. A tela Mais explica quais ajustes são compartilhados no acompanhamento e aplicados à criança selecionada.

Fundo marfim, cores da logo e cantos assimétricos compõem a identidade das áreas internas. O JPEG original permanece intacto; sua apresentação recebe um ajuste visual de brilho/contraste para integrar o fundo claro. O cabeçalho compacto mantém a logo e os controles de conta na mesma linha em 320 px. A Bíblia tem uma composição orbital própria, feita com Views e ícones já disponíveis, sem imagens remotas ou novas dependências. Essa decoração é removida com redução de estímulos, alto contraste, texto ampliado ou em telas muito estreitas.

O Modo Kids reúne Meu dia, Minha voz (CAA), atividade de bondade e rotina em uma grade de duas colunas; texto ampliado transforma os atalhos em uma coluna. São acessos aos fluxos existentes, sem novas lições ou recompensas fictícias. Os relatos continuam destinados somente aos professores autorizados. As permissões e o bloqueio da troca para adultos nas contas infantis permanecem preservados.

O início do professor mostra somente contagens derivadas dos dados disponíveis de crianças matriculadas, turmas e publicações. No acompanhamento, os botões ficam empilhados no celular e com texto ampliado. A navegação dos adultos permanece fora da área de rolagem, e a CAA calcula suas duas colunas com os mesmos espaços internos da página. O ScrollView ajusta o espaço do teclado no iOS.

`tests/e2e/mobile-design.spec.ts` verifica os três perfis em 320 × 568, 430 × 932 e paisagem 844 × 390, ausência de sobreposição na Bíblia, limites horizontais dos botões, altura de toque, retorno dos atalhos infantis e combinações de preferências de acessibilidade. A validação Web não substitui testar teclado, safe areas, filtros visuais e leitores de tela em aparelhos iOS/Android.
