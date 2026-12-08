/* eslint-disable @typescript-eslint/no-explicit-any */
import renderV2stats from './v2statisticsController'
import { services } from '../services'
import { V2StatsResponse } from '../data/models/v2stats'

jest.mock('../services')

const mockGetV2StatsBetweenDateRange = jest.fn()

;(services as jest.Mock).mockReturnValue({
  esupervisionService: {
    getV2StatsBetweenDateRange: mockGetV2StatsBetweenDateRange,
  },
})

describe('v2statisticsController', () => {
  const v2stats: V2StatsResponse = {
    total: {
      signedUp: 10,
      activeUsers: 7,
      inactiveUsers: 3,
      completedCheckins: 4,
      notCompletedOnTime: 1,
      avgHoursToComplete: 1.5,
      avgCompletedCheckinsPerPerson: 2.86,
      updatedAt: '2026-01-28T12:02:00.020175Z',
      pctActiveUsers: 0.7,
      pctSignedUpOfTotal: 1,
      pctInactiveUsers: 0.3,
      pctCompletedCheckins: 0.9091,
      pctExpiredCheckins: 0.0909,
      feedbackTotal: 5,
      gettingSupportCounts: { no: 1, notAnswered: 2, yes: 2 },
      gettingSupportPct: { no: 0.3333, yes: 0.6667 },
      helpsFeelSupportedCounts: { yes: 3, no: 1, notAnswered: 1 },
      helpsFeelSupportedPct: { yes: 0.75, no: 0.25 },
      lessContactNeededCounts: { yes: 1, no: 2, notAnswered: 2 },
      lessContactNeededPct: { yes: 0.3333, no: 0.6667 },
      howEasyCounts: { easy: 1, notAnswered: 2, veryEasy: 2 },
      howEasyPct: { easy: 0.3333, veryEasy: 0.6667 },
      improvementsCounts: {
        beingSignedUpToCheckIns: 2,
        checkInQuestions: 1,
        findingOutAboutCheckIns: 2,
        gettingHelp: 1,
        notAnswered: 2,
        nothingNeedsImproving: 1,
        somethingElse: 1,
        takingAVideo: 1,
        textOrEmailNotifications: 1,
        whatHappenedAfterAskingForContact: 1,
        whatHappenedAfterAskingForSupport: 1,
      },
      improvementsPct: {
        beingSignedUpToCheckIns: 0.6667,
        checkInQuestions: 0.3333,
        findingOutAboutCheckIns: 0.6667,
        gettingHelp: 0.3333,
        nothingNeedsImproving: 0.3333,
        somethingElse: 0.3333,
        takingAVideo: 0.3333,
        textOrEmailNotifications: 0.3333,
        whatHappenedAfterAskingForContact: 0.3333,
        whatHappenedAfterAskingForSupport: 0.3333,
      },
    },
    providers: [
      {
        providerCode: 'ALLUAT',
        providerDescription: 'Unallocated',
        signedUp: 2,
        activeUsers: 2,
        inactiveUsers: 0,
        completedCheckins: 1,
        notCompletedOnTime: 2,
        avgHoursToComplete: 1.92,
        avgCompletedCheckinsPerPerson: 1,
        pctActiveUsers: 1,
        pctInactiveUsers: 0,
        pctCompletedCheckins: 0.3333,
        pctExpiredCheckins: 0.6667,
        pctSignedUpOfTotal: 0.0112,
        updatedAt: '2026-02-20T13:50:25.032606Z',
      },
      {
        providerCode: 'FAKEPROVIDER',
        providerDescription: 'Fakeville',
        signedUp: 33,
        activeUsers: 30,
        inactiveUsers: 3,
        completedCheckins: 12,
        notCompletedOnTime: 4,
        avgHoursToComplete: 0.5,
        avgCompletedCheckinsPerPerson: 2,
        pctActiveUsers: 4,
        pctInactiveUsers: 4,
        pctCompletedCheckins: 0.3333,
        pctExpiredCheckins: 0.6667,
        pctSignedUpOfTotal: 0.0112,
        updatedAt: '2026-02-20T13:50:25.032606Z',
      },
    ],
  }

  const updatedAt = new Date(v2stats.total.updatedAt as string)
  const expectedDate = updatedAt.toLocaleDateString('en-GB')
  const expectedTime = updatedAt.toLocaleTimeString()

  beforeAll(() => {
    jest.useFakeTimers()
    jest.setSystemTime(new Date('2026-02-15T10:00:00.000Z'))
  })

  afterAll(() => {
    jest.useRealTimers()
  })

  beforeEach(() => {
    jest.clearAllMocks()
  })

  describe('renderV2stats', () => {
    const mockNext = jest.fn()

    const mockRes = {
      render: jest.fn(),
    } as any

    it('defaults monthFrom to Aug 2025, monthTo to current month, fetches date-range stats, and renders dashboard with real month options', async () => {
      const mockReq = { query: {} } as any
      mockGetV2StatsBetweenDateRange.mockResolvedValue(v2stats)

      await renderV2stats(mockReq, mockRes, mockNext)

      expect(mockGetV2StatsBetweenDateRange).toHaveBeenCalledWith('2025-08', '2026-03')

      expect(mockRes.render).toHaveBeenCalledWith(
        'pages/v2statistics/dashboard',
        expect.objectContaining({
          date: expectedDate,
          time: expectedTime,
          hideFeedbackLink: true,
          monthFrom: '2025-08',
          monthTo: '2026-02',
          fromMonthOptions: expect.any(Array), // Asserted properly below
          toMonthOptions: expect.any(Array),
          stats: v2stats.total,
          feedbackStats: {
            feedbackTotal: 5,
            gettingSupportCounts: v2stats.total.gettingSupportCounts,
            gettingSupportPct: v2stats.total.gettingSupportPct,
            helpsFeelSupportedCounts: v2stats.total.helpsFeelSupportedCounts,
            helpsFeelSupportedPct: v2stats.total.helpsFeelSupportedPct,
            lessContactNeededCounts: v2stats.total.lessContactNeededCounts,
            lessContactNeededPct: v2stats.total.lessContactNeededPct,
            howEasyCounts: v2stats.total.howEasyCounts,
            howEasyPct: v2stats.total.howEasyPct,
            improvementsCounts: v2stats.total.improvementsCounts,
            improvementsPct: v2stats.total.improvementsPct,
          },
        }),
      )

      const props = (mockRes.render as jest.Mock).mock.calls[0][1]

      expect(props.fromMonthOptions).toHaveLength(7)
      expect(props.toMonthOptions).toHaveLength(7)

      expect(props.fromMonthOptions[0]).toEqual(
        expect.objectContaining({ value: '2025-08', text: 'August 2025', selected: true }),
      )
      expect(props.fromMonthOptions[1]).toEqual(
        expect.objectContaining({ value: '2025-09', text: 'September 2025', selected: false }),
      )
      expect(props.toMonthOptions[6]).toEqual(
        expect.objectContaining({ value: '2026-02', text: 'February 2026', selected: true }),
      )

      expect(mockNext).not.toHaveBeenCalled()
    })

    it('uses monthFrom/monthTo from query, and calls one-month service when monthFrom === monthTo', async () => {
      const mockReq = { query: { monthFrom: '2026-01', monthTo: '2026-01' } } as any

      await renderV2stats(mockReq, mockRes, mockNext)

      expect(mockGetV2StatsBetweenDateRange).toHaveBeenCalledWith('2026-01', '2026-02')

      expect(mockRes.render).toHaveBeenCalledWith(
        'pages/v2statistics/dashboard',
        expect.objectContaining({
          monthFrom: '2026-01',
          monthTo: '2026-01',
          stats: v2stats.total,
          feedbackStats: expect.any(Object),
        }),
      )

      const renderArg = (mockRes.render as jest.Mock).mock.calls[0][1]
      expect(renderArg.fromMonthOptions).toEqual(
        expect.arrayContaining([expect.objectContaining({ value: '2026-01', text: 'January 2026', selected: true })]),
      )
      expect(renderArg.toMonthOptions).toEqual(
        expect.arrayContaining([expect.objectContaining({ value: '2026-01', text: 'January 2026', selected: true })]),
      )

      expect(mockNext).not.toHaveBeenCalled()
    })

    it("renders validation error when 'From' month is after 'To' month, without fetching the stats for that range", async () => {
      const mockReq = { query: { monthFrom: '2026-03', monthTo: '2026-02' } } as any
      mockGetV2StatsBetweenDateRange.mockResolvedValue(v2stats)

      await renderV2stats(mockReq, mockRes, mockNext)

      // Only the full default range is fetched, to list the regions
      expect(mockGetV2StatsBetweenDateRange).toHaveBeenCalledTimes(1)
      expect(mockGetV2StatsBetweenDateRange).toHaveBeenCalledWith('2025-08', expect.any(String))

      expect(mockRes.render).toHaveBeenCalledWith(
        'pages/v2statistics/dashboard',
        expect.objectContaining({
          hideFeedbackLink: true,
          fromMonthOptions: expect.any(Array),
          toMonthOptions: expect.any(Array),
          errors: {
            monthRange: "The 'From' month must be before the 'To' month",
          },
        }),
      )

      const renderArg = (mockRes.render as jest.Mock).mock.calls[0][1]
      expect(renderArg.fromMonthOptions).toEqual(
        expect.arrayContaining([expect.objectContaining({ value: '2026-02', text: 'February 2026' })]),
      )

      expect(mockNext).not.toHaveBeenCalled()
    })

    it('preserves missing feedback maps, e.g. for periods before the new questions existed', async () => {
      const mockReq = { query: { monthFrom: '2025-08', monthTo: '2025-09' } } as any
      const historicTotal = { ...v2stats.total }
      delete historicTotal.helpsFeelSupportedCounts
      delete historicTotal.helpsFeelSupportedPct
      delete historicTotal.lessContactNeededCounts
      delete historicTotal.lessContactNeededPct
      mockGetV2StatsBetweenDateRange.mockResolvedValue({ ...v2stats, total: historicTotal })

      await renderV2stats(mockReq, mockRes, mockNext)

      const props = (mockRes.render as jest.Mock).mock.calls[0][1]
      expect(props.feedbackStats).toEqual(
        expect.objectContaining({
          gettingSupportCounts: v2stats.total.gettingSupportCounts,
          gettingSupportPct: v2stats.total.gettingSupportPct,
          helpsFeelSupportedCounts: undefined,
          helpsFeelSupportedPct: undefined,
          lessContactNeededCounts: undefined,
          lessContactNeededPct: undefined,
        }),
      )
      expect(mockNext).not.toHaveBeenCalled()
    })

    it('keeps the selected months and region when the dates are invalid', async () => {
      const mockReq = { query: { monthFrom: '2025-12', monthTo: '2025-10', region: 'FAKEPROVIDER' } } as any
      mockGetV2StatsBetweenDateRange.mockResolvedValue(v2stats)

      await renderV2stats(mockReq, mockRes, mockNext)

      const props = (mockRes.render as jest.Mock).mock.calls[0][1]
      expect(props.errors.monthRange).toBe("The 'From' month must be before the 'To' month")
      expect(props.stats).toBeUndefined()
      expect(props.fromMonthOptions.find((option: { selected: boolean }) => option.selected)?.value).toBe('2025-12')
      expect(props.toMonthOptions.find((option: { selected: boolean }) => option.selected)?.value).toBe('2025-10')
      expect(props.regionOptions).toEqual(
        expect.arrayContaining([
          { value: '', text: 'All regions', selected: false },
          { value: 'FAKEPROVIDER', text: 'Fakeville', selected: true },
        ]),
      )
    })

    it('still shows the date error, with all regions, if the regions cannot be loaded', async () => {
      const mockReq = { query: { monthFrom: '2026-03', monthTo: '2026-02', region: 'FAKEPROVIDER' } } as any
      mockGetV2StatsBetweenDateRange.mockRejectedValue(new Error('Boom'))

      await renderV2stats(mockReq, mockRes, mockNext)

      const props = (mockRes.render as jest.Mock).mock.calls[0][1]
      expect(props.errors.monthRange).toBeDefined()
      expect(props.regionOptions).toEqual([{ value: '', text: 'All regions', selected: true }])
      expect(mockNext).not.toHaveBeenCalled()
    })

    it('lists regions from the provider stats, with all regions selected by default', async () => {
      const mockReq = { query: {} } as any
      mockGetV2StatsBetweenDateRange.mockResolvedValue(v2stats)

      await renderV2stats(mockReq, mockRes, mockNext)

      const props = (mockRes.render as jest.Mock).mock.calls[0][1]
      expect(props.regionOptions).toEqual([
        { value: '', text: 'All regions', selected: true },
        { value: 'FAKEPROVIDER', text: 'Fakeville', selected: false },
        { value: 'ALLUAT', text: 'Unallocated', selected: false },
      ])
      expect(props.region).toBeUndefined()
      expect(props.filtersApplied).toBe(false)
      expect(props.feedbackAvailable).toBe(true)
    })

    it('shows stats for the selected region and hides feedback, which is only reported nationally', async () => {
      const mockReq = { query: { monthFrom: '2025-08', monthTo: '2026-02', region: 'FAKEPROVIDER' } } as any
      mockGetV2StatsBetweenDateRange.mockResolvedValue(v2stats)

      await renderV2stats(mockReq, mockRes, mockNext)

      expect(mockGetV2StatsBetweenDateRange).toHaveBeenCalledWith('2025-08', '2026-03')

      const props = (mockRes.render as jest.Mock).mock.calls[0][1]
      expect(props.stats).toEqual(v2stats.providers[1])
      expect(props.region).toBe('FAKEPROVIDER')
      expect(props.filtersApplied).toBe(true)
      expect(props.feedbackAvailable).toBe(false)
      expect(props.feedbackStats.feedbackTotal).toBeUndefined()
      const providerUpdatedAt = new Date(v2stats.providers[1].updatedAt as string)
      expect(props.date).toBe(providerUpdatedAt.toLocaleDateString('en-GB'))
      expect(props.time).toBe(providerUpdatedAt.toLocaleTimeString())
      expect(props.regionOptions).toEqual(
        expect.arrayContaining([
          { value: '', text: 'All regions', selected: false },
          { value: 'FAKEPROVIDER', text: 'Fakeville', selected: true },
        ]),
      )
    })

    it('keeps the selected region when it has no data for the filtered dates', async () => {
      const mockReq = { query: { monthFrom: '2025-12', monthTo: '2025-12', region: 'FAKEPROVIDER' } } as any
      mockGetV2StatsBetweenDateRange
        .mockResolvedValueOnce({ ...v2stats, providers: [v2stats.providers[0]] })
        .mockResolvedValueOnce(v2stats)

      await renderV2stats(mockReq, mockRes, mockNext)

      expect(mockGetV2StatsBetweenDateRange).toHaveBeenNthCalledWith(1, '2025-12', '2026-01')
      expect(mockGetV2StatsBetweenDateRange).toHaveBeenNthCalledWith(2, '2025-08', '2026-03')
      const props = (mockRes.render as jest.Mock).mock.calls[0][1]
      expect(props.regionOptions).toContainEqual({ value: 'FAKEPROVIDER', text: 'Fakeville', selected: true })
      expect(props.regionOptions).toContainEqual({ value: '', text: 'All regions', selected: false })
      expect(props.stats).toBeUndefined()
      expect(props.noRegionData).toBe(true)
      expect(props.feedbackAvailable).toBe(false)
    })

    it('does not look up the default date range when no region is selected', async () => {
      const mockReq = { query: { monthFrom: '2025-12', monthTo: '2025-12' } } as any
      mockGetV2StatsBetweenDateRange.mockResolvedValue(v2stats)

      await renderV2stats(mockReq, mockRes, mockNext)

      expect(mockGetV2StatsBetweenDateRange).toHaveBeenCalledTimes(1)
    })

    it('does not look up the default date range when the selected region is in the filtered response', async () => {
      const mockReq = { query: { monthFrom: '2025-12', monthTo: '2025-12', region: 'FAKEPROVIDER' } } as any
      mockGetV2StatsBetweenDateRange.mockResolvedValue(v2stats)

      await renderV2stats(mockReq, mockRes, mockNext)

      expect(mockGetV2StatsBetweenDateRange).toHaveBeenCalledTimes(1)
    })

    it('keeps the selected region and shows an unavailable state when the default date range lookup fails', async () => {
      const mockReq = { query: { monthFrom: '2025-12', monthTo: '2025-12', region: 'FAKEPROVIDER' } } as any
      mockGetV2StatsBetweenDateRange
        .mockResolvedValueOnce({ ...v2stats, providers: [] })
        .mockRejectedValueOnce(new Error('timeout'))

      await renderV2stats(mockReq, mockRes, mockNext)

      expect(mockNext).not.toHaveBeenCalled()
      const props = (mockRes.render as jest.Mock).mock.calls[0][1]
      expect(props.region).toBe('FAKEPROVIDER')
      expect(props.regionUnavailable).toBe(true)
      expect(props.noRegionData).toBe(false)
      expect(props.stats).toBeUndefined()
      expect(props.regionOptions).toContainEqual({ value: 'FAKEPROVIDER', text: 'FAKEPROVIDER', selected: true })
    })

    it.each([['UNKNOWN'], [''], ['<script>']])('falls back to all regions when region is %p', async region => {
      const mockReq = { query: { region } } as any
      mockGetV2StatsBetweenDateRange.mockResolvedValue(v2stats)

      await renderV2stats(mockReq, mockRes, mockNext)

      const props = (mockRes.render as jest.Mock).mock.calls[0][1]
      expect(props.stats).toEqual(v2stats.total)
      expect(props.region).toBeUndefined()
      expect(props.feedbackAvailable).toBe(true)
      expect(mockNext).not.toHaveBeenCalled()
    })

    it('calls next with error when service throws', async () => {
      const mockReq = { query: { monthFrom: '2025-08', monthTo: '2026-02' } } as any
      const error = new Error('Boom')

      mockGetV2StatsBetweenDateRange.mockRejectedValue(error)

      await renderV2stats(mockReq, mockRes, mockNext)

      expect(mockNext).toHaveBeenCalledWith(error)
      expect(mockRes.render).not.toHaveBeenCalled()
    })
  })
})
