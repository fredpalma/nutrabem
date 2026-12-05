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

## Rede com proxy corporativo

Se o build falhar com `SELF_SIGNED_CERT_IN_CHAIN`, passe a CA do proxy:

```bash
docker build --secret id=ca_cert,src=/caminho/ca.crt --target runner -t nutrabem-web .
```

## Desenvolvimento sem Docker

Com um PostgreSQL local, crie `apps/web/.env.local` a partir de `.env.example` e rode
`pnpm --filter @nutrabem/db migrate:deploy` e `pnpm dev`.

## Limitações conhecidas (próximos passos)

- Recuperação de senha por e-mail ainda não existe (exige configurar SMTP).
- Rotação da chave de criptografia: o campo `keyVersion` já existe, mas o processo de rotação
  ainda não foi implementado.
- O limite de tentativas de login fica em memória: vale para uma instância do `web`.
