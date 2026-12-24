# Supabase do aplicativo publicado

Projeto conectado: **Kids**, referência `fdlvuomviphwyrldqxnn`, API `https://fdlvuomviphwyrldqxnn.supabase.co`. O app usa a chave **publishable**, apropriada para clientes; nenhuma chave de serviço é incluída no frontend.

## Banco existente preservado

O projeto possuía 15 tabelas em `public`, com um modelo anterior de famílias e vínculos. Não eram compatíveis com as migrações públicas deste repositório. Essas tabelas, políticas, funções e o trigger anterior de perfis foram preservados.

O app atual usa o schema **power_kids**, criado pelas migrações remotas `power_kids_app_schema` e `expose_power_kids_app_schema`, cujos SQLs estão em `supabase/deployments/kids/`. São 17 tabelas com RLS, grants explícitos e funções com permissões limitadas. O novo trigger `on_power_kids_app_auth_user_created` cria o perfil do aplicativo em paralelo ao trigger legado. Cadastro público sempre cria responsável; somente metadados internos do Admin API permitem identidade infantil. O cliente não escolhe função.

**Não execute novamente `001..006` de `supabase/migrations/` no schema public deste projeto e não reaplique os SQLs de implantação.** Eles continuam sendo a base de instalação para projetos novos. Alterações futuras neste projeto devem usar novas migrações no schema `power_kids`.

A exposição da API preserva `public, graphql_public` e acrescenta `power_kids`. O app seleciona esse schema usando `EXPO_PUBLIC_SUPABASE_SCHEMA=power_kids`. Os grants não permitem leitura anônima das tabelas. Um teste real com identidades temporárias e rollback verificou os dois triggers de perfil, papel de responsável, cadastro de filho e isolamento entre famílias; nenhum usuário de teste foi mantido.

## Variáveis da publicação

Configuradas em produção na Vercel: `EXPO_PUBLIC_SUPABASE_URL`, `EXPO_PUBLIC_SUPABASE_ANON_KEY` (chave publishable) e `EXPO_PUBLIC_SUPABASE_SCHEMA`. Os valores são incorporados pelo Expo durante o build. Não estão versionados como credenciais locais. Para execução local, use `.env.example` e os valores públicos do painel do projeto.

## URLs e e-mails — conferir no painel

Em [Authentication → URL Configuration](https://supabase.com/dashboard/project/fdlvuomviphwyrldqxnn/auth/url-configuration):

- Site URL: `https://power-kids.vercel.app`
- Redirect URLs: `https://power-kids.vercel.app/auth` e `https://power-kids.vercel.app/reset-password`

O cadastro informa o destino `/auth`; a tela troca o código PKCE pela sessão e remove o código da URL. A recuperação usa `/reset-password`. Esses links exigem o navegador/aparelho que iniciou a solicitação, pois o SDK guarda ali o verificador PKCE. O início também restaura e verifica sessões reais de adultos, mesmo quando o login infantil está desligado.

A confirmação de e-mail está ativa no projeto. A conexão MCP disponível não oferece alteração das configurações Auth/SMTP; as URLs e o serviço de envio devem ser conferidos no painel. O serviço padrão do Supabase tem limites e restrições de destinatários; para cadastrar responsáveis externos à equipe, configure [SMTP próprio](https://supabase.com/docs/guides/auth/auth-smtp). Não desative a confirmação para contornar falhas de entrega. A entrega real e o primeiro acesso devem ser conferidos pelo titular usando seu próprio e-mail e senha no app, sem compartilhá-los pelo chat.

Na verificação inicial da ativação, um token propositalmente inválido, com retorno solicitado ao app, foi redirecionado para `http://localhost:3000`. Nenhuma conta ou e-mail foi enviado nesse teste. As URLs de produção ainda precisam ser salvas no painel; a confirmação e a recuperação não devem retornar ao localhost.

## Perfis e módulos adicionais

Responsáveis se cadastram pelo app e adicionam seus filhos com consentimento. Professores precisam primeiro de conta real e depois de autorização administrativa, instituição e turma no schema `power_kids`; o cadastro não concede esse papel automaticamente. Nenhuma instituição, turma ou conta fictícia foi provisionada.

O banco já contém a base dos boletins, relatos, acompanhamento e login infantil, mas **login infantil independente e voz ElevenLabs continuam desativados**. Para ativá-los, siga `child-login.md` e `voice.md`, configure os segredos e publique as funções. Neste projeto, ambas as funções precisam também de `POWER_KIDS_DB_SCHEMA=power_kids`; chamadas REST usam esse schema, sem alterar o processamento do Supabase Auth. A aplicação só deve receber os sinalizadores de ativação após os testes reais desses módulos.

## Verificações

`tests/deployed-schema.test.ts` executa o SQL da implantação em PostgreSQL/PGlite, preserva uma estrutura legado de teste, confere grants e RLS. `npm run test:auth` usa respostas sintéticas e o schema `power_kids` para verificar SDK, confirmação PKCE, restauração no início, rotas e isolamento. Esses testes não comprovam entrega de e-mail/SMTP.
