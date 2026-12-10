import { expect, test } from 'claude-code/testing'
import type { On } from 'claude-code'

import { paragraphs, points, ruleText, LIMITS, sentences } from '../hooks/register'

const SWITCHES = '/home/u/.claude/mods/state.json'

// The band's row (context-band): the readings line with the controls slot just before ⋯.
const BAND_ROW = {
  name: 'context-band',
  register: (on: On) => {
    on('ui.render', { component: 'AbovePrompt' }, async ($, e) => {
      const { Box, Button, Text } = $.ui.resolve(e)
      return (
        <Box flexDirection="column">
          <Box key="context-band:readings" justifyContent="space-between">
            <Box key="context-band:chips" columnGap={2}>
              <Text>Context 30%</Text>
            </Box>
            <Box key="context-band:menu" gap={1}>
              <Box key="context-band:controls" gap={1} />
              <Button key="band-menu" label="⋯" onPress={() => undefined} />
            </Box>
          </Box>
        </Box>
      )
    })
  },
}

// The band as this mod sees it: its own site, which draws the rows above the prompt, the band's included.
const BAND = {
  plugin: 'answer-limit',
  component: 'AbovePrompt',
  props: { hasSurvey: false, isCollapsed: false, isWorking: false, maxRows: 10, bodyColumns: 160, scroll: { offset: 0, bodyRows: 10 }, view: {} },
} as const

function world(on: On, switches?: string) {
  const state = { switches }
  on('session.start', (_, e) => ({ cwd: e.cwd }))
  on('env.get', (_, e) => ({ value: e.name === 'HOME' ? '/home/u' : undefined }))
  on('fs.exists', (_, e) => ({ value: e.path === SWITCHES && state.switches !== undefined }))
  on('fs.stat', () => ({ value: { kind: 'file', size: 80, mtimeMs: 1, isLink: false } }))
  on('fs.read', (_, e) => (e.path === SWITCHES && state.switches !== undefined ? { value: state.switches } : { deny: 'no such file' }))
  on('command.register', (_, e) => ({ value: { command: e.name } }))
  on('turn.complete', (_, e) => ({ text: e.answer }))
  on('prompt.submit', (_, e) => ({ text: e.text, context: e.context }))
}

type Engine = {
  session: { start: (i: never) => Promise<unknown> }
  prompt: { submit: (i: never) => Promise<{ context?: string[] }> }
  turn: { complete: (i: never) => Promise<{ text?: string }> }
  command: { run: (i: never) => Promise<{ text?: string }> }
}
const start = ($: unknown) => ($ as Engine).session.start({ cwd: '/', surface: 'desktop', isInteractive: true } as never)
const ask = async ($: unknown, text = 'next') => (await ($ as Engine).prompt.submit({ text, wait: false, origin: { kind: 'composer' } } as never)).context ?? []
const answer = async ($: unknown, text: string) =>
  (await ($ as Engine).turn.complete({ answer: text, durationMs: 1, isAborted: false, turnId: 'T', reason: 'answer' } as never)).text
const command = async ($: unknown, args: string) =>
  (await ($ as Engine).command.run({ command: 'limit', args, origin: { kind: 'composer' }, presentation: { isFullscreen: true, columns: 160 } } as never)).text

test('off at the start: a dim ≤ 1 sen just before ⋯; a press lights it and the prompts carry the rule, a second press lets them go', { plugins: [BAND_ROW] }, async ($, on) => {
  world(on)
  await start($)
  const ui = await $.ui.mount({ ...BAND, surface: 'desktop' })
  const button = async () => ui.find({ type: 'Button', key: 'answer-limit' })
  expect((await button())?.text).toBe('≤ 1 sen')
  expect((await button())?.props.dimColor).toBe(true)
  expect((await button())?.props.variant).toBeUndefined()
  // Its place: in the controls slot, before ⋯.
  const keys = (await ui.findAll({ type: 'Button' })).map(found => found.key)
  expect(keys).toEqual(['answer-limit', 'band-menu'])
  expect(await ask($)).toEqual([])

  await ui.press({ key: 'answer-limit' })
  expect((await button())?.props.variant).toBe('primary')
  expect(await ask($)).toEqual([ruleText(LIMITS['1 sentence'] as never)])
  expect((await ask($))[0]).toContain('Answer in one sentence.')

  await ui.press({ key: 'answer-limit' })
  expect((await button())?.props.dimColor).toBe(true)
  expect(await ask($)).toEqual([])
  await ui.unmount()
})

test('an answer that runs past the limit it was asked for gets a line under it; one asked before the limit was on does not', async ($, on) => {
  world(on)
  await start($)
  const long = 'The band is fixed. The panel stays shut. Both are merged.'
  expect(await command($, 'on')).toBe('Answer limit on: ≤ 1 sen. Answers are held to it until you switch it off.')
  await ask($)
  expect(await answer($, long)).toBe('Limit ≤ 1 sen: this answer has 3 sentences')
  await ask($)
  expect(await answer($, 'The band is fixed and merged.')).toBe('The band is fixed and merged.')

  expect(await command($, 'off')).toBe('Answer limit off.')
  await ask($)
  await command($, 'on')
  expect(await answer($, long)).toBe(long)
  expect(await command($, 'maybe')).toMatch(/^Did not understand "maybe"/)
})

test('the limit picked in the Mods panel names the button and the rule', { plugins: [BAND_ROW] }, async ($, on) => {
  world(on, JSON.stringify({ off: [], modSettings: { 'answer-limit': { limit: '3 sentences' } } }))
  await start($)
  const ui = await $.ui.mount({ ...BAND, surface: 'desktop' })
  expect((await ui.find({ type: 'Button', key: 'answer-limit' }))?.text).toBe('≤ 3 sen')
  await command($, '')
  expect((await ask($))[0]).toContain('Answer in at most three sentences.')
  await ui.unmount()
})

test('switched off in the Mods panel: no button and no rule', { plugins: [BAND_ROW] }, async ($, on) => {
  world(on, JSON.stringify({ off: ['answer-limit'] }))
  await start($)
  await command($, 'on')
  const ui = await $.ui.mount({ ...BAND, surface: 'desktop' })
  expect(await ui.find({ type: 'Button', key: 'answer-limit' })).toBeUndefined()
  expect(await ask($)).toEqual([])
  await ui.unmount()
})

test('sentences, paragraphs and points are counted in the prose, code set aside', () => {
  expect(sentences('Done. Want me to push? Yes!')).toBe(3)
  expect(sentences('Version 0.3.0 is out, see v1.2 notes.')).toBe(1)
  expect(sentences('One line.\n```\nfoo(). bar(). baz().\n```')).toBe(1)
  expect(sentences('- first\n- second.')).toBe(2)
  expect(paragraphs('One.\nStill one.\n\nTwo.')).toBe(2)
  expect(points('- a\n- b\n\n- c')).toBe(3)
})
