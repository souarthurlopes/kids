# Identidade Power Kids

Base: logo enviada na conversa, com POWER amarelo e KIDS azul, vermelho, roxo e turquesa. As cores abaixo foram estimadas visualmente; não representam um manual oficial da marca.

| Cor | Referência | Aplicação |
| --- | --- | --- |
| Amarelo | #F7AB16 | Destaques, atividades e descobertas |
| Azul | #22A8D5 | Histórias e lições |
| Vermelho | #FF1D48 | Celebrações e pequenos detalhes |
| Roxo | #754087 | Família e elementos da marca |
| Turquesa | #25A8B4 | Comunicação CAA |
| Roxo escuro | #633575 | Botões com texto branco |
| Fundo | #EDEDED | Superfície geral |
| Texto | #29243A | Leitura principal |

Usar fundos suaves nos cartões e manter o texto escuro. Amarelo e azul vivos não devem receber textos pequenos brancos. Preservar alto contraste e redução de estímulos: a cor não pode ser o único indicador de seleção, categoria ou conclusão.

## Aplicação da logo

- Logo original recebida em `assets/brand/power-kids-original.jpeg`, extraída do ZIP sem alteração dos bytes.
- Usar `BrandLogo` no início do aplicativo, na autenticação e nos cabeçalhos de pais, professores e Kids.
- Preservar a proporção da imagem; a prévia fornecida é 16:9.
- Não cortar o foguete, esticar a marca ou recriar o texto com outra fonte.
- Em celular, organizar marca e acesso adulto em linhas distintas quando necessário.
- Ícone de aplicativo exige uma versão própria aprovada; não usar a marca inteira em tamanho ilegível.

## Estado desta reconstrução

Logo original recebida, preservada e aplicada aos cabeçalhos. Base funcional reconstruída em `souarthurlopes/kids`, inicialmente vazio, com integração preparada para Supabase. Veja README para testes, configuração e pendências. Os arquivos antigos recuperados serviram como referência; a reconstrução não deve ser tratada como cópia integral da versão anterior.

## Integração e densidade

O JPEG original continua intacto. A logo é composta com `mixBlendMode: darken` sobre a superfície neutra #EDEDED, fundindo a área clara da imagem com a página sem moldura. Navegadores compatíveis aplicam a composição; validar visualmente em iOS/Android antes de distribuir builds nativos. Logo e conta compartilham o cabeçalho; espaçamento entre seções de 12 px, cartões sem contorno decorativo e botões de pelo menos 48 px. Alto contraste mantém os limites necessários.
