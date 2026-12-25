# Ritmo — acesso, perfil e painel gestor

O GitHub Pages é uma hospedagem estática. O modo local continua disponível até você
configurar seu próprio projeto Supabase. **Não existe senha padrão, gestor pré-criado
ou MFA simulado.** A autenticação online depende desse projeto.

## 1. Criar o projeto

1. Acesse [Supabase](https://supabase.com/dashboard) e crie um projeto em sua conta.
   Escolha a região e o plano de acordo com suas necessidades; verifique os limites
   e custos atuais no painel. Guarde a senha do banco em um gerenciador de senhas.
2. Abra **SQL Editor** no painel do projeto. Execute o arquivo
   [supabase/migrations/20261225000000_ritmo_access.sql](supabase/migrations/20261225000000_ritmo_access.sql).
   O script cria as tabelas, funções, políticas RLS e auditoria do gestor.
3. Em **Authentication**, habilite cadastro por e-mail e senha e confirmação de e-mail.
   Configure comprimento mínimo de senha de 12 caracteres, troca segura de senha e
   MFA TOTP (aplicativo autenticador). Desabilite outros fatores se não for utilizá-los.
   Para uso real com usuários externos, configure seu SMTP/dominio verificado; o
   serviço de e-mail padrão tem restrições. Configure limites de envio e CAPTCHA
   conforme a necessidade. Não desative a confirmação de e-mail.

## 2. URLs do app

Em **Authentication → URL Configuration**, configure:

- Site URL: `https://basbruno.github.io/ritmo-fitness/`
- Redirect URLs:
  - `https://basbruno.github.io/ritmo-fitness/`
  - `https://basbruno.github.io/ritmo-fitness/?auth=recovery`
  - `https://basbruno.github.io/ritmo-fitness/?auth=invite`

Use os templates oficiais de confirmação, recuperação e convite do Supabase com
os links do provedor. Este app estático usa o fluxo implícito de Auth JS; os tokens
são mantidos no armazenamento de sessão da aba, nunca nos dados fitness.

## 3. Conectar ao GitHub

No projeto, copie a **Project URL** (`https://<projeto>.supabase.co`) e a
**Publishable key** (começa com `sb_publishable_`; a chave anon legada também é aceita).
Edite [auth-config.js](auth-config.js), preenchendo somente esses dois valores.

```js
window.RITMO_CONFIG = Object.freeze({
  supabaseUrl: "https://SEU-PROJETO.supabase.co",
  publishableKey: "sb_publishable_SUA_CHAVE",
  inviteEnabled: false
});
```

**Nunca** publique chave secret, service_role, senha de banco, token de sessão,
senha de usuário ou segredo MFA. A chave publicável é projetada para o navegador;
as políticas RLS e as funções do banco são a autorização real.

Faça commit na branch main, espere a publicação do Pages e abra o Ritmo.
Se o login não carregar, confirme a URL/chave, o status do serviço e o SQL.
O modo local permanece disponível.

## 4. Bruno: ativar o gestor

1. Abra o Ritmo, toque em **Criar conta** e informe seu próprio e-mail.
2. Confirme o e-mail, entre e preencha o perfil (nome, idade, peso, altura e sexo).
3. Em **Conta → Segurança em duas etapas**, configure o autenticador e confirme o código.
4. No SQL Editor privado, execute o comando abaixo, substituindo o e-mail pelo seu
   e-mail confirmado. Não coloque esse comando preenchido no GitHub.

```sql
update public.ritmo_accounts a set role='manager'
from auth.users u
where a.user_id=u.id
  and lower(u.email)=lower('SEU-EMAIL-CONFIRMADO')
  and u.email_confirmed_at is not null
returning a.user_id,a.role;
```

5. Saia da conta e entre novamente. O painel exige TOTP/MFA verificado. Se a conta
   ainda não tiver fator, o app solicitará configuração antes de permitir o acesso.

O painel mostra nome, e-mail, data de cadastro, status e situação do MFA. Permite
suspender e reativar **acessos ao Ritmo** de membros. Não permite promover usuários
a gestor, desativar gestores, ler senhas ou acessar registros fitness de terceiros.
O proprietário do banco Supabase mantém seus privilégios de infraestrutura.

## 5. Convites pelo painel (opcional)

O cadastro autônomo funciona sem esta função. Para habilitar **Convidar usuário**:

1. Instale a CLI Supabase e autentique-se. No diretório do repositório:
   `supabase link --project-ref SEU-PROJECT-REF`.
2. Configure o segredo do endereço permitido:
   `supabase secrets set RITMO_SITE_URL=https://basbruno.github.io/ritmo-fitness/`.
3. Publique:
   `supabase functions deploy ritmo-invite --no-verify-jwt`.
   A função valida o token via Auth, verifica a permissão de gestor com AAL2 no
   banco, aplica limite de convites e usa a chave de serviço apenas no servidor.
   O flag desativa a verificação legada do gateway; não desativa a verificação
   explícita dentro da função.
4. Em auth-config.js, altere `inviteEnabled` para `true`, publique e teste.
   Configure SMTP de envio antes de convidar pessoas.

## 6. Migrar registros existentes com segurança

O modo local não é uma conta protegida. Em **Conta**, exporte o backup local.
Entre na sua conta online e importe o JSON pelo menu **Progresso**. Não importe
arquivos de outras pessoas ou de origem desconhecida. O app não copia automaticamente
dados de um modo ou conta para outro.

Os registros da conta online ficam no banco e, durante o uso, na memória da página.
O indicador do cabeçalho confirma sincronização. Se houver falha ou conflito entre
dispositivos, exporte backup antes de fechar/recarregar. O app não sobrescreve uma
revisão nova de outro dispositivo automaticamente.

## 7. Checklist antes de disponibilizar a terceiros

- [ ] Criar duas contas de teste distintas, A e B, com e-mail confirmado.
- [ ] A não consegue ler ou salvar dados pertencentes a B por requisição direta à API.
- [ ] Gestor sem AAL2 recebe erro de autorização nas funções administrativas.
- [ ] Membro com MFA configurado não lê nem salva dados usando apenas AAL1.
- [ ] Matricular TOTP, sair e autenticar de novo com código válido.
- [ ] Recuperar senha por e-mail, testar senha atual e nova senha.
- [ ] Suspender membro pelo gestor; confirmar bloqueio às operações do banco.
- [ ] Testar dois dispositivos simultaneamente, conflito e exportação de backup.
- [ ] Testar SMTP e convites; rever limites, política de privacidade e exclusão de dados.
- [ ] Conferir logs, HTTPS e políticas RLS no painel Supabase.

Esta entrega implementa a estrutura, mas não cria um projeto remoto ou uma conta
gestora real automaticamente. A integração de ponta a ponta requer as etapas acima.
Consulte a [autenticação por senha](https://supabase.com/docs/guides/auth/passwords),
[MFA](https://supabase.com/docs/guides/auth/auth-mfa) e
[Row Level Security](https://supabase.com/docs/guides/database/postgres/row-level-security).
