import express from 'express'
import nunjucksSetup from '../../../utils/nunjucksSetup'
import { V2FeedbackStats } from '../../../data/models/v2stats'

const HELPS_FEEL_SUPPORTED = 'Do online check ins help the person feel supported by probation'
const LESS_CONTACT_NEEDED =
  'Does using online check ins mean the person needs to get in touch with their probation officer less'
const GETTING_SUPPORT = 'Does the person on probation believe they are getting the support they need from probation'

const emptyFeedbackStats: V2FeedbackStats = {
  feedbackTotal: 0,
  howEasyCounts: {},
  howEasyPct: {},
  gettingSupportCounts: {},
  gettingSupportPct: {},
  helpsFeelSupportedCounts: {},
  helpsFeelSupportedPct: {},
  lessContactNeededCounts: {},
  lessContactNeededPct: {},
  improvementsCounts: {},
  improvementsPct: {},
}

const app = express()
nunjucksSetup(app)

const render = (context: object): Promise<string> =>
  new Promise((resolve, reject) => {
    app.render('pages/v2statistics/dashboard', context, (err, html) => (err ? reject(err) : resolve(html)))
  })

const tableRows = (html: string, caption: string): string[][] => {
  const table = (html.match(/<table[\s\S]*?<\/table>/g) ?? []).find((t: string) => t.includes(caption))
  if (!table) throw new Error(`Table not found: ${caption}`)
  const body = table.match(/<tbody[\s\S]*?<\/tbody>/)[0]
  return (body.match(/<tr[\s\S]*?<\/tr>/g) ?? []).map((row: string) =>
    (row.match(/<t[hd][\s\S]*?<\/t[hd]>/g) ?? []).map((cell: string) => cell.replace(/<[^>]+>/g, '').trim()),
  )
}

