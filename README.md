# McGeeLee's Blog

Hexo 8 static blog configured for Cloudflare Pages.

## Requirements

- Node.js 24.19.0 (the version is pinned in `.node-version`)
- npm 11
- Git submodules enabled

## Local development

```bash
git submodule update --init --recursive
npm ci
npm run dev
```

To test the generated site with the Cloudflare Pages runtime:

```bash
npm run preview
```

## Cloudflare Pages Git deployment

Create a Pages project from this repository with these build settings:

- Production branch: `main`
- Build command: `npm run build`
- Build output directory: `public`
- Node.js version: read automatically from `.node-version`

The repository includes `wrangler.jsonc` as the Pages configuration source of
truth. The project name is `mcgeelee-blog`; change both that name and the `url`
in `_config.yml` before the first deployment if a different Pages project or
custom domain will be used.

## Direct upload

After authenticating Wrangler, build and deploy with:

```bash
npm run deploy
```
