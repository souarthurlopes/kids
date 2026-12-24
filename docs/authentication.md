# Autenticação Power Kids

A rota `/auth` usa a logo original sobre um cenário em 3D que ocupa a tela inteira. Os botões e formulários são controles reais sobrepostos à imagem, sem painel branco separando a capa. A máscara local `assets/brand/auth-fade.png` tem apenas transparência vertical e ajuda na leitura; não contém uma nova versão da logo.

## Componentes e tema

`src/features/auth/theme.ts` centraliza nome, logo, composição ou imagem alternativa, cores, tipografia, provedores, duração de animações e URLs legais. `hero.fullscreen` ativa o cenário imersivo. `AuthScreen` organiza `AuthBackdrop`, `AuthHero`, `AuthBrand`, `AuthProviderButton`, `AuthEmailFlow`, `LastLoginIndicator`, `AuthLegalFooter` e `AuthTransition`. Não foram adicionadas dependências.

A capa usa `power-kids-cover-portrait-3d.png` em retrato e `power-kids-cover-3d.png` em paisagem. São imagens locais geradas para o Power Kids, sem serviço de geração em tempo de execução. `AuthBackdrop` mantém o fundo fixo com enquadramento `cover`, enquanto os controles podem rolar. A logo da entrada é composta em uma camada própria para integrar seu fundo ao cenário sem molduras. Na etapa de formulário, a intensidade da imagem é reduzida; alto contraste usa uma superfície opaca e a redução de estímulos suaviza a cena. A composição nativa `PowerKidsArtwork` continua disponível para temas sem capa em tela cheia.

Animações de 320 ms respeitam a redução de movimento do sistema e a preferência de redução de estímulos do app. Texto ampliado e alto contraste também são aplicados. A imagem cobre a janela; os controles de entrada e o rodapé ficam na região inferior, sobre o cenário. Formulários podem rolar para acomodar campos, texto ampliado e teclado. Safe areas e ajuste de teclado do iOS usam os recursos existentes do React Native. O app continua usando o tema claro existente.

## Fluxos disponíveis

- Entrada única **Continuar com e-mail**. Na segunda etapa, é possível entrar, criar uma conta de responsável ou recuperar a senha, sem consulta pública para descobrir se um e-mail está cadastrado.
- Campos validados ao continuar/enviar; mensagens não expõem erros internos. Os botões de envio indicam carregamento e evitam envios simultâneos.
- O SDK Supabase existente faz login, cadastro e recuperação. Cadastro sem sessão aguarda confirmação; não é tratado como acesso concluído. A função do perfil continua definida pelo backend, nunca pelo formulário.
- Ao abrir `/auth`, uma sessão persistida é verificada com `getUser()` e o perfil autorizado é carregado antes do redirecionamento. A entrada principal `/` continua oferecendo a demonstração existente.
- Apenas o identificador do método concluído é salvo em `powerkids.auth.last-method.v1` (`email`, `apple` ou `google`). Este recurso não guarda e-mail, senha ou tokens. O armazenamento de sessão do SDK já existente foi preservado.
- Fechar a autenticação retorna ao app. A opção Explorar demonstração mantém o comportamento existente de reiniciar os dados demo.

## Configuração externa necessária

Sem `EXPO_PUBLIC_SUPABASE_URL` e `EXPO_PUBLIC_SUPABASE_ANON_KEY`, o envio de formulários permanece desabilitado e isso é informado na tela. Use somente a chave pública anon, nunca `service_role`. Aplique as migrações descritas no README ao banco apropriado. A mudança de interface não altera o esquema ou as políticas RLS.

Configure confirmação de e-mail, SMTP e destinos permitidos de recuperação no Supabase: a URL Web real com `/reset-password` e `powerkids://reset-password`. A recuperação PKCE deve abrir no navegador/dispositivo que iniciou a solicitação. A rota de troca de senha existente foi preservada.

Apple e Google estão desabilitados e ocultos. Ainda exigem implementação de OAuth/callback no app, configuração dos provedores no Supabase e credenciais nos respectivos painéis. O componente só mostra um provedor habilitado quando recebe um handler real e seu ícone. Não basta mudar `enabled`; ao integrar, use os recursos oficiais e as regras visuais do provedor.

Informe `EXPO_PUBLIC_TERMS_URL` e `EXPO_PUBLIC_PRIVACY_URL` com URLs HTTPS de documentos aprovados. Enquanto ausentes, o rodapé indica publicação pendente, sem inventar documentos ou links funcionais. Antes de habilitar contas reais, publique esses documentos e revise os requisitos LGPD descritos no README.

## Verificação

```sh
npm run typecheck
npm test
EXPO_NO_TELEMETRY=1 npm run build:web
npm run test:e2e
npm run test:auth
```

O último comando cria exclusivamente `.auth-test-dist`, com um host `.invalid` sintético interceptado pelo Playwright. Exercita o SDK real contra respostas de contrato para login, rejeição de credenciais, cadastro sem sessão, recuperação e restauração. Não envia pedidos a um Supabase real e não modifica o export de produção `dist`. Esses testes não comprovam entrega de e-mail, OAuth, políticas RLS ou configuração de um projeto externo.

Os testes Web cobrem larguras de 320, 390, 430 e 1440 px, viewport reduzido, texto ampliado, alto contraste, redução de movimento e navegação entre etapas. Builds nativos, teclados reais, leitores de tela e envio/retorno de e-mails reais precisam de validação nos respectivos ambientes.

Verificação desta implementação: TypeScript, testes unitários, 30 cenários Web gerais e 5 cenários de contrato aprovados. Bundles Hermes de iOS e Android exportados com sucesso; isso não substitui a compilação e a validação em aparelhos.