describe('v2statistics dashboard view', () => {
  it('displays the new feedback questions independently of getting support', async () => {
    const html = await render({
      feedbackStats: {
        ...emptyFeedbackStats,
        gettingSupportCounts: { yes: 9, no: 8, notAnswered: 7 },
        gettingSupportPct: { yes: 0.1, no: 0.2 },
        helpsFeelSupportedCounts: { yes: 3, no: 1, notAnswered: 2 },
        helpsFeelSupportedPct: { yes: 0.75, no: 0.25 },
        lessContactNeededCounts: { yes: 1, no: 2, notAnswered: 4 },
        lessContactNeededPct: { yes: 0.3333, no: 0.6667 },
      },
    })

    expect(tableRows(html, HELPS_FEEL_SUPPORTED)).toEqual([
      ['Yes', '3', '75.00%'],
      ['No', '1', '25.00%'],
      ['Not answered', '2', 'No percentage'],
    ])
    expect(tableRows(html, LESS_CONTACT_NEEDED)).toEqual([
      ['Yes', '1', '33.33%'],
      ['No', '2', '66.67%'],
      ['Not answered', '4', 'No percentage'],
    ])
    expect(tableRows(html, GETTING_SUPPORT)).toEqual([
      ['Yes', '9', '10.00%'],
      ['No', '8', '20.00%'],
      ['Not answered', '7', 'No percentage'],
    ])
  })

  it('displays zero for an unselected answer in a returned breakdown', async () => {
    const html = await render({
      feedbackStats: {
        ...emptyFeedbackStats,
        feedbackTotal: 1,
        howEasyCounts: { veryEasy: 1 },
        howEasyPct: { veryEasy: 1 },
      },
    })

    const rows = tableRows(html, 'How easy was it for the person on probation to use online check ins')
    expect(rows).toContainEqual(['Very easy', '1', '100.00%'])
    expect(rows).toContainEqual(['Neither easy or difficult', '0', '0.00%'])
  })

  it('displays zeros for the feedback breakdowns when their maps are empty', async () => {
    const html = await render({ feedbackStats: emptyFeedbackStats })

    expect(tableRows(html, 'Number of responses to the feedback form')).toEqual([
      ['Number of responses', '0', 'No percentage'],
    ])
    const expected = [
      ['Yes', '0', '0.00%'],
      ['No', '0', '0.00%'],
      ['Not answered', '0', 'No percentage'],
    ]
    expect(tableRows(html, HELPS_FEEL_SUPPORTED)).toEqual(expected)
    expect(tableRows(html, LESS_CONTACT_NEEDED)).toEqual(expected)
    expect(tableRows(html, 'How easy was it for the person on probation to use online check ins')).toContainEqual([
      'Neither easy or difficult',
      '0',
      '0.00%',
    ])
  })

  it('displays Not available for the new questions when their maps are missing', async () => {
    const html = await render({
      feedbackStats: {
        ...emptyFeedbackStats,
        helpsFeelSupportedCounts: undefined,
        helpsFeelSupportedPct: undefined,
        lessContactNeededCounts: undefined,
        lessContactNeededPct: undefined,
      },
    })

    expect(tableRows(html, HELPS_FEEL_SUPPORTED)[0]).toEqual(['Yes', 'Not available', 'Not available'])
    expect(tableRows(html, LESS_CONTACT_NEEDED)[0]).toEqual(['Yes', 'Not available', 'Not available'])
  })

  describe('dashboard layout', () => {
    const stats = {
      completedCheckins: 1843,
      notCompletedOnTime: 342,
      signedUp: 1001,
      activeUsers: 780,
      inactiveUsers: 34,
    }
    it('shows signed up first, the active percentage on the active row, and uses the Scheduling check ins heading', async () => {
      const html = await render({ stats: { ...stats, pctSignedUpOfTotal: 0.25, pctActiveUsers: 0.78 } })

      expect(tableRows(html, 'People signed up and using the service')).toEqual([
        ['Number of people signed up to the service', '1001', 'No percentage'],
        ['Number of people actively using the service', '780', '78.00%'],
      ])
      expect(html).toMatch(/<h2[^>]*>\s*Scheduling check ins<span/)
    })

    it('has no empty table headers or cells, so screen readers never read blank', async () => {
      const html = await render({ stats: { ...stats, pctActiveUsers: 0.78 }, feedbackStats: emptyFeedbackStats })
      const cells = (html.match(/<t[hd]\b[\s\S]*?<\/t[hd]>/g) ?? []).map((cell: string) =>
        cell.replace(/<[^>]+>/g, '').trim(),
      )

      expect(cells.length).toBeGreaterThan(0)
      expect(cells.filter((text: string) => text === '')).toEqual([])
      expect(html).toContain('<span class="govuk-visually-hidden">Measure</span>')
      expect(html).toContain('<span class="govuk-visually-hidden">Answer</span>')
    })

    const textOf = (html: string) => html.replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ')

    it('puts the filters in a details reveal with date and region filters', async () => {
      const html = await render({
        stats,
        feedbackStats: emptyFeedbackStats,
        regionOptions: [{ value: '', text: 'All regions', selected: true }],
      })

      expect(html).toContain('govuk-details')
      expect(textOf(html)).toContain('Filter data')
      expect(textOf(html)).toContain('Filter date')
      expect(html).toContain('name="region"')
      expect(textOf(html)).toContain('All regions')
    })

    it('shows the key data at a glance cards', async () => {
      const html = await render({ stats, feedbackStats: emptyFeedbackStats })

      expect(html).toMatch(/<h2[^>]*>Key data at a glance<\/h2>/)
      const cards = (html.match(/<li class="app-stat-card">[\s\S]*?<\/li>/g) ?? []).map(card => textOf(card).trim())
      expect(cards).toEqual([
        '1843 check ins completed',
        '342 check ins missed',
        '1001 people signed up to the service',
        '780 people actively using the service',
        '34 people who have stopped using the service',
      ])
    })

    it('shows eight theme tabs, each telling screen reader users where they are', async () => {
      const html = await render({ stats, feedbackStats: emptyFeedbackStats })

      expect(html).toMatch(/<h2[^>]*>View data by theme<\/h2>/)
      const tabs = (html.match(/<a class="govuk-tabs__tab"[^>]*>[\s\S]*?<\/a>/g) ?? []).map(tab => textOf(tab).trim())
      expect(tabs).toEqual([
        'How the service is used',
        'Managing risk',
        'Scheduling check ins',
        'Link status',
        'Additional Questions',
        'Device use',
        'Time',
        'Feedback',
      ])
      expect(html).toContain('<span class="govuk-visually-hidden">, tab 1 of 8</span>')
      expect(html).toContain('<span class="govuk-visually-hidden">, tab 8 of 8</span>')
    })

    it('shows "Questions" on the tab, with "Additional" for screen readers', async () => {
      const html = await render({ stats, feedbackStats: emptyFeedbackStats })

      expect(html).toContain('<span class="govuk-visually-hidden">Additional </span>Questions')
    })

    it('shows the additional questions tables with Not available for missing data', async () => {
      const html = await render({ stats, feedbackStats: emptyFeedbackStats })

      expect(tableRows(html, 'Check ins with additional questions')).toEqual([
        ['Number of check ins that include additional questions', 'Not available', 'Not available'],
        ['Number of check ins that don’t include additional questions', 'Not available', 'Not available'],
        ['Number of check ins with 1 additional question', 'Not available', 'Not available'],
        ['Number of check ins with 2 additional questions', 'Not available', 'Not available'],
        ['Number of check ins with 3 additional questions', 'Not available', 'Not available'],
      ])
      expect(tableRows(html, 'Type of additional questions added')).toEqual([
        ['Number of check ins that include only write your own questions', 'Not available', 'Not available'],
        [
          'Number of check ins that include write your own and fill in the blank questions',
          'Not available',
          'Not available',
        ],
        ['Number of check ins that include only fill in the blank questions', 'Not available', 'Not available'],
      ])
    })

    it('shows Not available for a missing total and leaves inapplicable percentages blank', async () => {
      const html = await render({
        stats: { ...stats, delayedSubmissions: undefined },
        feedbackStats: emptyFeedbackStats,
      })

      expect(tableRows(html, 'How long it takes people to complete check ins')).toContainEqual([
        'Number of check ins taking over 12 hours to complete',
        'Not available',
        'No percentage',
      ])
    })

    it('keeps genuine zeros and treats null values as missing', async () => {
      const html = await render({
        stats: {
          ...stats,
          completedCheckins: 0,
          pctCompletedCheckins: 0,
          notCompletedOnTime: null,
          pctExpiredCheckins: null,
          medianHoursToComplete: 0,
        },
        feedbackStats: { ...emptyFeedbackStats, gettingSupportCounts: { yes: 0 }, gettingSupportPct: { yes: 0 } },
      })

      expect(tableRows(html, 'Number of check ins completed and missed')).toEqual([
        ['Number of check ins completed', '0', '0.00%'],
        ['Number of check ins missed', 'Not available', 'Not available'],
      ])
      expect(tableRows(html, 'How long it takes people to complete check ins')).toContainEqual([
        'Median time to complete check ins',
        '0h 0m 0s',
        'No percentage',
      ])
      expect(tableRows(html, GETTING_SUPPORT)[0]).toEqual(['Yes', '0', '0.00%'])
      expect(textOf(html)).toContain('0 check ins completed')
      expect(textOf(html)).toContain('Not available check ins missed')
    })

    it('shows each theme with the tables from the designs', async () => {
      const html = await render({ stats, feedbackStats: emptyFeedbackStats })
      const captions = (html.match(/<caption[^>]*>[\s\S]*?<\/caption>/g) ?? []).map(caption => textOf(caption).trim())

      expect(captions).toEqual(
        expect.arrayContaining([
          'People signed up and using the service',
          'Number of check ins completed and missed',
          'Stopping, restarting and cancelling check ins',
          'Recurring vs one at a time check ins scheduled',
          'Did the check in help the practitioner with risk management',
          'Check ins needing attention',
          'Identity review',
          'Frequency of check ins',
          'Check in link delivery status',
          'Check ins with additional questions',
          'Type of additional questions added',
          'What devices people on probation use',
          'How long tasks take for practitioners',
          'How long it takes people to complete check ins',
          'Which day check ins are completed',
        ]),
      )
      expect(tableRows(html, 'Number of check ins completed and missed')).toEqual([
        ['Number of check ins completed', '1843', 'Not available'],
        ['Number of check ins missed', '342', 'Not available'],
      ])
      expect(tableRows(html, 'What devices people on probation use')).toEqual([
        ['Smartphone', 'Not available', 'Not available'],
        ['Tablet', 'Not available', 'Not available'],
        ['Desktop or laptop', 'Not available', 'Not available'],
        ['Data missing', 'Not available', 'Not available'],
      ])
    })

    it('shows the metrics the stats API now returns', async () => {
      const html = await render({
        stats: {
          ...stats,
          avgHoursToRegister: 0.5,
          avgHoursFromSubmissionToReview: null,
          avgHoursToReview: 1.25,
          completedOnDay1: 6,
          completedOnDay2: 3,
          completedOnDay3: 1,
          pctCompletedOnDay1: 0.6,
          pctCompletedOnDay2: 0.3,
          pctCompletedOnDay3: 0.1,
          deviceCounts: { smartphone: 8, tablet: 1, desktopOrLaptop: 1, dataMissing: 0 },
          devicePct: { smartphone: 0.8, tablet: 0.1, desktopOrLaptop: 0.1, dataMissing: 0 },
          peopleRestartedByPractitioner: 2,
          pctPeopleRestartedByPractitioner: 0.05,
        },
        feedbackStats: emptyFeedbackStats,
      })

      expect(tableRows(html, 'How long tasks take for practitioners')).toEqual([
        ['Average time to register a person', '0h 30m 0s', 'No percentage'],
        ['Average time between submission and review of a check in', 'Not available', 'No percentage'],
        ['Average time to review a check in', '1h 15m 0s', 'No percentage'],
      ])
      expect(tableRows(html, 'Which day check ins are completed')[0]).toEqual([
        'Number of check ins completed on day 1',
        '6',
        '60.00%',
      ])
      expect(tableRows(html, 'What devices people on probation use')[0]).toEqual(['Smartphone', '8', '80.00%'])
      expect(tableRows(html, 'Stopping, restarting and cancelling check ins')[3]).toEqual([
        'Number of people who have been restarted by their practitioner',
        '2',
        '5.00%',
      ])
    })

    it.each([
      [1.3001285347043703, '1.30'],
      [0, '0.00'],
      [2, '2.00'],
      [null, 'Not available'],
      [undefined, 'Not available'],
    ])('shows the average items needing attention %s as %s', async (value, expected) => {
      const html = await render({
        stats: { ...stats, avgItemsNeedingAttentionPerCheckin: value },
        feedbackStats: emptyFeedbackStats,
      })

      expect(tableRows(html, 'Check ins needing attention')).toContainEqual([
        'Average number of items that need attention per check in',
        expected,
        'No percentage',
      ])
    })

    it('shows times in hours, minutes and seconds', async () => {
      const html = await render({ stats: { ...stats, medianHoursToComplete: 2.5 }, feedbackStats: emptyFeedbackStats })

      expect(tableRows(html, 'How long it takes people to complete check ins')).toContainEqual([
        'Median time to complete check ins',
        '2h 30m 0s',
        'No percentage',
      ])
    })

    it('lines up the number of responses with the Total column of the other tables', async () => {
      const html = await render({ stats, feedbackStats: { ...emptyFeedbackStats, feedbackTotal: 45 } })

      expect(tableRows(html, 'Number of responses to the feedback form')).toEqual([
        ['Number of responses', '45', 'No percentage'],
      ])
    })

    it('renders the metric labels as row headers for screen readers', async () => {
      const html = await render({ stats, feedbackStats: emptyFeedbackStats })

      expect(html).toContain('<th scope="row" class="govuk-table__header govuk-!-font-weight-bold">')
      expect(html).toContain('Number of people actively using the service</th>')
    })

    it('has no Overall or Data by Region navigation, as region is now a filter', async () => {
      const html = await render({ stats, feedbackStats: emptyFeedbackStats })

      expect(html).not.toContain('moj-sub-navigation')
      expect(textOf(html)).not.toContain('Data by Region')
    })

    it('shows an unavailable message and keeps the region when its data could not be loaded', async () => {
      const html = await render({
        regionUnavailable: true,
        filtersApplied: true,
        regionOptions: [{ value: 'FAKEPROVIDER', text: 'FAKEPROVIDER', selected: true }],
      })

      expect(html).toContain('value="FAKEPROVIDER" selected')
      expect(textOf(html)).toContain('We could not load data for the selected region. Try again later.')
      expect(html).not.toContain('Key data at a glance')
    })

    it('keeps the region filter visible and shows a message when the region has no data', async () => {
      const html = await render({
        noRegionData: true,
        filtersApplied: true,
        regionOptions: [{ value: 'FAKEPROVIDER', text: 'Fakeville', selected: true }],
      })

      expect(html).toContain('value="FAKEPROVIDER" selected')
      expect(textOf(html)).toContain('There is no data available for the selected region and date range.')
      expect(html).not.toContain('Key data at a glance')
      expect(html).not.toContain('govuk-tabs')
    })

    it('hides the data when the date filter has an error', async () => {
      const html = await render({
        feedbackStats: emptyFeedbackStats,
        errors: { monthRange: "The 'From' month must be before the 'To' month" },
      })

      expect(textOf(html)).toContain('There is a problem')
      expect(html).not.toContain('Key data at a glance')
      expect(html).not.toContain('govuk-tabs')
    })

    it('replaces the feedback tables with a message when a region is selected', async () => {
      const html = await render({ stats, feedbackStats: emptyFeedbackStats, feedbackAvailable: false })

      expect(textOf(html)).toContain('Feedback is not yet available by region')
      expect(html).not.toContain(HELPS_FEEL_SUPPORTED)
    })
  })
})
