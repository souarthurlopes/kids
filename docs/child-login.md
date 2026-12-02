# Login infantil com usuário e senha

Implementação preparada no código; **não ativada em produção sem configurar o Supabase**. A demonstração não cria contas nem guarda senhas. O acesso independente é diferente do Modo Kids delegado anterior: cada criança recebe um usuário Supabase Auth com perfil `child` e permissões verificadas pelo PostgreSQL, sem herdar a sessão do responsável.

## Experiência

- Entrada → **Sou criança** → usuário e senha → somente Modo Kids. Não existe botão Adultos na sessão infantil real. **Sair** encerra o acesso local e leva à entrada infantil; não autentica como adulto.
- Responsável → **Família**, criança selecionada → **Acesso da criança**. Pode criar usuário/senha, redefinir senha, bloquear, liberar e desconectar aparelhos. Nunca consulta a senha anterior. São necessárias uma conta real do responsável e uma criança já cadastrada com consentimento.
- Usuários são únicos no projeto, sem distinção de maiúsculas: 3–24 caracteres de `a` a `z`, números, ponto e sublinhado, começando com letra/número. Senhas: 8–128 caracteres. A recuperação é feita pelo responsável, sem e-mail pessoal da criança.
- A criança lê apenas seu cadastro, matrículas, progresso, preferências e lições publicadas de suas turmas. Pode registrar conclusão de lições autorizadas e enviar seu relato. Não lê boletins escolares, observações, comportamento familiar, relatos infantis, cadastros de irmãos ou dados de outras turmas. Professores autorizados continuam sendo os únicos leitores dos relatos infantis.

## Ativação pelo administrador

1. Configure o Supabase existente conforme o README e teste contas reais de responsáveis/professores.
2. Aplique `supabase/migrations/006_child_accounts.sql` **após 001 a 005**. Faça a alteração no projeto correto; esta entrega não executou SQL remoto. A migração adiciona o perfil `child`, tabelas privadas de acesso/sessão e políticas RLS. O trigger de criação de perfil confia somente em `raw_app_meta_data`, gravado pelo Admin API; metadados editáveis do usuário não escolhem a função.
3. No painel Supabase → Edge Functions → Secrets, configure:
   - `CHILD_AUTH_EMAIL_DOMAIN`: domínio técnico controlado pela instituição para os identificadores opacos usados pelo Supabase Auth. A criança não informa e-mail; o servidor gera um alias aleatório nesse domínio e o confirma via Admin API. Não é uma caixa postal pessoal. O identificador pode aparecer na sessão técnica do SDK, mas não é apresentado nos formulários. Não utilize contas/e-mails de terceiros nem crie aliases com nomes da criança.
   - `CHILD_LOGIN_RATE_SALT`: segredo aleatório com pelo menos 32 caracteres, usado para derivar hashes dos contadores de login. Não envie esse segredo ou chaves pelo chat/Git.
   - `CHILD_AUTH_ALLOWED_ORIGINS`: origens HTTPS permitidas, separadas por vírgula e sem barra final. Inclua explicitamente a origem publicada do app e, se necessário, a origem de desenvolvimento.
   - `SUPABASE_URL`, `SUPABASE_ANON_KEY` e `SUPABASE_SERVICE_ROLE_KEY` são fornecidos pelo ambiente das Edge Functions. A chave privilegiada nunca entra no bundle do app.
4. Publique `child-access` com o `supabase/config.toml` do repositório. Exemplo: `supabase functions deploy child-access --project-ref SEU_PROJECT_REF --no-verify-jwt`. O login por usuário/senha é público e tem cotas próprias. As operações de gerenciamento validam o token em Auth `/user`, conferem o perfil `parent` e a propriedade da criança. Desativar a verificação do gateway **não remove essas validações internas**.
5. Se a voz ElevenLabs estiver habilitada, publique também a versão atualizada de `power-kids-voice`: ela verifica a sessão infantil ativa e a autorização de voz online configurada pelo responsável antes de gerar áudio. A criança não pode alterar esse consentimento no banco.
6. Teste, no Supabase configurado, criação, login, renovação de token, redefinição, bloqueio/liberação e desconexão em dois aparelhos, além da tentativa de ler dados de outra criança. Verifique os limites e a configuração Auth/SMTP dos adultos; a recuperação infantil não deve usar e-mails técnicos.
7. Só então publique o app com URL/chave pública Supabase e `EXPO_PUBLIC_CHILD_LOGIN_ENABLED=true`. Não coloque service role, domínio/segredo de provisionamento ou credenciais infantis em `EXPO_PUBLIC_*`.

O sinalizador controla a disponibilidade da interface, não substitui autenticação/RLS. Uma sessão infantil já existente continua sendo reconhecida como infantil mesmo se o sinalizador for desativado. Um marcador local contendo somente IDs e o tipo de acesso preserva essa escolha após expiração da sessão; não contém senha ou token e não concede acesso no servidor. Ao sair explicitamente, o marcador é removido. Para suspender um acesso, use Bloquear/Desconectar no servidor.

