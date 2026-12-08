import { RequestHandler, Response, Request } from 'express'
import { z } from 'zod'
import { services } from '../services'
import {
  V2FeedbackStats,
  V2ProviderStats,
  V2StatsResponse,
  V2StatsWithFeedback,
  YearMonth,
} from '../data/models/v2stats'
import { buildMonthOptions, toMonthValue } from '../utils/statsDateFiltering'
import { advanceMonths } from '../utils/utils'
import logger from '../../logger'

const START_DEFAULT: YearMonth = '2025-08'

const getFeedbackStats = (v2Stats: V2StatsWithFeedback): Partial<V2FeedbackStats> => {
  const {
    feedbackTotal,
    howEasyCounts,
    howEasyPct,
    gettingSupportCounts,
    gettingSupportPct,
    helpsFeelSupportedCounts,
    helpsFeelSupportedPct,
    lessContactNeededCounts,
    lessContactNeededPct,
    improvementsCounts,
    improvementsPct,
  } = v2Stats

  return {
    feedbackTotal,
    howEasyCounts,
    howEasyPct,
    gettingSupportCounts,
    gettingSupportPct,
    helpsFeelSupportedCounts,
    helpsFeelSupportedPct,
    lessContactNeededCounts,
    lessContactNeededPct,
    improvementsCounts,
    improvementsPct,
  }
}

const buildRegionOptions = (providers: V2ProviderStats[], selectedRegion?: string) => [
  { value: '', text: 'All regions', selected: !selectedRegion },
  ...providers
    .map(({ providerCode, providerDescription }) => ({
      value: providerCode,
      text: providerDescription || providerCode,
      selected: providerCode === selectedRegion,
    }))
    .sort((a, b) => a.text.localeCompare(b.text)),
]

const getV2Stats = (monthFrom: YearMonth, monthTo: YearMonth) => {
  const { esupervisionService } = services()
  return esupervisionService.getV2StatsBetweenDateRange(monthFrom, advanceMonths(monthTo, 1))
}

const buildCommonViewModel = (monthFrom: YearMonth, monthTo: YearMonth, updatedAt: Date | string | number) => {
  const { date, time } = formatUpdatedAt(updatedAt)

  return {
    date,
    time,
    hideFeedbackLink: true,
    fromMonthOptions: buildMonthOptions(monthFrom),
    toMonthOptions: buildMonthOptions(monthTo),
    monthFrom,
    monthTo,
  }
}

const yearMonthSchema: z.ZodType<YearMonth> = z
  .string()
  .regex(/^\d{4}-(0[1-9]|1[0-2])$/)
  .transform(val => val as YearMonth)

const asOptionalQueryString = (value: unknown): string | undefined => {
  if (Array.isArray(value)) {
    return typeof value[0] === 'string' ? value[0].trim() : undefined
  }
  return typeof value === 'string' ? value.trim() : undefined
}

const regionCodePattern = /^[A-Za-z0-9]{1,20}$/

const monthRangeFromQuerySchema = (endDefault: YearMonth) => {
  return z
    .strictObject({
      monthFrom: z.preprocess(asOptionalQueryString, yearMonthSchema.optional()),
      monthTo: z.preprocess(asOptionalQueryString, yearMonthSchema.optional()),
      // An unknown or malformed region shouldn't block the page, so fall back to all regions
      region: z.preprocess(
        value => asOptionalQueryString(value) || undefined,
        z.string().regex(regionCodePattern).optional().catch(undefined),
      ),
    })
    .transform(data => ({
      monthFrom: (data.monthFrom ?? START_DEFAULT) as YearMonth,
      monthTo: (data.monthTo ?? endDefault) as YearMonth,
      region: data.region,
    }))
    .refine(data => data.monthFrom <= data.monthTo, {
      path: ['monthRange'],
      message: "The 'From' month must be before the 'To' month",
    })
}

