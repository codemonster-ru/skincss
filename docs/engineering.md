# SkinCSS engineering

Verify the scanner and generated CSS through the public compiler and Vite plugin. For scanner changes, cover automatic discovery and `source(none)`, explicit `@source` includes and `@source not` exclusions. Assert the emitted selector and declaration for a class found in an included source and the absence of classes from excluded sources. For Vite integration changes, build the existing playground against both workspace packages and check the emitted stylesheet. Exercise watch and browser behavior when the change affects them. Preserve documented CSS, ESM, CJS and type exports when changing package boundaries.

Use the Checks workflow for installation, package builds, the Vite playground and packing on PRs. Keep local fixture output and archives in the central Engineering evidence working area and use the Core closure policy after acceptance.

The Changesets workflow runs on pushes to `main`. Before merge, verify the current `main`, pending changesets and both package versions in the npm registry against the candidate. A configuration PR carries no changeset or version change. Stop before merge if the resulting Changesets run could publish a package without owner authority.
