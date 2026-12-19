# Third-party notices and distribution scope

The application source is provided for review without a general open-source licence. No MIT licence is automatically applied to the project's own code. The fictional fixtures and their generator are identified in the [asset provenance record](docs/ASSET_PROVENANCE.md).

Direct runtime dependencies are React, React DOM and Framer Motion. Development and verification use TypeScript, Vite, the Vite React plugin, tsx, jsdom, Testing Library and their dependencies. Each package retains its own licence and notices; consult the package's licence files and the exact versions in `package-lock.json`. Installing a package does not transfer its rights to this project.

`node_modules/` and compiled bundles are not distributed in this source repository. If distributing a compiled bundle separately, preserve the applicable dependency notices and review the bundled components. System fonts and Unicode emoji glyphs are rendered by the user's environment; no font files are copied here.
