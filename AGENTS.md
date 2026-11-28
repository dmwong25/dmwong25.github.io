# Portfolio UX passes

When David asks to run a portfolio UX pass, use the current chat as coordinator and delegate to a reviewer and workers. “Run the next portfolio UX pass” starts this workflow. A focus such as “mobile navigation” narrows the pass.

1. Have `portfolio_reviewer` inspect the current local site. Consult [previous findings](docs/ux-review.md) for relevant regressions. For a sitewide pass, cover Home, Work, Photos, About, Notes, Listening, and broken-link recovery. Ask for ranked observations with a page, viewport or input method, reproduction steps, and an observable acceptance check.
2. Split the highest-impact findings between `portfolio_interaction_worker` and `portfolio_content_worker`. Assign each change to one owner. Workers can inspect their surfaces while the reviewer gathers evidence. The coordinator owns shared navigation, contact, recovery, and integration. In shared files, assign specific sections or selectors. If the client only offers general subagents, pass them the corresponding instructions from `.codex/agents/`.
3. Have workers exercise the changed flows in the local preview and return the files changed, results, and outstanding issues. Preserve the current photographic direction, David's wording and image proportions unless the request changes them. Keep unconnected edits intact.
4. Run `npm run check` and `npm run check:ux` from the integrated checkout. The README has the one-time browser setup. Give the original reviewer the acceptance checks and the updated preview. Have them independently repeat the affected journeys, including keyboard, phone and reduced-motion behavior where relevant. Route regressions back to the owning worker and retest the fix.
5. Record new findings and their retest outcomes in the review log. Report verified changes, open findings, and a desktop screenshot or recording David can see on his phone. Keep the working preview local unless David requests publication.

## Writing

Avoid em dashes in original writing. Preserve exact punctuation in quotations.
