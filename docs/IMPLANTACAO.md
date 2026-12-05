# Implantação com Docker

O NutraBem roda em qualquer servidor com Docker (VPS, nuvem pública ou data center próprio).
São três serviços: `db` (PostgreSQL 17), `migrate` (aplica as migrações e sai) e `web` (Next.js).

## Subir

```bash
cp .env.docker.example .env
# preencha os segredos (cada um com: openssl rand -base64 32)
docker compose up -d --build
```

O app fica em `http://127.0.0.1:3000`. O banco não é exposto fora da rede interna do Compose.

## Produção

- **HTTPS obrigatório.** Coloque um proxy reverso com TLS na frente (Caddy, Nginx, Traefik) e
  ajuste `AUTH_URL` para o endereço `https://`; os cookies passam a ser `Secure`.
- **Guarde a `FIELD_ENCRYPTION_KEY` fora do servidor** (cofre de senhas/gerenciador de segredos).
  Sem ela os registros cifrados não podem ser lidos; com ela vazada junto com o banco, podem.
- **Backup:** `docker compose exec db pg_dump -U nutrabem nutrabem > backup.sql`. O backup contém
  os dados de saúde cifrados; proteja-o como dado sensível.
- **Atualizar:** `git pull && docker compose up -d --build` (o `migrate` roda antes do `web`).
- O contêiner `web` roda como usuário sem privilégios, com sistema de arquivos somente leitura e
  sem capabilities. A rota `/api/saude` serve ao healthcheck e não toca no banco.

## Recuperação de senha por e-mail

Defina `SMTP_URL` (ex.: `smtps://usuario:senha@smtp.seu-provedor.com.br:465`) e `MAIL_FROM` no
`.env` e reinicie o `web`. Sem `SMTP_URL`, a opção "Esqueci minha senha" não aparece.

- O link vale 60 minutos, só pode ser usado uma vez e, ao trocar a senha, todas as sessões
  abertas são encerradas.
- A resposta é a mesma exista ou não a conta (não revela quais e-mails estão cadastrados).
- O e-mail não contém dados de saúde, e falhas de envio não registram o endereço.
- Trocar a senha não afeta os registros: a chave dos dados fica no servidor, não na senha.

Para testar sem um provedor real, suba a caixa falsa e abra `http://127.0.0.1:8025`:

```bash
SMTP_URL=smtp://mailpit:1025 docker compose --profile email-teste up -d
```

## Rotação da chave de criptografia

Cada registro guarda a versão da chave usada (`keyVersion`), então a troca é feita sem parar o
serviço:

1. Gere a nova chave: `openssl rand -base64 32`.
2. No `.env`, mova a chave atual para `FIELD_ENCRYPTION_KEYS_PREVIOUS="1:<chave antiga>"`, ponha a
   nova em `FIELD_ENCRYPTION_KEY` e mude `FIELD_ENCRYPTION_KEY_VERSION=2`.
3. `docker compose up -d` (o app passa a ler as duas e gravar só com a nova).
4. `docker compose --profile manutencao run --rm rotacionar-chave` recifra o que falta. Ele mostra
   só contagens, nunca ids ou conteúdo, e não muda a revisão dos registros.
5. Confirme com `docker compose --profile manutencao run --rm rotacionar-chave --verificar` (deve mostrar "Pendentes: 0") e então
   remova a chave antiga do `.env` e reinicie. Guarde a chave antiga junto aos backups antigos,
   que continuam cifrados com ela.

Na próxima rotação, use a versão 3 e assim por diante.

## Rede com proxy corporativo

Se o build falhar com `SELF_SIGNED_CERT_IN_CHAIN`, passe a CA do proxy:

```bash
docker build --secret id=ca_cert,src=/caminho/ca.crt --target runner -t nutrabem-web .
```

## Desenvolvimento sem Docker

Com um PostgreSQL local, crie `apps/web/.env.local` a partir de `.env.example` e rode
`pnpm --filter @nutrabem/db migrate:deploy` e `pnpm dev`.

## Limitações conhecidas (próximos passos)

- O limite de tentativas de login fica em memória: vale para uma instância do `web`.
