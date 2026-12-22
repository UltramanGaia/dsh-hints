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
  id: 'dsh-hints',
  factory(require) {
    const React = require('react')
    const h = React.createElement
    const { useEffect, useRef, useState } = React

    const en = {
      group: 'Suggested replies',
      tab: 'Tab',
      firstHint: 'Press Tab to use the first suggestion',
      refresh: 'Try other suggestions',
      autoRun: 'Auto-run',
      autoTitle: 'Auto-run suggestions',
      autoDescription: 'Sends the first suggestion automatically after each turn, for the selected number of rounds. It sends messages for you and spends tokens. Stops on approval requests, questions, long stalls, or when you press Stop.',
      autoRounds: 'Rounds',
      autoStart: 'Start',
      autoCancel: 'Cancel',
      autoRunning: 'Auto-run',
      autoFinishing: 'Finishing round',
      autoStop: 'Stop',
      autoNeedEmpty: 'Clear the composer before starting.',
    }
    const zh = {
      group: '接下来可以这样问',
      tab: 'Tab',
      firstHint: '按 Tab 填入第一个建议',
      refresh: '换一批',
      autoRun: '自动推进',
      autoTitle: '自动推进',
      autoDescription: '每轮结束后自动采用并发送第一条建议，持续指定轮数。会代替你发送消息并消耗 token；遇到审批、提问、长时间没有新建议或点击停止时结束。',
      autoRounds: '轮数',
      autoStart: '开始',
      autoCancel: '取消',
      autoRunning: '自动推进中',
      autoFinishing: '等待本轮回答',
      autoStop: '停止',
      autoNeedEmpty: '请先清空输入框再开始。',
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
.dsh-hints-refresh{flex:none;display:inline-flex;align-items:center;justify-content:center;width:30px;height:30px;padding:0;border:1px solid var(--dsw-alias-border-l1);border-radius:999px;background:transparent;color:var(--dsw-alias-label-secondary);cursor:pointer;transition:background-color .12s ease,border-color .12s ease,color .12s ease}
.dsh-hints-refresh:hover{background:var(--dsw-alias-bg-layer-2);border-color:var(--dsw-alias-border-l2);color:var(--dsw-alias-label-primary)}
.dsh-hints-refresh:focus-visible{outline:2px solid var(--dsw-alias-brand-primary);outline-offset:2px}
.dsh-hints-refresh:disabled{opacity:.6;cursor:default}
.dsh-hints-spin{animation:dsh-hints-spin .9s linear infinite}
@keyframes dsh-hints-spin{to{transform:rotate(360deg)}}
.dsh-hints-auto{display:inline-flex;align-items:center;gap:6px;padding:6px 10px;border:1px solid var(--dsw-alias-border-l1);border-radius:999px;background:transparent;color:var(--dsw-alias-label-secondary);font:inherit;font-size:13px;line-height:1.4;cursor:pointer;transition:background-color .12s ease,border-color .12s ease,color .12s ease}
.dsh-hints-auto:hover{background:var(--dsw-alias-bg-layer-2);border-color:var(--dsw-alias-border-l2);color:var(--dsw-alias-label-primary)}
.dsh-hints-auto:focus-visible{outline:2px solid var(--dsw-alias-brand-primary);outline-offset:2px}
.dsh-hints-dialog{box-sizing:border-box;width:340px;max-width:calc(100vw - 32px);padding:16px;border:1px solid var(--dsw-alias-border-l1);border-radius:14px;background:var(--dsw-alias-bg-overlay);color:var(--dsw-alias-label-primary)}
.dsh-hints-dialog::backdrop{background:rgb(0 0 0 / 35%)}
.dsh-hints-auto-title{margin-bottom:4px;font-size:13px;font-weight:500}
.dsh-hints-auto-desc{margin:0 0 8px;color:var(--dsw-alias-label-secondary);font-size:12px;line-height:1.5}
.dsh-hints-auto-warn{margin:0 0 8px;color:var(--dsw-alias-state-warn-primary);font-size:12px;line-height:1.5}
.dsh-hints-auto-controls{display:flex;flex-wrap:wrap;align-items:center;gap:8px}
.dsh-hints-auto-label{display:inline-flex;align-items:center;gap:6px;color:var(--dsw-alias-label-secondary);font-size:12px}
.dsh-hints-auto-input{width:64px;padding:4px 8px;border:1px solid var(--dsw-alias-border-l1);border-radius:8px;background:var(--dsw-alias-bg-base);color:var(--dsw-alias-label-primary);font:inherit;font-size:13px}
.dsh-hints-auto-start,.dsh-hints-auto-cancel,.dsh-hints-auto-stop{padding:5px 12px;border-radius:999px;font:inherit;font-size:12px;line-height:1.4;cursor:pointer}
.dsh-hints-auto-start{border:1px solid var(--dsw-alias-brand-primary);background:color-mix(in srgb,var(--dsw-alias-brand-primary) 16%,transparent);color:var(--dsw-alias-label-primary)}
.dsh-hints-auto-start:disabled{opacity:.5;cursor:default}
.dsh-hints-auto-cancel,.dsh-hints-auto-stop{border:1px solid var(--dsw-alias-border-l1);background:transparent;color:var(--dsw-alias-label-secondary)}
.dsh-hints-auto-cancel:hover,.dsh-hints-auto-stop:hover{background:var(--dsw-alias-bg-layer-2);color:var(--dsw-alias-label-primary)}
.dsh-hints-auto-cancel:focus-visible,.dsh-hints-auto-stop:focus-visible,.dsh-hints-auto-start:focus-visible{outline:2px solid var(--dsw-alias-brand-primary);outline-offset:2px}
.dsh-hints-auto-status-row{justify-content:center}
.dsh-hints-auto-status{color:var(--dsw-alias-label-secondary);font-size:12px}
.dsh-hints-auto-status::before{content:"";display:inline-block;width:6px;height:6px;margin-right:6px;border-radius:50%;background:var(--dsw-alias-brand-primary);vertical-align:middle}
@media (pointer:coarse){.dsh-hints-chip{min-height:44px}.dsh-hints-kbd{display:none}.dsh-hints-refresh{width:44px;height:44px}.dsh-hints-auto{min-height:44px}}
`

    const ENDPOINT = '/dsh-hints/suggest'
    const AUTO_ENDPOINT = '/dsh-hints/auto-run'
    const AUTO_TAB_KEY = 'dsh-hints:tab-id'
    const RETRY_DELAY_MS = 800
    const MAX_RETRIES = 6
    const AUTO_RETRY_DELAYS = [5_000, 10_000, 20_000, 30_000, 30_000, 30_000, 30_000, 30_000, 30_000, 30_000]

    /** Stable per-tab id that survives a page refresh but not a new tab. */
    let tabIdCache = null
    function currentTabId() {
      if (tabIdCache !== null) return tabIdCache
      try {
        const stored = window.sessionStorage.getItem(AUTO_TAB_KEY)
        if (stored !== null && stored !== '') {
          tabIdCache = stored
          return stored
        }
        const created = typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function'
          ? crypto.randomUUID()
          : `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 12)}`
        window.sessionStorage.setItem(AUTO_TAB_KEY, created)
        tabIdCache = created
      } catch {
        tabIdCache = `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 12)}`
      }
      return tabIdCache
    }

    /**
     * Read or write the durable auto-run record on the Host.
     * @param method - GET or POST.
     * @param payload - query/session fields.
     * @returns the parsed reply, or null on transport failure.
     */
    async function autoRunRequest(method, payload) {
      const url = new URL(AUTO_ENDPOINT, window.location.origin)
      if (method === 'GET') url.searchParams.set('sessionId', payload.sessionId)
      const response = await fetch(url.href, method === 'GET'
        ? { method: 'GET', credentials: 'same-origin' }
        : {
            method: 'POST',
            headers: { 'content-type': 'application/json' },
            body: JSON.stringify(payload),
            credentials: 'same-origin',
          })
      if (!response.ok) return null
      return response.json()
    }

    /**
     * Request suggestions for the Session's latest completed turn.
     * @param sessionId - the open Session.
     * @param signal - aborts a superseded request.
     * @param retry - how many pending answers to wait through.
     * @param refresh - reject the current batch and ask for a new one.
     * @returns suggestion strings in recommendation order.
     */
    async function requestSuggestions(sessionId, signal, retry, refresh = false) {
      const response = await fetch(new URL(ENDPOINT, window.location.origin).href, {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify(refresh ? { sessionId, refresh: true } : { sessionId }),
        credentials: 'same-origin',
        signal,
      })
      if (!response.ok) return []
      const value = await response.json()
      if (value?.status === 'pending' && retry < MAX_RETRIES) {
        await new Promise(resolve => setTimeout(resolve, RETRY_DELAY_MS))
        if (signal.aborted) return []
        return requestSuggestions(sessionId, signal, retry + 1, refresh)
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
      const status = useSessionStatus(statuses => statuses.get(sessionId))
      const running = status?.running
      const pendingInteraction = status?.pendingInteraction
      const [items, setItems] = useState([])
      const [editorFocused, setEditorFocused] = useState(false)
      const [refreshing, setRefreshing] = useState(false)
      const [autoOpen, setAutoOpen] = useState(false)
      const [autoRounds, setAutoRounds] = useState('3')
      const [autoRun, setAutoRun] = useState(null)
      const refreshController = useRef(null)
      const autoDialogRef = useRef(null)
      const autoArmedRef = useRef(false)
      const autoSubmittedRef = useRef(false)
      const autoFinalRunningRef = useRef(false)
      const tabId = useRef(null)
      if (tabId.current === null) tabId.current = currentTabId()
      const autoRunRef = useRef(null)
      autoRunRef.current = autoRun

      const stopAuto = (keepRecord = false) => {
        autoArmedRef.current = false
        autoSubmittedRef.current = false
        autoFinalRunningRef.current = false
        if (!keepRecord) {
          void autoRunRequest('POST', { action: 'stop', sessionId, owner: tabId.current })
        }
        setAutoRun(null)
      }

      useEffect(() => () => {
        if (refreshController.current !== null) refreshController.current.abort()
        autoArmedRef.current = false
      }, [])

      // A Session switch reuses this component; restore a durable run owned by
      // this tab (a refresh keeps the same tab id) or claim a stale one.
      const autoTouchedRef = useRef(false)
      useEffect(() => {
        let cancelled = false
        autoTouchedRef.current = false
        autoArmedRef.current = false
        autoSubmittedRef.current = false
        autoFinalRunningRef.current = false
        setAutoOpen(false)
        setAutoRun(null)
        void (async () => {
          try {
            const data = await autoRunRequest('GET', { sessionId })
            if (cancelled || autoTouchedRef.current || data?.run == null) return
            const { total, done, owner } = data.run
            if (!Number.isSafeInteger(total) || !Number.isSafeInteger(done)
              || done < 0 || done >= total) return
            if (owner !== tabId.current) {
              const claimed = await autoRunRequest('POST', {
                action: 'claim',
                sessionId,
                owner: tabId.current,
              })
              if (cancelled || claimed?.ok !== true) return
            }
            autoArmedRef.current = true
            setAutoRun({ total, done })
          } catch {
            // Persistence is optional; the current page still works.
          }
        })()
        return () => { cancelled = true }
      }, [sessionId])

      const closeAutoDialog = () => {
        const dialog = autoDialogRef.current
        if (dialog !== null && dialog.open) dialog.close()
        setAutoOpen(false)
      }

      useEffect(() => {
        if (!autoOpen) return
        const dialog = autoDialogRef.current
        if (dialog !== null && !dialog.open) dialog.showModal()
      }, [autoOpen])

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
          setAutoOpen(false)
          return undefined
        }
        let cancelled = false
        let retryTimer = null
        let attempts = 0
        const controller = new AbortController()
        setItems([])
        const load = async () => {
          try {
            const next = await requestSuggestions(sessionId, controller.signal, 0)
            if (cancelled) return
            if (next.length > 0) {
              setItems(next)
              return
            }
            setItems([])
            // A transient generation failure must not end a long auto-run.
            if (autoRunRef.current !== null && attempts < AUTO_RETRY_DELAYS.length) {
              const delay = AUTO_RETRY_DELAYS[attempts]
              attempts += 1
              retryTimer = setTimeout(() => { if (!cancelled) void load() }, delay)
            }
          } catch {
            if (!cancelled) setItems([])
          }
        }
        void load()
        return () => {
          cancelled = true
          if (retryTimer !== null) clearTimeout(retryTimer)
          controller.abort()
          if (refreshController.current !== null) {
            refreshController.current.abort()
            refreshController.current = null
          }
          setRefreshing(false)
        }
      }, [sessionId, running])

      // A new turn starts the next auto-run round; allow one submission per batch.
      useEffect(() => {
        if (running === true) autoSubmittedRef.current = false
      }, [running])

      useEffect(() => {
        if (autoRun === null) return
        if (pendingInteraction != null) stopAuto()
      }, [autoRun, pendingInteraction])

      // Keep the final round's status until that answer finishes, then release it
      // so the next batch can render.
      useEffect(() => {
        if (autoRun === null || !autoRun.finishing) return
        if (running === true) {
          autoFinalRunningRef.current = true
          return
        }
        if (running === false && autoFinalRunningRef.current) {
          autoFinalRunningRef.current = false
          autoSubmittedRef.current = false
          setAutoRun(null)
        }
      }, [autoRun, running])

      useEffect(() => {
        if (autoRun === null) return
        if (running !== false) return
        if (pendingInteraction != null) return
        if (autoSubmittedRef.current) return
        if (items.length === 0) return
        if (draft.trim() !== '') {
          stopAuto()
          return
        }
        const text = items[0]
        autoSubmittedRef.current = true
        const done = autoRun.done + 1
        inputActions.setDraft(text)
        requestAnimationFrame(() => {
          if (!autoArmedRef.current) return
          inputActions.submit()
          void autoRunRequest('POST', {
            action: 'progress',
            sessionId,
            total: autoRun.total,
            done,
            owner: tabId.current,
          })
        })
        setAutoRun(done >= autoRun.total
          ? { total: autoRun.total, done, finishing: true }
          : { total: autoRun.total, done })
      }, [autoRun, running, pendingInteraction, items, draft, inputActions])

      // Keep the Host record fresh while this tab owns the run.
      useEffect(() => {
        if (autoRun === null) return undefined
        const timer = setInterval(() => {
          void autoRunRequest('POST', {
            action: 'heartbeat',
            sessionId,
            owner: tabId.current,
          }).then((data) => {
            if (data !== null && data?.ok === false) {
              autoArmedRef.current = false
              setAutoRun(null)
            }
          }).catch(() => {})
        }, 10_000)
        return () => clearInterval(timer)
      }, [autoRun, sessionId])

      // Stop a run that never receives another batch instead of hanging forever.
      useEffect(() => {
        if (autoRun === null) return undefined
        const timer = setTimeout(() => {
          if (running === true) return
          // Pause with the durable record intact so a later page can resume.
          stopAuto(true)
        }, 12 * 60_000)
        return () => clearTimeout(timer)
      }, [autoRun, running, items])

      const visible = running === false && items.length > 0
      const autoActive = autoRun !== null
      const rounds = Number(autoRounds)
      const validRounds = Number.isSafeInteger(rounds) && rounds >= 1

      const startAuto = () => {
        if (!validRounds || draft.trim() !== '') return
        autoArmedRef.current = true
        autoSubmittedRef.current = false
        autoFinalRunningRef.current = false
        autoTouchedRef.current = true
        void autoRunRequest('POST', {
          action: 'start',
          sessionId,
          total: rounds,
          owner: tabId.current,
        })
        closeAutoDialog()
        setAutoRun({ total: rounds, done: 0 })
      }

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

      const onRefresh = () => {
        if (refreshing) return
        const controller = new AbortController()
        refreshController.current = controller
        setRefreshing(true)
        requestSuggestions(sessionId, controller.signal, 0, true).then((next) => {
          if (!controller.signal.aborted) setItems(next)
        }).catch(() => {}).finally(() => {
          if (refreshController.current === controller) refreshController.current = null
          if (!controller.signal.aborted) setRefreshing(false)
        })
      }

      const label = typeof t === 'function' ? t('group') : 'Suggested replies'
      const tr = (key, fallback) => typeof t === 'function' ? t(key) : fallback

      if (autoActive) {
        const progress = autoRun.finishing
          ? tr('autoFinishing', 'Finishing round')
          : tr('autoRunning', 'Auto-run')
        return h(React.Fragment, null,
          h('style', { key: 'style' }, CSS),
          h('div', { className: 'dsh-hints dsh-hints-auto-status-row', role: 'status' },
            h('span', { className: 'dsh-hints-auto-status' },
              `${progress} · ${autoRun.done}/${autoRun.total}`),
            autoRun.finishing ? null : h('button', {
              type: 'button',
              className: 'dsh-hints-auto-stop',
              onClick: stopAuto,
            }, tr('autoStop', 'Stop'))),
        )
      }

      if (!visible) return null
      const selectedIndex = items.indexOf(draft)
      const tabHint = editorFocused
      const playIcon = h('svg', {
        viewBox: '0 0 24 24',
        width: 13,
        height: 13,
        fill: 'currentColor',
        'aria-hidden': true,
      }, h('path', { d: 'M8 5v14l11-7z' }))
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
            ? h('kbd', { className: 'dsh-hints-kbd', 'aria-hidden': true }, tr('tab', 'Tab'))
            : null)),
          h('button', {
            key: 'refresh',
            type: 'button',
            className: 'dsh-hints-refresh',
            title: tr('refresh', 'Try other suggestions'),
            'aria-label': tr('refresh', 'Try other suggestions'),
            'aria-busy': refreshing,
            disabled: refreshing,
            onMouseDown: (event) => event.preventDefault(),
            onClick: onRefresh,
          }, h('svg', {
            viewBox: '0 0 24 24',
            width: 14,
            height: 14,
            fill: 'none',
            stroke: 'currentColor',
            'stroke-width': 2,
            'stroke-linecap': 'round',
            'stroke-linejoin': 'round',
            'aria-hidden': true,
            className: refreshing ? 'dsh-hints-spin' : undefined,
          },
          h('path', { d: 'M21 12a9 9 0 1 1-2.64-6.36' }),
          h('path', { d: 'M21 3v6h-6' }))),
          h('button', {
            key: 'auto',
            type: 'button',
            className: 'dsh-hints-auto',
            title: tr('autoRun', 'Auto-run'),
            'aria-label': tr('autoRun', 'Auto-run'),
            'aria-expanded': autoOpen,
            onMouseDown: (event) => event.preventDefault(),
            onClick: () => {
              if (autoOpen) closeAutoDialog()
              else setAutoOpen(true)
            },
          }, playIcon, h('span', null, tr('autoRun', 'Auto-run')))),
        autoOpen ? h('dialog', {
          key: 'auto-dialog',
          ref: autoDialogRef,
          className: 'dsh-hints-dialog',
          'aria-label': tr('autoTitle', 'Auto-run suggestions'),
          onClose: () => setAutoOpen(false),
          onClick: (event) => { if (event.target === autoDialogRef.current) closeAutoDialog() },
        },
        h('div', { className: 'dsh-hints-auto-title' }, tr('autoTitle', 'Auto-run suggestions')),
        h('p', { className: 'dsh-hints-auto-desc' }, tr('autoDescription', '')),
        draft.trim() !== '' ? h('p', { className: 'dsh-hints-auto-warn' }, tr('autoNeedEmpty', '')) : null,
        h('div', { className: 'dsh-hints-auto-controls' },
          h('label', { className: 'dsh-hints-auto-label' }, tr('autoRounds', 'Rounds'),
            h('input', {
              className: 'dsh-hints-auto-input',
              type: 'number',
              min: 1,
              step: 1,
              value: autoRounds,
              autoFocus: true,
              onChange: (event) => setAutoRounds(event.target.value),
              onKeyDown: (event) => { if (event.key === 'Enter') startAuto() },
            })),
          h('button', {
            type: 'button',
            className: 'dsh-hints-auto-start',
            disabled: !validRounds || draft.trim() !== '',
            onClick: startAuto,
          }, tr('autoStart', 'Start')),
          h('button', {
            type: 'button',
            className: 'dsh-hints-auto-cancel',
            onClick: () => setAutoOpen(false),
          }, tr('autoCancel', 'Cancel')))) : null,
      )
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