## Funcionamento técnico

`child-access` resolve o usuário na tabela privada, autentica a senha no Supabase Auth e registra o `session_id` devolvido pelo provedor. Só após esse registro retorna os tokens ao cliente. Login direto no Auth com o alias técnico não concede acesso às tabelas do aplicativo: falta o registro de sessão autorizado. O segredo da senha permanece sob o processamento/hash do Supabase Auth; não há coluna de senha ou cópia no AsyncStorage do app. O SDK continua persistindo tokens como já fazia; armazenamento seguro nativo ainda precisa de avaliação antes da distribuição.

As políticas consultam `current_child_id()`, que exige correspondência entre usuário Auth, perfil `child`, sessão autorizada, versão, prazo e vínculo atual com o responsável. Uma sessão não autoriza outra criança, mesmo que seja irmã da mesma família. Preferências são somente leitura para a criança; alterações de velocidade/voz do aparelho durante o uso são temporárias. A gravação de preferências e o consentimento para voz online continuam com o responsável.

Bloquear/Desconectar removem os registros autorizados de sessão e incrementam a versão da conta. Liberar não ressuscita sessões antigas. O backend nega novas consultas imediatamente; uma tela já carregada é substituída ao validar novamente, a cada 30 segundos enquanto o app está ativo ou ao voltar ao primeiro plano. Não há apagamento remoto de conteúdo já visto/offline.

A redefinição primeiro revoga as sessões e coloca a conta em `resetting`. Provisiona uma nova identidade Auth opaca, troca o vínculo por comparação de versão e só depois tenta remover a identidade anterior. Progresso e histórico continuam vinculados ao ID da criança. Essa troca evita que uma redefinição antiga atrasada sobrescreva a senha mais recente. Operações concorrentes que perderem a comparação não ativam sua identidade. Uma redefinição repetida após falha pode terminar bloqueada; o responsável pode liberar depois de conferir o resultado. Falhas entre Auth e banco não são uma transação distribuída: registros `pending`, redefinições pendentes e identidades órfãs sem permissão podem exigir limpeza administrativa. A RLS não concede acesso a essas identidades incompletas.

Cotas de login em PostgreSQL: 5 tentativas/minuto e 100/dia por usuário normalizado; 20/minuto e 500/dia por sinal de IP; teto compartilhado de 120/minuto e 5.000/dia. Contadores usam hashes com segredo, sem senha/IP bruto. O IP é apenas um sinal adicional, pois cabeçalhos podem ser intermediados; as cotas por usuário e global não dependem dele. Usuário inexistente, conta bloqueada e senha inválida recebem a mesma mensagem. Confirme limites de tráfego adicionais da hospedagem conforme o uso real.

O backend não registra intencionalmente senhas, tokens ou corpo das requisições em logs. A administração deve controlar logs da infraestrutura e retenção dos cadastros. A remoção de um cadastro infantil revoga vínculos/sessões pelo cascade; a identidade Auth órfã e arquivos anteriores exigem limpeza administrativa, assim como as rotinas já pendentes de exclusão do projeto.

## Compatibilidade com o modo anterior

Sem ativar o novo módulo, o demo e o modo delegado existente foram preservados. Com o módulo ativo, pais reais não abrem mais Kids por troca de perfil: a criança entra com seu usuário. Marcadores locais antigos não promovem o usuário para adulto ao recarregar; a tela oferece **Meu usuário** para substituir a sessão delegada por um login infantil válido. O retorno direto para adultos continua exclusivo do demo. Nenhum responsável é convertido automaticamente em criança e nenhuma credencial é criada automaticamente.

## Validação

- `npm test`: contrato HTTP do provisionamento/login/redefinição, respostas uniformes, cotas, vínculo do responsável, proteção de segredos e execução das migrações em PostgreSQL/PGlite. Testa isolamento de irmãos/turmas, rascunhos, progressos não autorizados, privacidade dos relatos, ausência de escalada de função e invalidação de tokens antigos.
- `npm run test:e2e`: regressões do app e estado desabilitado honesto sem configuração.
- `npm run test:child-auth`: export isolado com host explicitamente fictício, respostas interceptadas e fluxo do SDK real no navegador. Testa entrada sem e-mail, restauração, rotas protegidas, saída, gerenciamento e sessão revogada. Não cria usuários reais nem comprova o projeto Supabase remoto.

Não foi configurado domínio técnico, criado usuário real ou aplicado banco remoto nesta entrega. Android/iOS precisam de validação em dispositivos, incluindo teclado, persistência e renovação de sessão. Referências: [Admin createUser](https://supabase.com/docs/reference/javascript/auth-admin-createuser), [RLS e auth.jwt](https://supabase.com/docs/guides/database/postgres/row-level-security).
