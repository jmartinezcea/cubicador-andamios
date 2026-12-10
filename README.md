# Cubicador de andamios

Aplicación web para cubicar andamios industriales a partir de fotos de terreno, planos o croquis, y revisar el despiece y el costo de arriendo.

## Variables de entorno

Copia `.env.example` a `.env`. La clave solo la usa el servidor.

- `OPENROUTER_API_KEY`: credencial de OpenRouter. Sin ella el cálculo responde error y los casos de ejemplo siguen disponibles.
- `OPENROUTER_MODEL`: modelo por defecto si la solicitud no trae uno. El valor de partida es `deepseek/deepseek-v4.1-flash`.

Look at the [Nuxt documentation](https://nuxt.com/docs/getting-started/introduction) to learn more.

## Setup

Make sure to install dependencies:

```bash
# npm
npm install

# pnpm
pnpm install

# yarn
yarn install

# bun
bun install
```

## Development Server

Start the development server on `http://localhost:3000`:

```bash
# npm
npm run dev

# pnpm
pnpm dev

# yarn
yarn dev

# bun
bun run dev
```

## Production

Build the application for production:

```bash
# npm
npm run build

# pnpm
pnpm build

# yarn
yarn build

# bun
bun run build
```

Locally preview production build:

```bash
# npm
npm run preview

# pnpm
pnpm preview

# yarn
yarn preview

# bun
bun run preview
```

Check out the [deployment documentation](https://nuxt.com/docs/getting-started/deployment) for more information.
