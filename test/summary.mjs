import assert from 'node:assert/strict'

const summaryWidths = [300, 440, 540, 270, 300]

function fixture(endSlot) {
  const title = `<div id="chat-title">${'A long chat title '.repeat(30)}</div>`
  const controls = `<div data-control-group>
    <button ${endSlot ? 'data-chat-share-button ' : ''}aria-label="Share">S</button>
    <div id="summary-controls">
      <button data-thread-summary-panel-toggle aria-pressed="true">T</button>
      <button data-app-shell-workspace-layout-toggle>W</button>
    </div>
  </div>`
  const toolbar = endSlot ? `
    ${title}
    <div data-app-shell-header-slot="end">
      <div data-app-shell-control-edge="right">
        <div>${controls}</div>
      </div>
    </div>` : `
    <div data-app-shell-main-titlebar>
      <div data-app-shell-tab-row>
        <div data-app-shell-header-toolbar>
          ${title}
          ${controls}
        </div>
      </div>
    </div>`
  return `<style>
  body{margin:0;--summary-width:0px;--summary-open-width:${summaryWidths[0]}px}
  body[data-summary-open]{--summary-width:var(--summary-open-width)}
  [data-app-shell-titlebar]{position:fixed;inset:36px 0 auto 314px;height:46px}
  [data-app-shell-main-titlebar],[data-app-shell-tab-row]{height:100%}
  [data-app-shell-header-toolbar]{height:100%;display:flex;align-items:center;
    justify-content:space-between;gap:6px;padding-right:13px;contain:layout style}
  #chat-title{min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
  [data-control-group],#summary-controls{display:flex;align-items:center;gap:6px;flex:none}
  [data-control-group]{padding:2px}
  [data-control-group] button{width:28px;height:28px;padding:0;flex:none}
  body[data-summary-open] #summary-controls{box-sizing:border-box;width:var(--summary-width);
    margin-right:-15px;padding-right:13px;justify-content:flex-end}
  [data-app-shell-panel-header]{position:absolute;inset:0 0 0 auto;
    width:var(--summary-width);pointer-events:none}
  #chat,#summary{position:fixed;top:82px;bottom:0;overflow:auto}
  #chat{left:315px;right:var(--summary-width)}
  #summary{left:calc(100% - var(--summary-width));right:0}
  h2{margin:0}
  #chat p{height:680px}
  ${endSlot ? `
    body{--sidebar-width:0px}
    body[data-sidebar-open]{--sidebar-width:315px}
    [data-app-shell-titlebar]{left:var(--sidebar-width);display:flex;align-items:center;
      justify-content:space-between;gap:6px}
    [data-app-shell-header-slot="end"]{flex:none;padding-right:13px;contain:layout style}
    #chat{left:var(--sidebar-width)}
  ` : ''}
</style>
<header data-app-shell-titlebar>
  ${toolbar}
  <div data-app-shell-panel-header></div>
</header>
<main id="chat" data-app-action-timeline-scroll>
  <article data-turn-key="answer" data-final-response>
    <h2>First heading</h2><p>Answer text</p>
    <h2 id="target">Jump target</h2><p>More answer text</p>
  </article>
</main>
<aside id="summary"><h2>Thread summary</h2></aside>`
}

export async function checkSummary(browser, source) {
  for (const [layout, endSlot] of [['main titlebar', false], ['end-slot titlebar', true]]) {
    try {
      await checkSummaryLayout(browser, source, endSlot)
    } catch (cause) {
      throw new Error(`Summary regression in the ${layout} layout`, {cause})
    }
  }
}

