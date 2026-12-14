/**
 * Browser half of the composer hints bundle.
 *
 * Renders up to three suggested next prompts in a row above the composer.
 * A click replaces a previously chosen option, or otherwise inserts the
 * suggestion at the caret without touching existing text. Tab applies the
 * first option the same way from the focused composer. Suggestions hide while
 * the Session runs.
 */
window.__ModuleLoader__.load({
  id: '@local/dsh-hints',
  factory(require) {
    const React = require('react')
    const h = React.createElement
    const { useEffect, useState } = React

    const en = {
      group: 'Suggested replies',
      tab: 'Tab',
      firstHint: 'Press Tab to use the first suggestion',
    }
    const zh = {
      group: '接下来可以这样问',
      tab: 'Tab',
      firstHint: '按 Tab 填入第一个建议',
    }

    const CSS = `
.dsh-hints{display:flex;flex-wrap:wrap;justify-content:center;align-items:center;gap:8px;box-sizing:border-box;width:100%;padding:0 2px 10px}
.dsh-hints-chip{display:inline-flex;align-items:center;gap:8px;min-width:0;max-width:100%;padding:6px 10px;border:1px solid var(--dsw-alias-border-l1);border-radius:999px;background:var(--dsw-alias-bg-layer-1);color:var(--dsw-alias-label-primary);font:inherit;font-size:13px;line-height:1.4;text-align:left;cursor:pointer;transition:background-color .12s ease,border-color .12s ease}
.dsh-hints-chip:hover{background:var(--dsw-alias-bg-layer-2);border-color:var(--dsw-alias-border-l2)}
.dsh-hints-chip:focus-visible{outline:2px solid var(--dsw-alias-brand-primary);outline-offset:2px}
.dsh-hints-chip[aria-pressed="true"]{border-color:var(--dsw-alias-brand-primary);background:color-mix(in srgb,var(--dsw-alias-brand-primary) 22%,transparent);box-shadow:inset 0 0 0 1px var(--dsw-alias-brand-primary);font-weight:500}
.dsh-hints-chip[aria-pressed="true"]::before{content:"";flex:none;width:7px;height:7px;border-radius:50%;background:var(--dsw-alias-brand-primary)}
.dsh-hints-chip[aria-pressed="true"]:hover{background:color-mix(in srgb,var(--dsw-alias-brand-primary) 30%,transparent)}
.dsh-hints-text{min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.dsh-hints-kbd{flex:none;padding:1px 5px;border:1px solid var(--dsw-alias-border-l1);border-radius:6px;color:var(--dsw-alias-label-secondary);font-size:11px;line-height:1.4}
@media (pointer:coarse){.dsh-hints-chip{min-height:44px}.dsh-hints-kbd{display:none}}
`

    const ENDPOINT = '/dsh-hints/suggest'
    const RETRY_DELAY_MS = 800
    const MAX_RETRIES = 4

    /**
     * Request suggestions for the Session's latest completed turn.
     * @param sessionId - the open Session.
     * @param signal - aborts a superseded request.
     * @param retry - how many pending answers to wait through.
     * @returns suggestion strings in recommendation order.
     */
    async function requestSuggestions(sessionId, signal, retry) {
      const response = await fetch(new URL(ENDPOINT, window.location.origin).href, {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ sessionId }),
        credentials: 'same-origin',
        signal,
      })
      if (!response.ok) return []
      const value = await response.json()
      if (value?.status === 'pending' && retry < MAX_RETRIES) {
        await new Promise(resolve => setTimeout(resolve, RETRY_DELAY_MS))
        if (signal.aborted) return []
        return requestSuggestions(sessionId, signal, retry + 1)
      }
      const items = Array.isArray(value?.suggestions) ? value.suggestions : []
      return items.filter(item => typeof item === 'string' && item.trim() !== '').slice(0, 3)
    }

    /**
     * Focus the composer editor unless it already owns focus.
     */
    function focusEditor() {
      const editor = document.querySelector('[data-composer-input]')
      if (editor !== null && document.activeElement !== editor && typeof editor.focus === 'function') {
        requestAnimationFrame(() => editor.focus())
      }
    }

    /**
     * Apply one suggestion: replace a previously chosen option, otherwise
     * insert at the current caret without touching existing text.
     * @param actions - the slot's input action face.
     * @param items - current suggestions.
     * @param draft - current composer text.
     * @param text - suggestion text.
     */
    function applySuggestion(actions, items, draft, text) {
      if (items.includes(draft)) {
        actions.setDraft(text)
      } else {
        const span = actions.captureInsertion()
        if (!actions.insertText(text, span)) {
          actions.insertText(text, actions.captureInsertion())
        }
      }
      focusEditor()
    }

    /**
     * Suggestion row above the composer.
     * @param props - slot props.
     * @returns the row, or null while it has nothing to show.
     */
    function Hints(props) {
      const { sessionId, inputActions, useInput, useSessionStatus, t } = props
      const draft = useInput(state => state.draft)
      const running = useSessionStatus(statuses => statuses.get(sessionId)?.running)
      const [items, setItems] = useState([])
      const [editorFocused, setEditorFocused] = useState(false)

      useEffect(() => {
        const syncFocus = () => {
          const active = document.activeElement
          setEditorFocused(active !== null && typeof active.closest === 'function'
            && active.closest('[data-composer-input]') !== null)
        }
        document.addEventListener('focusin', syncFocus)
        document.addEventListener('focusout', syncFocus)
        syncFocus()
        return () => {
          document.removeEventListener('focusin', syncFocus)
          document.removeEventListener('focusout', syncFocus)
        }
      }, [])

      useEffect(() => {
        if (running !== false) {
          setItems([])
          return undefined
        }
        let cancelled = false
        const controller = new AbortController()
        // A Session switch reuses this component; never show the previous Session's chips.
        setItems([])
        requestSuggestions(sessionId, controller.signal, 0).then((next) => {
          if (!cancelled) setItems(next)
        }).catch(() => {
          if (!cancelled) setItems([])
        })
        return () => {
          cancelled = true
          controller.abort()
        }
      }, [sessionId, running])

      const visible = running === false && items.length > 0

      useEffect(() => {
        if (!visible) return undefined
        const onKeyDown = (event) => {
          if (event.key !== 'Tab' || event.shiftKey || event.altKey || event.ctrlKey || event.metaKey) return
          if (event.defaultPrevented) return
          const active = document.activeElement
          if (active === null || typeof active.closest !== 'function') return
          if (active.closest('[data-composer-input]') === null) return
          if (items.length === 0) return
          event.preventDefault()
          applySuggestion(inputActions, items, draft, items[0])
        }
        document.addEventListener('keydown', onKeyDown, true)
        return () => document.removeEventListener('keydown', onKeyDown, true)
      }, [visible, items, inputActions, draft])

      if (!visible) return null
      const label = typeof t === 'function' ? t('group') : 'Suggested replies'
      const selectedIndex = items.indexOf(draft)
      const tabHint = editorFocused
      return h(React.Fragment, null,
        h('style', { key: 'style' }, CSS),
        h('div', { className: 'dsh-hints', role: 'group', 'aria-label': label },
          items.map((text, index) => h('button', {
            key: `${index}:${text}`,
            type: 'button',
            className: 'dsh-hints-chip',
            'aria-pressed': index === selectedIndex,
            title: index === 0 && typeof t === 'function' ? `${text} — ${t('firstHint')}` : text,
            onMouseDown: (event) => event.preventDefault(),
            onClick: () => applySuggestion(inputActions, items, draft, text),
          },
          h('span', { className: 'dsh-hints-text' }, text),
          index === 0 && tabHint
            ? h('kbd', { className: 'dsh-hints-kbd', 'aria-hidden': true }, typeof t === 'function' ? t('tab') : 'Tab')
            : null)),
        ))
    }

    return {
      inject: ['slots', 'locale'],
      apply(ctx) {
        ctx.effect(() => ctx.locale.register('hints', {
          en,
          zh,
          ja: en,
          es: en,
          fr: en,
          de: en,
          pt: en,
          ru: en,
        }), 'dsh-hints: locale')
        ctx.slots.inject('conversation.input.dock', () => ctx.slots.register({
          name: 'conversation.input.dock',
          id: 'dsh-hints',
          order: 30,
          locale: 'hints',
        }, Hints))
      },
    }
  },
})
