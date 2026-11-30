# Power Kids 🚀

Aplicativo cristão infantil em português: Expo SDK 54, React Native, TypeScript e Expo Router, compatível com Web, Android e iOS. Esta base foi reconstruída no repositório inicialmente vazio `souarthurlopes/kids`, a partir dos recursos e tipos da demonstração anterior. Não é uma cópia integral dos arquivos antigos: parte deles não pôde ser recuperada da Vercel.

## Executar

```sh
npm ci
npm run web
# Expo Go compatível com SDK 54 ou development build
npm start
```

Sem variáveis, inicia uma demonstração com dados fictícios. Pais, Professores e Modo Kids são exploráveis sem login. A chave `powerkids-demo-v1` foi mantida para ler crianças, preferências, progresso, presença e observações já salvos no mesmo navegador e domínio. Faça uma cópia desses dados antes de migrar dados importantes. Planejamentos demo e marcações de rotina são temporários.

## Identidade visual

Logo original JPEG 1280 × 720 em `assets/brand/power-kids-original.jpeg`, extraída do ZIP fornecido e preservada sem redesenho. `BrandLogo` mantém a proporção. A paleta usa amarelo, azul, vermelho, roxo e turquesa; fundos suaves e botões roxos escuros preservam a leitura. Contrastes principais de texto ≥ 4,5:1. Não há novas animações ou competição.

## Funcionalidades

- Dashboards por perfil, seleção de criança e navegação inferior adaptável.
- 3 histórias com leitura por voz, perguntas, atividades familiares e conclusão por criança.
- CAA: 21 cartões iniciais, frase, voz, velocidades, vozes em português disponíveis, cartões e categorias personalizados persistentes.
- Kids: jogo de bondade sem pontuação, rotina visual e confirmação de adulto para sair.
- Família: consentimento no cadastro de criança, avatar, progresso e desafio familiar.
- Professor: turmas autorizadas, planejamento, observações e presença por data; responsável consulta o histórico.
- Acessibilidade: texto ampliado, alto contraste, redução de estímulos e alvos de toque de pelo menos 48 px nos botões.
- Formulários de login, cadastro de responsável, recuperação e troca de senha, integrados ao Supabase quando configurado.

## Supabase

Copie `.env.example` para `.env` e informe URL e chave pública anon do seu projeto. Nunca use `service_role` no aplicativo. Configure as URLs de recuperação Web `/reset-password` e `powerkids://reset-password` no Supabase. Recuperação PKCE deve abrir no navegador/dispositivo que fez a solicitação. SMTP e confirmação de e-mail exigem configuração do projeto.

**Projeto novo:** execute `supabase/migrations/001_initial.sql`. Ele reúne o esquema e as políticas RLS. **Banco anterior:** não execute essa migração como atualização; compare o esquema antes. Não foi aplicada nenhuma migração remota nesta entrega.

O trigger só cria responsáveis. Instituições, perfis de professores, turmas e matrículas são provisionados administrativamente com autorização do responsável; não há tela administrativa. Professores só leem crianças de turmas e instituições autorizadas. Presença exige matrícula composta; responsáveis leem seus próprios filhos. RLS de perfil não permite alterar função pelo cliente.

## Pendências e limites

Contas reais, e-mail, recuperação, RLS entre instituições e sincronização dependem de um Supabase configurado e ainda precisam de testes de integração. Mensagens e notificações reais não foram implementadas. Planos criados por professores ainda não são publicados como lições para crianças. Voz audível e vozes instaladas precisam de verificação no dispositivo; o teste automatizado apenas intercepta a chamada de fala.

Android/iOS ainda não foram compilados ou testados em aparelhos. Não há PIN seguro na demonstração: usa desafio simples e recarregar volta ao adulto sem dados reais. Na conta real, sair do Kids pede senha do responsável. Isso não substitui controle do dispositivo. Sessões usam AsyncStorage: avaliar armazenamento seguro antes de produção nativa.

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
