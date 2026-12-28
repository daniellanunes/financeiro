# Gestor Financeiro Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Gestor financeiro básico, com visual premium, para demonstrar criação de sistemas com IA.

**Architecture:** Aplicativo React sem servidor próprio. Cálculos em módulo puro; telas falam com uma interface `Repositorio`, com uma versão de demonstração e outra no Firestore.

**Tech Stack:** React, TypeScript, Vite, vite-plugin-pwa, Firebase Auth e Firestore, Vitest, Firebase Emulator, Playwright.

**Spec:** `docs/superpowers/specs/2026-12-28-gestor-financeiro-design.md`

## Global Constraints
- Interface em português do Brasil. Moeda: real.
- Dinheiro sempre em centavos inteiros.
- Teto MEI: 2026 = 8100000, 2027 = 11000000, 2028 = 14000000 centavos.
- Segredos fora do Git. Dados de exemplo sempre fictícios.
- Visual: três temas (`cedula`, `azulejo`, `jardim`), padrão `cedula`; só a tela Início muda de estrutura.

## Review Focus
1. Valor digitado como `1.234,56`, `1234,5` ou vazio: converte certo ou explica o erro (Tarefa 1).
2. Virada de mês e de ano no fuso do Brasil: a data não muda de dia (Tarefa 1).
3. Pendente atrasado: continua no previsto (Tarefa 1).
4. Troca de conta no mesmo navegador: nada da conta anterior aparece (Tarefa 4).
5. Mês sem lançamentos: a peça visual mostra um estado vazio bonito (Tarefa 2).

### Task 1: Base e cálculos
**Files:** Create `src/dominio/tipos.ts`, `src/dominio/dinheiro.ts`, `src/dominio/resumo.ts`, `src/dominio/mei.ts`; Test `src/dominio/*.test.ts`

**Interfaces — Produces:**
- `type TipoEspaco = 'pessoal' | 'mei' | 'empresa'`
- `type Lancamento = { id: string; espaco: TipoEspaco; descricao: string; categoria: string; centavos: number; tipo: 'entrada' | 'saida'; data: string; pago: boolean }` (`data` em `AAAA-MM-DD`)
- `lerReais(texto: string): number | null`; `formatarReais(centavos: number): string`
- `resumir(lancamentos: Lancamento[], saldoInicial: number, hoje: string): { saldo: number; previsto: number; entrou: number; saiu: number }`
- `medirTeto(lancamentos: Lancamento[], ano: number): { usado: number; teto: number; percentual: number; nivel: 'ok' | 'atencao' | 'acima' | 'excesso' }`

- [ ] Criar o projeto Vite e o Git; `npm test` roda.
- [ ] Testes que falham: `lerReais('1.234,56') === 123456`; `lerReais('1234,5') === 123450`; `lerReais('') === null`; `lerReais('-5') === null`.
- [ ] Testes de `resumir` com saldo inicial 100000, entrada paga 50000, saída paga 20000, saída pendente atrasada 10000 e lançamento de 1º de janeiro: saldo 130000 e previsto 120000 em 28/12.
- [ ] Testes de `medirTeto`: 79%, 80%, 100%, 101% e 121% de 2026 resultam em `ok`, `atencao`, `atencao`, `acima`, `excesso`.
- [ ] Implementar, ver os testes passarem e gravar no Git.

### Task 2: Telas com a demonstração
**Files:** Create `src/dados/repositorio.ts`, `src/dados/demonstracao.ts`, `src/temas/Cedula.tsx`, `src/temas/Azulejo.tsx`, `src/temas/Jardim.tsx`, `src/temas/geometria.ts`, `src/telas/Inicio.tsx`, `src/telas/Lancamentos.tsx`, `src/componentes/FormLancamento.tsx`, `src/estilo/tokens.css`; Test `e2e/demonstracao.spec.ts`

**Interfaces — Consumes:** Tarefa 1. **Produces:**
- `interface Repositorio { observar(espaco: TipoEspaco, aoMudar: (l: Lancamento[]) => void): () => void; salvar(l: Lancamento): Promise<void>; excluir(id: string): Promise<void> }`
- `type PropsInicio = { cabecalho: ReactNode; lancamentos: Lancamento[]; resumo: Resumo; hoje: string; espaco: TipoEspaco }`, recebido pelos três temas

- [ ] Teste no navegador: abrir a demonstração, adicionar saída paga de `50,00`, ver o saldo cair 5000 centavos, editar e excluir.
- [ ] Teste: mês vazio mostra a mensagem "Seu mês começa no primeiro lançamento".
- [ ] Teste: trocar de tema mantém o mesmo saldo e a escolha continua depois de recarregar.
- [ ] Construir as telas nos três temas, com troca de espaço, medidor do MEI e totais da Empresa.
- [ ] Conferir em 390 px e 1440 px, teclado e movimento reduzido; gravar no Git.

### Task 3: Regras do banco
**Files:** Create `firestore.rules`, `firebase.json`; Test `testes-regras/regras.test.ts`

- [ ] Testes no emulador: dono lê e grava; outra pessoa, visitante e e-mail não verificado são negados; `centavos` decimal, zero ou negativo é negado; campo extra é negado.
- [ ] Escrever as regras para `usuarios/{uid}` e `usuarios/{uid}/lancamentos/{id}`; testes passam; gravar no Git.

### Task 4: Login e dados reais
**Files:** Create `src/dados/firebase.ts`, `src/dados/repositorioFirestore.ts`, `src/telas/Entrar.tsx`, `src/telas/Configuracoes.tsx`; Test `e2e/login.spec.ts`

**Interfaces — Consumes:** `Repositorio` da Tarefa 2.

- [ ] Teste no emulador: criar conta A, lançar, sair, entrar como B e não ver nada de A.
- [ ] Teste: exportar gera arquivo com o lançamento; excluir a conta apaga lançamentos e usuário.
- [ ] Implementar login, recuperação, verificação de e-mail e Configurações; gravar no Git.

### Task 5: PWA e publicação
**Files:** Modify `vite.config.ts`; Create ícones em `public/`, cabeçalhos em `firebase.json`

- [ ] Configurar manifesto, ícones e aviso de nova versão. Teste: a versão compilada abre sem internet.
- [ ] CSP sem erros no console com o login funcionando.
- [ ] Revisão de segurança e de código; corrigir o que for real.
- [ ] Publicar somente depois da autorização do usuário.
