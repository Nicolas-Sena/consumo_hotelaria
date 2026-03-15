# Sistema de Consumo Hotelaria

## Como rodar localmente

```bash
npm install
npm start
```

## Como fazer deploy na Vercel

1. Suba o projeto pro GitHub
2. Acesse vercel.com e importe o repositório
3. Adicione as variáveis de ambiente:
   - REACT_APP_SUPABASE_URL
   - REACT_APP_SUPABASE_ANON_KEY
4. Clique em Deploy

## Variáveis de ambiente (.env)

Crie um arquivo `.env` na raiz com:
```
REACT_APP_SUPABASE_URL=sua_url_aqui
REACT_APP_SUPABASE_ANON_KEY=sua_chave_aqui
```
