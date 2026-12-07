# sv

Everything you need to build a Svelte project, powered by [`sv`](https://github.com/sveltejs/cli).

## Creating a project

If you're seeing this, you've probably already done this step. Congrats!

```sh
# create a new project
npx sv create my-app
```

To recreate this project with the same configuration:

```sh
# recreate this project
npx sv@1.3.0 create --template minimal --types ts --add prettier eslint vitest="usages:unit,component" playwright="demo:yes" tailwindcss="plugins:typography,forms" drizzle="database:d1" --install npm black-dawn-f765
```

## Adding features

Add features to your project with `sv add`:

```sh
npx sv add
```

For example, to add Tailwind CSS:

```sh
npx sv add tailwindcss
```

## Developing

Once you've created a project and installed dependencies with `npm install` (or `pnpm install` or `yarn`), start a development server:

```sh
npm run dev

# or start the server and open the app in a new browser tab
npm run dev -- --open
```

## API documentation

With the app running, open `http://localhost:5173/docs` for the Swagger UI. The generated OpenAPI document is available at `/openapi.json`.

## Clerk account sync

Configure a Clerk webhook to send `user.created` and `user.deleted` events to `/api/webhooks/clerk`. Set the webhook's signing secret as the `CLERK_WEBHOOK_SIGNING_SECRET` Cloudflare Worker secret. User configs are created or deleted asynchronously using the Clerk user ID.

## Database migrations

Apply the schema to the local D1 database before using the app:

```sh
npx wrangler d1 migrations apply dailies-tracker-db --local
```

Apply migrations to the production D1 database after deploying a new migration:

```sh
npx wrangler d1 migrations apply dailies-tracker-db --remote
```

## Building

To create a production version of your app:

```sh
npm run build
```

You can preview the production build with `npm run preview`.

> To deploy your app, you may need to install an [adapter](https://svelte.dev/docs/kit/adapters) for your target environment.
