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
- Kids: jogo de bondade sem pontuação, rotina visual e confirmação de adulto para sair.
- Família: consentimento no cadastro de criança, avatar, progresso e desafio familiar.
- Professor: turmas autorizadas, planejamento, observações e presença por data; responsável consulta o histórico.
- Acessibilidade: texto ampliado, alto contraste, redução de estímulos e alvos de toque de pelo menos 48 px nos botões.
- Formulários de login, cadastro de responsável, recuperação e troca de senha, integrados ao Supabase quando configurado.

## Supabase

Copie `.env.example` para `.env` e informe URL e chave pública anon do seu projeto. Nunca use `service_role` no aplicativo. Configure as URLs de recuperação Web `/reset-password` e `powerkids://reset-password` no Supabase. Recuperação PKCE deve abrir no navegador/dispositivo que fez a solicitação. SMTP e confirmação de e-mail exigem configuração do projeto.

**Projeto novo:** execute `supabase/migrations/001_initial.sql` e depois `supabase/migrations/002_publish_lessons.sql`. **Banco anterior:** não execute essa migração como atualização; compare o esquema antes. Não foi aplicada nenhuma migração remota nesta entrega.

O trigger só cria responsáveis. Instituições, perfis de professores, turmas e matrículas são provisionados administrativamente com autorização do responsável; não há tela administrativa. Professores só leem crianças de turmas e instituições autorizadas. Presença exige matrícula composta; responsáveis leem seus próprios filhos. RLS de perfil não permite alterar função pelo cliente.

## Pendências e limites

Contas reais, e-mail, recuperação, RLS entre instituições e sincronização dependem de um Supabase configurado e ainda precisam de testes de integração. Mensagens e notificações reais não foram implementadas. A publicação em contas reais exige a migração `002_publish_lessons.sql` e as matrículas autorizadas na turma. Voz audível e vozes instaladas precisam de verificação no dispositivo; o teste automatizado apenas intercepta a chamada de fala.

Bundles JavaScript/Hermes de Android e iOS foram exportados; os aplicativos nativos ainda não foram compilados ou testados em aparelhos. Não há PIN seguro na demonstração: usa desafio simples e recarregar volta ao adulto sem dados reais. Na conta real, sair do Kids pede senha do responsável. Isso não substitui controle do dispositivo. Sessões usam AsyncStorage: avaliar armazenamento seguro antes de produção nativa.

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

A rota `/auth` tem composição original com Bíblia, jardim e família, logo integrada e entrada única por e-mail. Login, cadastro de responsável e recuperação ficam na segunda etapa. Sessões válidas são verificadas ao abrir essa rota e redirecionam para o app. O indicador Último acesso guarda somente o método usado. A arquitetura, os testes e as limitações estão em [docs/authentication.md](docs/authentication.md).

Apple/Google permanecem ocultos porque não possuem integração configurada. Sem Supabase, o envio dos formulários é desabilitado e a demonstração continua disponível. Os links legais dependem de `EXPO_PUBLIC_TERMS_URL` e `EXPO_PUBLIC_PRIVACY_URL` com documentos HTTPS aprovados; enquanto ausentes, a tela informa publicação pendente. Nenhum serviço externo ou documento legal foi simulado.

`npm run test:auth` testa o SDK em um export isolado com respostas de contrato interceptadas; não equivale a uma integração com contas reais. A entrada `/` continua preservando o modo de demonstração.
