# AgenticSystemCore node template

A starting point for a knowledge node: you write Markdown notes, the build makes a website for people and files for agents.
Every passage gets an address and a SHA-256 digest, so a quotation can be checked.
It runs on Cloudflare Pages (free plan) with the [AgenticSystemCore](https://github.com/andreibesleaga/agentic-system-core) engine 1.1.1.

You need a GitHub account, a Cloudflare account, and Node.js 22.13 or later if you want to build on your computer.

## 1. Use this template

On GitHub, choose **Use this template** > **Create a new repository**, then clone your new repository.

```bash
npm ci --ignore-scripts
```

## 2. Make it yours

Pick your Cloudflare Pages project name first: your address will usually be `https://<project-name>.pages.dev/`.

| File | Change |
|---|---|
| `agsc.config.json` | `site.base` (your address, ending in `/`), `site.title`, `site.tagline`, `bundle.id`, `bundle.operator` (`human:<your-github-name>`), `bundle.license_prose` |
| `content/index.md` | `base` (the same address), `title`, `description`, the text |
| `.well-known/security.txt` | `Contact:` (where a security problem of **your** site should be reported) |
| `content/concepts/`, `content/procedures/` | your notes |

**Licence of your notes.** `bundle.license_prose` is `CC0-1.0`: as it stands, everything you publish
is offered as public domain. Change it before publishing text you want to keep rights to.

## 3. Edit notes

A note is one Markdown file with a header between `---` lines. Copy a sample:

- `content/concepts/checkable-passage.md`: an idea. `kind` is required (for example `term` or `explainer`).
- `content/procedures/check-a-quoted-passage.md`: a how-to, with `When`, `Steps` and `Checks`.
- `content/concepts/start-here.md`: links the other two.

The file name is the note's address: lowercase letters, digits and hyphens. Link a note of the same
folder as `[text](file-name)`, one of another folder as `[text](../procedures/file-name)`.
`title` has 3 to 120 characters, `description` 40 to 200. Put quotes around a value that contains `: `.

The `prov` block says who wrote the note. The samples say `ai-assisted`. For a note you wrote yourself:

```yaml
prov:
  origin: human
  operator: human:<your-github-name>
```

## 4. Build and check

```bash
npm run build      # writes the site into www/
npm run check      # agsc ci: lint, two builds compared byte for byte, verdict
npm run validate   # the engine's checker on www/ (Level 2)
npm test           # builds a temporary copy and checks link set, digests and headers
npm run serve      # previews www/ with the headers applied (downloads wrangler)
```

Commit once before the first build. The build takes its date from the latest commit, and the
list of changes (`ledger.jsonl`) from the history; `npm run validate` fails without it.
Lines that start with `skipped:` name optional files that were not written. They are not errors.

## 5. Deploy to Cloudflare Pages

Commit and push your changes. Then, in the Cloudflare dashboard:

1. **Workers & Pages** > **Create application** > follow the link to **Pages** > **Import an existing Git repository**.
2. Choose your repository, then **Begin setup**.
3. Set the project name (the one you put in `site.base`) and the production branch `main`.
4. Framework preset: **None**.
5. Build command: `(git fetch --unshallow || true) && npm run build`
6. Build output directory: `www`
7. **Save and Deploy**.

`.node-version` selects Node.js 22. The first part of the build command fetches the full history
in case the clone is shallow; it does nothing harmful when the clone is already complete.
If your address differs from `site.base`, correct `site.base` and `content/index.md`, then push again.

The build writes `www/_headers`, which tells Cloudflare the media type of each file and sets the
security headers. Do not edit it. GitHub Pages is not an option: it cannot set these headers.

## 6. Check the live node

```bash
curl -sI https://<your-address>/.well-known/knowledge-linkset
node node_modules/agentic-system-core/tools/validate-wellknown https://<your-address>/.well-known/knowledge-linkset --level 2 --allow-network
```

The first command must show `content-type: application/linkset+json`. The second must report a pass.

## What "checkable passage" means

The build cuts each note into passages and lists them in `chunks.jsonl`, one per line, with the
passage's address (`iri`), section, text and the SHA-256 digest of the text. A person or an agent
who quotes a passage gives the address and the digest, and anyone can compare them with that file.
A matching digest shows the copy is unchanged. It is not a signature: the publisher can change
the text and the digest together.

## Good to know

- `security.txt` expires 364 days after the latest commit. Commit and deploy at least once a year.
- The workflow in `.github/workflows/agsc.yml` runs the same check on every push.
- The engine version is pinned in `package.json` and in the workflow. Change both together.
- `package.json` also sets `@traqula/parser-sparql-1-1` to 1.8.0 under `overrides`. Engine 1.1.1 asks for 1.4.0,
  which no longer works with the newer libraries npm installs beside it. Remove the override when you move to an
  engine release that names 1.8.0 or later itself.
- Questions and problems: [issues of the engine](https://github.com/andreibesleaga/agentic-system-core/issues).

## Licences

Code and configuration of this template: [Apache-2.0](LICENSE). The three sample notes and
`content/index.md`: [CC0 1.0](https://creativecommons.org/publicdomain/zero/1.0/).
The engine has its own licences.
