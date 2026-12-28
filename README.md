# Tostão

Gestor financeiro para a vida pessoal, o MEI e a empresa. Você lança o que entra e o que sai, e o mês vira um desenho único. São três temas, e dá para trocar quando quiser:

- **Cédula:** os gastos formam rosáceas de papel-moeda.
- **Azulejo:** cada dia do mês é uma peça do mural.
- **Jardim:** cada categoria cresce conforme o gasto.

Projeto didático, feito com ajuda de IA. Não substitui um contador.

## Ver funcionando no seu computador

Instale o [Node.js](https://nodejs.org) 22 ou mais novo. Baixe este projeto, abra o terminal na pasta dele e rode:

```
npm install
npm run dev
```

Abra o endereço que aparecer e clique em **Ver demonstração**. Ela usa dados fictícios e não precisa de login.

## Colocar no ar com login

Você não precisa mexer no código. O próprio site tem um assistente.

1. Faça um **fork** deste repositório no GitHub.
2. Na [Vercel](https://vercel.com/new), importe o seu fork e clique em **Deploy**. O site abre só com a demonstração.
3. No seu site, clique em **Configurar o login** e siga os passos. O assistente mostra as regras do banco e entrega **uma variável** pronta para copiar.
4. Na Vercel, abra **Settings**, **Environment Variables**, crie `VITE_FIREBASE_CONFIG` com o valor copiado e faça um novo deploy.
5. No Firebase, em **Authentication**, **Settings**, **Authorized domains**, adicione o endereço do seu site.

## É seguro colocar essa variável?

Sim. A configuração Web do Firebase só identifica o projeto e chega ao navegador de qualquer visitante. **Quem protege os dados são as regras do banco**, no arquivo [firestore.rules](firestore.rules). Por isso, nunca pule a etapa de publicar as regras.

Nunca coloque em uma variável que começa com `VITE_`, nem no GitHub: chave de conta de serviço (`private_key`), senha ou chave de banco. Tudo que começa com `VITE_` fica público.

O que já vem pronto:

- Cada pessoa só lê e grava os próprios dados, e só depois de confirmar o e-mail.
- O banco recusa valores e campos fora do formato.
- Os lançamentos não ficam gravados no aparelho.
- Cabeçalhos de segurança no [vercel.json](vercel.json).
- Dá para baixar todos os dados e excluir a conta em **Ajustes**.

Se o site for só seu, crie a sua conta e depois bloqueie novos cadastros: no Firebase, em **Authentication**, **Settings**, **User actions**, desmarque **Enable create (sign-up)**. Sem isso, qualquer pessoa com o endereço pode criar uma conta e gastar a sua cota gratuita.

Quem administra o projeto no Firebase consegue ver os dados pelo console. Se outras pessoas forem usar o seu site, avise isso e siga a LGPD.

## Sem internet

O aplicativo pode ser instalado e abre sem internet. Os seus lançamentos, porém, precisam de conexão, porque não ficam guardados no aparelho.

## Testes

```
npm test
npm run test:telas
npm run test:login
```

`test:telas` usa o Google Chrome instalado. `test:login` também precisa do Java 17 ou mais novo, por causa dos emuladores do Firebase.

## Licença

[MIT](LICENSE). Você pode usar, modificar e distribuir, inclusive comercialmente, mantendo o aviso de autoria.