// Keep the region the user picked when the dates are invalid, so they only need to fix the dates
const getRegionOptionsForError = async (req: Request, endDefault: YearMonth) => {
  const requestedRegion = asOptionalQueryString(req.query.region)
  try {
    const { providers } = await getV2Stats(START_DEFAULT, endDefault)
    return buildRegionOptions(providers, requestedRegion)
  } catch {
    return buildRegionOptions([])
  }
}

const getMonthRangeFromQuery = async (
  req: Request,
  res: Response,
): Promise<{ monthFrom: YearMonth; monthTo: YearMonth; region?: string } | null> => {
  const endDefault = toMonthValue(new Date()) // current month
  const parsed = monthRangeFromQuerySchema(endDefault).safeParse(req.query)

  if (parsed.success) {
    return parsed.data
  }

  res.render('pages/v2statistics/dashboard', {
    ...formatUpdatedAt(new Date()),
    hideFeedbackLink: true,
    // Keep the months the user picked, so they can see what to fix
    fromMonthOptions: buildMonthOptions(asOptionalQueryString(req.query.monthFrom) ?? START_DEFAULT),
    toMonthOptions: buildMonthOptions(asOptionalQueryString(req.query.monthTo) ?? endDefault),
    regionOptions: await getRegionOptionsForError(req, endDefault),
    filtersApplied: true,
    errors: {
      monthRange: parsed.error.issues[0]?.message ?? "The 'From' month must be before the 'To' month",
    },
  })

  return null
}

const formatUpdatedAt = (updatedAt: string | number | Date) => {
  const d = new Date(updatedAt)
  return {
    date: d.toLocaleDateString('en-GB'),
    time: d.toLocaleTimeString(),
  }
}

const renderV2stats: RequestHandler = async (req, res, next) => {
  try {
    const monthRange = await getMonthRangeFromQuery(req, res)
    if (!monthRange) {
      return
    }

    const { monthFrom, monthTo } = monthRange

    const response: V2StatsResponse = await getV2Stats(monthFrom, monthTo)
    const { total, providers } = response

    const selectedProvider = providers.find(provider => provider.providerCode === monthRange.region)
    const endDefault = toMonthValue(new Date())
    const availableRegions = new Map(providers.map(provider => [provider.providerCode, provider]))
    let regionLookupFailed = false
    // Only needed to keep a region that has no data for the filtered dates selectable. If the lookup fails
    // the dashboard still renders, keeping the chosen region and saying its data couldn't be loaded.
    if (monthRange.region && !selectedProvider && (monthFrom !== START_DEFAULT || monthTo !== endDefault)) {
      try {
        const { providers: defaultProviders } = await getV2Stats(START_DEFAULT, endDefault)
        defaultProviders.forEach(provider => availableRegions.set(provider.providerCode, provider))
      } catch (error) {
        regionLookupFailed = true
        logger.warn(`Unable to look up regions for the default date range: ${(error as Error).message}`)
      }
    }
    if (regionLookupFailed && monthRange.region) {
      availableRegions.set(monthRange.region, {
        providerCode: monthRange.region,
        providerDescription: monthRange.region,
      } as V2ProviderStats)
    }
    const region = monthRange.region && availableRegions.get(monthRange.region)?.providerCode

    // Feedback is only reported nationally, so it can't be broken down by region yet
    res.render('pages/v2statistics/dashboard', {
      ...buildCommonViewModel(monthFrom, monthTo, (selectedProvider ?? total).updatedAt),
      region,
      regionOptions: buildRegionOptions([...availableRegions.values()], region),
      noRegionData: Boolean(region && !selectedProvider && !regionLookupFailed),
      regionUnavailable: regionLookupFailed,
      filtersApplied: Object.keys(req.query).length > 0,
      feedbackStats: region ? {} : getFeedbackStats(total),
      feedbackAvailable: !region,
      stats: region ? selectedProvider : total,
    })
  } catch (error) {
    next(error)
  }
}

export default renderV2stats
