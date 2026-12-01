# live order trackerz

we provide live order tracking for online shop, with sse coded by pure hand

git repo : https://github.com/dilaneeshvaran/tp-1-boutique-web-temps-real

## launch

with docker :

```bash
docker compose up --build -d
```

app runs on http://localhost:3000

### dev mode (without docker)

```bash
git clone https://github.com/dilaneeshvaran/tp-1-boutique-web-temps-real.git .
npm install
npm run dev
```

the json db is created in data/db.json with seed data.

## API documentation

### GET /users

returns all users.

### GET /products

returns all products with their stock.

By Dilan EESHVARAN 5IWB
