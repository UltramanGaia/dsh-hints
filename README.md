# Composer hints

Suggests 1-3 next user prompts above the composer after a turn ends, most
recommended first. Clicking a suggestion fills the composer; pressing Tab in
the empty composer fills the first one.

The suggestions come from one extra model call per completed turn, made
through `ctx.llm` on the Session's own provider/model route with the lowest
reasoning effort that route advertises (no explicit effort when the adapter
reports none). The Host starts that call in the background as soon as the turn
ends, and caches the result per Session and turn, so several tabs or a page
reload do not call the model twice for one turn. Nothing is shown until the
suggestions are ready.

Selecting an option replaces a previously selected one; from any other draft it
is inserted at the caret instead, leaving existing text untouched. Tab applies
the first option the same way. The row hides while the agent runs. Suggestions
are not written to the Session log; they are regenerated after a Harness
restart (or generated on demand when an old idle Session is opened).

This bundle serves a `POST /dsh-hints/suggest` endpoint for its browser half.
The endpoint accepts only an authenticated owner peer and returns the cached
suggestions for the Session's latest completed turn.
