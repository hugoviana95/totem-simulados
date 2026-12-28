# Administração: verificação em duas etapas

A área `/admin` pede, além do login (e-mail ou Google), um código de 6 números de um aplicativo autenticador no celular (Google Authenticator, Microsoft Authenticator, 1Password etc.). Usa o MFA TOTP do próprio Supabase Auth, sem custo. Os alunos não são afetados.

## Como funciona

1. O admin entra no site normalmente. A sessão começa no nível `aal1`.
2. Ao abrir qualquer página ou ação de admin, `exigirAdmin()` (`src/lib/auth.ts`) vê que a sessão não é `aal2` e manda para `/admin/verificar?proximo=...`.
3. Na primeira vez, a tela gera um QR code (`supabase.auth.mfa.enroll`). Depois de ler o QR, o admin digita o código e a sessão vira `aal2` (`mfa.challengeAndVerify`).
4. Nas próximas vezes, a tela só pede o código. A sessão fica `aal2` até sair da conta; um login novo pede o código de novo.

Também passam pela verificação a liberação automática de simulados para o admin (`liberarParaAdmin`, na prova e no PDF).

**Dica:** ao cadastrar, guarde a chave de texto que aparece embaixo do QR num gerenciador de senhas, ou leia o QR em dois aparelhos. Com isso, perder um celular não tira o acesso.

## Perdi o celular: como recuperar o acesso

O código do aplicativo não é necessário para entrar no Supabase. Para remover o aplicativo cadastrado:

1. Entre no painel do Supabase (projeto `vgjykmovrphoqcxhobwi`) com a sua conta, que deve ter duas etapas próprias.
2. **Authentication → Users**, abra o seu usuário e remova o fator em **Multi-factor authentication** (ou, no SQL Editor: `delete from auth.mfa_factors where user_id = '<id do usuário>';`).
3. Abra `/admin` no site: a tela mostra um QR code novo para cadastrar o aplicativo de novo.

Antes de remover, confirme no painel que o usuário é o seu. Quem tem acesso ao painel do Supabase consegue fazer isso, então proteja essa conta (e a do GitHub e da Vercel) com duas etapas.

## No banco

Desde 28/12/2026, `privado.eh_admin()` também exige sessão `aal2` (migração `20261228013500_eh_admin_exige_aal2.sql`). Sem o código, a conta de admin vê no banco só o que é dela, como um aluno.

Se o aplicativo for perdido, o caminho acima basta: apagar o fator e cadastrar de novo. Só se for preciso usar as telas de admin antes disso, rode no SQL Editor o comando de voltar atrás que está no topo dessa migração, e depois aplique a migração de novo.