async function checkSummaryLayout(browser, source, endSlot) {
  const viewport = {width: 1720, height: 740}
  const page = await browser.newPage({viewport})
  try {
    page.setDefaultTimeout(4000)
    await page.setContent(fixture(endSlot))
    await page.evaluate(() => {
      const toggle = document.querySelector('[data-thread-summary-panel-toggle]')
      document.body.setAttribute('data-summary-open', '')
      toggle.addEventListener('click', () => {
        const open = document.body.toggleAttribute('data-summary-open')
        toggle.setAttribute('aria-pressed', String(open))
      })
      for (const button of document.querySelectorAll('[data-control-group] button')) {
        button.addEventListener('click', () => {
          button.dataset.clicks = String(Number(button.dataset.clicks || 0) + 1)
        })
      }
    })

    const handles = page.locator('[data-outline-lens]')
    const main = page.locator('[data-outline-lens="main"]')
    const trigger = main.locator('.trigger')
    const panel = main.locator('.panel')
    const pin = main.locator('.pin')
    const lock = main.locator('.lock')
    const share = page.getByRole('button', {name: 'Share', exact: true})
    const toggle = page.locator('[data-thread-summary-panel-toggle]')
    const workspace = page.locator('[data-app-shell-workspace-layout-toggle]')

    async function checkLayout(open, pinned = true) {
      await page.waitForFunction(({open, pinned}) => {
        const [host, extra] = document.querySelectorAll('[data-outline-lens]')
        if (host?.dataset.outlineLens !== 'main' || extra) return false
        const box = selector => document.querySelector(selector).getBoundingClientRect()
        const chat = box('#chat')
        const titlebar = box('[data-app-shell-titlebar]')
        const summary = box('[data-app-shell-panel-header]')
        const within = (rect, left, right) =>
          rect.width > 0 && rect.left >= left - 1 && rect.right <= right + 1
        const inTitlebar = (rect, left, right) =>
          within(rect, left, right) && rect.height > 0 &&
          rect.top >= titlebar.top && rect.bottom <= titlebar.bottom
        const entry = host.shadowRoot.querySelector('.trigger').getBoundingClientRect()
        const outline = host.shadowRoot.querySelector('.panel').getBoundingClientRect()
        const share = box('[aria-label="Share"]')
        return entry.right <= share.left && inTitlebar(entry, chat.left, chat.right) &&
          inTitlebar(share, chat.left, chat.right) &&
          ['[data-thread-summary-panel-toggle]', '[data-app-shell-workspace-layout-toggle]']
            .every(selector => inTitlebar(box(selector), open ? summary.left : chat.left,
              open ? summary.right : chat.right)) &&
          (!pinned || (within(outline, chat.left, chat.right) && outline.top >= chat.top))
      }, {open, pinned})
      await trigger.click({trial: true})
      if (pinned) {
        assert.equal(await panel.isVisible(), true, 'the pinned outline stays open')
        assert.equal(await pin.getAttribute('aria-pressed'), 'true')
        assert.equal(await lock.getAttribute('aria-pressed'), 'true')
      }
    }

    async function clickNative(button) {
      const before = Number(await button.getAttribute('data-clicks'))
      await button.click()
      assert.equal(Number(await button.getAttribute('data-clicks')), before + 1)
    }

    async function checkSidebar(open) {
      for (const left of [315, 0]) {
        const chatLeft = await page.evaluate(left => {
          document.body.toggleAttribute('data-sidebar-open', left > 0)
          return document.querySelector('#chat').getBoundingClientRect().left
        }, left)
        assert.equal(chatLeft, left, `chat left edge with sidebar ${left ? 'open' : 'closed'}`)
        await checkLayout(open)
        for (const button of [share, toggle, workspace]) await button.click({trial: true})
      }
    }

    await page.evaluate(source)
    assert.equal(await toggle.getAttribute('aria-pressed'), 'true')
    assert.equal(await page.locator('[data-app-action-timeline-scroll]').count(), 1)
    await trigger.waitFor({state: 'visible'})
    await checkLayout(true, false)
    await trigger.click()
    await pin.click()
    await lock.click()
    for (const open of [false, true]) {
      await clickNative(toggle)
      assert.equal(await toggle.getAttribute('aria-pressed'), String(open))
      await checkLayout(open)
      if (endSlot) await checkSidebar(open)
      for (const width of [1540, 1320, 1500, viewport.width]) {
        await page.setViewportSize({...viewport, width})
        await checkLayout(open)
      }
      await clickNative(share)
      await clickNative(workspace)
    }

    // Move only the divider while the summary stays open.
    for (const width of summaryWidths) {
      const split = await page.evaluate(width => {
        document.body.style.setProperty('--summary-open-width', width + 'px')
        const box = selector => document.querySelector(selector).getBoundingClientRect()
        return [innerWidth, box('#chat').right, box('#summary').width]
      }, width)
      assert.deepEqual(split, [viewport.width, viewport.width - width, width],
        `summary split at ${width}px with a fixed viewport`)
      await checkLayout(true)
      for (const button of [share, toggle, workspace]) await button.click({trial: true})
    }

    await main.getByRole('button', {name: 'Jump target', exact: true}).click()
    await page.waitForFunction(() => {
      const chat = document.querySelector('#chat')
      const target = document.querySelector('#target').getBoundingClientRect()
      const region = chat.getBoundingClientRect()
      const current = document.querySelector('[data-outline-lens="main"]')
        ?.shadowRoot.querySelector('[aria-current="location"]')
      return chat.scrollTop > 0 && target.top >= region.top && target.bottom <= region.bottom &&
        current?.textContent === 'Jump target'
    })

    // Keep the chat and summary controls mounted, with no native chat action.
    // With the summary closed, both remaining controls are inside the chat bounds.
    if (endSlot) {
      await clickNative(toggle)
      assert.equal(await toggle.getAttribute('aria-pressed'), 'false')
      await checkLayout(false)
    }
    await share.evaluate(button => button.remove())
    await handles.waitFor({state: 'hidden'})
    if (endSlot) assert.equal(await handles.count(), 0)
    await clickNative(workspace)
  } finally {
    await page.close()
  }
}
