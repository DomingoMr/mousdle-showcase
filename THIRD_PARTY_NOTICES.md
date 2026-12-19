# Third-party notices and distribution scope

The project's own code, fixture generator and original fictional resources follow the [limited technical-evaluation licence](LICENSE). Third-party packages retain their own licences, copyright notices and permissions; the project's licence does not replace or restrict those terms.

## Runtime dependencies

The following direct and transitive runtime packages are recorded in [package-lock.json](package-lock.json). The licence column reports each package's declaration in that lockfile. Consult the licence text included with the exact installed version for its full terms and copyright notices.

| Package | Locked version | Declared licence |
| --- | --- | --- |
| [framer-motion](https://www.npmjs.com/package/framer-motion/v/12.43.0) | 12.43.0 | MIT |
| [motion-dom](https://www.npmjs.com/package/motion-dom/v/12.43.0) | 12.43.0 | MIT |
| [motion-utils](https://www.npmjs.com/package/motion-utils/v/12.39.0) | 12.39.0 | MIT |
| [react](https://www.npmjs.com/package/react/v/19.3.1) | 19.3.1 | MIT |
| [react-dom](https://www.npmjs.com/package/react-dom/v/19.3.1) | 19.3.1 | MIT |
| [scheduler](https://www.npmjs.com/package/scheduler/v/0.28.0) | 0.28.0 | MIT |
| [tslib](https://www.npmjs.com/package/tslib/v/2.9.1) | 2.9.1 | 0BSD |

## Development and verification tools

TypeScript, Vite, the Vite React plugin, tsx, jsdom and Testing Library retain their respective licences, as do their dependencies. These include declarations other than MIT: for example, TypeScript declares Apache-2.0, `caniuse-lite` declares CC-BY-4.0 and `mdn-data` declares CC0-1.0. Their versions and declarations are recorded in the lockfile. This list does not imply that every development dependency is included in the application's browser bundle.

## Resources and distribution

The [asset provenance record](docs/ASSET_PROVENANCE.md) identifies the project-created fictional datasets, SVG artwork and synthesized WAVs. System fonts and Unicode emoji glyphs are rendered by the user's environment; no font files or external emoji artwork are bundled.

`node_modules/` and compiled bundles are not committed to this source repository. Preserve third-party licence texts and notices when redistributing components under the permissions that apply to them. Distribution or product use of the project's own code and resources remains governed separately by [LICENSE](LICENSE).
