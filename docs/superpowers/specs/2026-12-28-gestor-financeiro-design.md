# Gestor financeiro: projeto (versão básica)

Data: 28/12/2026. Aprovado por você com uma ressalva: projeto didático, funções básicas e visual premium. Esta versão aplica a ressalva.

## 1. Objetivo
Mostrar no Instagram um sistema criado com IA que faça a pessoa pensar "quero fazer um também". O visual é o destaque; as poucas funções funcionam de verdade.

**Seria um fracasso se:** parecesse um painel genérico, uma conta saísse errada, alguém visse dados de outra pessoa ou dados reais aparecessem em um vídeo.

## 2. O que entra
- **Entrada:** Google ou e-mail e senha, recuperação de senha e botão "Ver demonstração", sem login e com dados fictícios.
- **Espaços:** Pessoal, MEI e Empresa, com troca rápida.
- **Lançamentos:** adicionar, editar e excluir. Valor, descrição, categoria, data, entrada ou saída, pago ou pendente.
- **Início:** saldo de hoje, previsto até o fim do mês, entrou, saiu, próximos vencimentos e a peça visual do mês.
- **MEI:** medidor do teto anual.
- **Empresa:** total a receber, total a pagar e resultado do mês.
- **Configurações:** nome, sair, exportar os dados e excluir a conta.
- **PWA:** instalável e abre sem internet. Lançar sem internet fica restrito à sessão aberta.

## 3. O que ficou para depois
Conexão com bancos e chaves de API, importação de extrato, cartões e parcelas, orçamento, metas, DRE, equipe, centros de custo e duas etapas no login. Sem isso, o servidor próprio deixa de ser necessário.

## 4. Forma de construção
React + TypeScript + Vite + Firebase. Consideradas e descartadas: Next.js, porque limita o uso sem internet, e três sistemas separados, porque triplica a manutenção.

A demonstração e o sistema real usam as mesmas telas; muda só de onde vêm os dados.

## 5. Cálculos
- Centavos inteiros, nunca número decimal.
- Saldo de hoje = saldo inicial + entradas pagas - saídas pagas, até hoje.
- Previsto = saldo de hoje + pendentes até o fim do mês, incluindo os atrasados.
- Entrou, saiu e resultado consideram os lançamentos pagos do mês.
- Teto do MEI = entradas pagas do ano ÷ teto do ano. Avisos em 80%, 100% e 120%. A tela informa que é uma estimativa.

| Ano | Teto do MEI |
|---|---|
| 2026 | R$ 81.000 |
| 2027 | R$ 110.000 |
| 2028 | R$ 140.000, condicionado ao orçamento federal |

## 6. Segurança
- Regras do Firestore negam tudo por padrão; cada pessoa só acessa `usuarios/{uid}` e o que está dentro.
- Regras validam campos, tipos e tamanhos, com testes no emulador.
- E-mail verificado antes de gravar. Novo login antes de excluir a conta.
- Dados financeiros não ficam gravados no aparelho pelo Firestore; o cache fica só na memória.
- CSP restritiva e nenhum dado financeiro em registros de erro.
- Vídeos usam sempre a demonstração.

## 7. Visual: três temas
O usuário final escolhe entre três temas. Em todos, a arte é desenhada pelos próprios lançamentos. Referência: `previa/index.html`.
- **Cédula** (padrão): rosáceas de papel-moeda para as maiores categorias. Cada espaço tem sua cor.
- **Azulejo:** o mês vira um mural, um azulejo por dia.
- **Jardim:** cada categoria é um canteiro com o tamanho do gasto.

A tela Início muda por completo em cada tema. As outras telas têm uma estrutura só e recebem cores, letras e formas do tema. A escolha aparece no primeiro acesso, pode ser trocada a qualquer momento e fica salva na conta. Não haverá um quarto tema.

A demonstração usa uma data fixa, 28/12/2026, para o resultado ser sempre o mesmo nos vídeos.

Contraste AA, uso por teclado e respeito a movimento reduzido.

## 8. Livre para quem constrói
Organização interna, textos de apoio e bibliotecas menores.

## Fontes
- Teto do MEI: https://www.gov.br/memp/pt-br/prospera-mei/teto-do-mei
- Teto de 2028: https://www.jettax.com.br/blog/novo-limite-do-mei-o-que-muda-com-a-lei-complementar-238-2026/

## Acréscimo: código aberto e configuração do login

O projeto será aberto, para pessoas sem experiência usarem e hospedarem na Vercel.

- A tela `#/configurar` fica fora do login, porque o login depende dela. Some quando a variável de ambiente existe.
- A pessoa cola o trecho `firebaseConfig`. O texto é validado, nunca executado, e uma chave de conta de serviço é recusada.
- O resultado é uma única variável, `VITE_FIREBASE_CONFIG`. Ela sempre vence a configuração de teste guardada no navegador.
- Nenhuma configuração é aceita pelo endereço da página.
