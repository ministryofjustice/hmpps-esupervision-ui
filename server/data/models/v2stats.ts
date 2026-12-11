export type HowEasy = 'veryEasy' | 'easy' | 'neitherEasyOrDifficult' | 'difficult' | 'veryDifficult' | 'notAnswered'

export type YesNo = 'yes' | 'no' | 'notAnswered'

export type GettingSupport = YesNo

export type Improvement =
  | 'findingOutAboutCheckIns'
  | 'beingSignedUpToCheckIns'
  | 'textOrEmailNotifications'
  | 'checkInQuestions'
  | 'takingAVideo'
  | 'gettingHelp'
  | 'whatHappenedAfterAskingForSupport'
  | 'whatHappenedAfterAskingForContact'
  | 'somethingElse'
  | 'nothingNeedsImproving'
  | 'notAnswered'

export type RiskManagementHelp = YesNo | 'dataMissing'

export type DeviceType = 'smartphone' | 'tablet' | 'desktopOrLaptop' | 'dataMissing'

export interface V2Stats {
  signedUp: number
  activeUsers: number
  inactiveUsers: number
  completedCheckins: number
  notCompletedOnTime: number
  avgHoursToComplete: number
  avgCompletedCheckinsPerPerson: number
  pctSignedUpOfTotal?: number
  pctActiveUsers: number
  pctInactiveUsers: number
  pctCompletedCheckins: number
  pctExpiredCheckins: number
  avgHoursToRegister?: number | null
  avgHoursFromSubmissionToReview?: number | null
  avgHoursToReview?: number | null
  completedOnDay1?: number
  completedOnDay2?: number
  completedOnDay3?: number
  pctCompletedOnDay1?: number
  pctCompletedOnDay2?: number
  pctCompletedOnDay3?: number
  deviceCounts?: Partial<Record<DeviceType, number>>
  devicePct?: Partial<Record<DeviceType, number>>
  checkinsCancelledByPractitioner?: number
  peopleAutomaticallyStopped?: number
  peopleStoppedByPractitioner?: number
  peopleRestartedByPractitioner?: number
  peopleOnRecurringCheckins?: number
  peopleOnAdHocCheckins?: number
  pctPeopleAutomaticallyStopped?: number
  pctPeopleStoppedByPractitioner?: number
  pctPeopleRestartedByPractitioner?: number
  pctPeopleOnRecurringCheckins?: number
  pctPeopleOnAdHocCheckins?: number
  riskManagementHelpCounts?: Partial<Record<RiskManagementHelp, number>>
  riskManagementHelpPct?: Partial<Record<RiskManagementHelp, number>>
  checkinsNeedingAttention?: number
  pctCheckinsNeedingAttention?: number
  avgItemsNeedingAttentionPerCheckin?: number
  idCheckFailed?: number
  pctIdCheckFailed?: number
  livenessCheckFailed?: number
  pctLivenessCheckFailed?: number
  photoReviewMismatch?: number
  pctPhotoReviewMismatch?: number
  concerningImage?: number
  pctConcerningImage?: number
  unexpectedPerson?: number
  pctUnexpectedPerson?: number
  scheduledWeekly?: number
  pctScheduledWeekly?: number
  scheduledEvery2Weeks?: number
  pctScheduledEvery2Weeks?: number
  scheduledEvery4Weeks?: number
  pctScheduledEvery4Weeks?: number
  scheduledEvery8Weeks?: number
  pctScheduledEvery8Weeks?: number
  linksSent?: number
  linksDelivered?: number
  pctLinksDelivered?: number
  linksFailedPermanently?: number
  pctLinksFailedPermanently?: number
  linksFailedTemporarily?: number
  pctLinksFailedTemporarily?: number
  linksSending?: number
  pctLinksSending?: number
  withAdditionalQuestions?: number
  pctWithAdditionalQuestions?: number
  withoutAdditionalQuestions?: number
  pctWithoutAdditionalQuestions?: number
  withOneAdditionalQuestion?: number
  pctWithOneAdditionalQuestion?: number
  withTwoAdditionalQuestions?: number
  pctWithTwoAdditionalQuestions?: number
  withThreeAdditionalQuestions?: number
  pctWithThreeAdditionalQuestions?: number
  onlyWriteYourOwnQuestions?: number
  pctOnlyWriteYourOwnQuestions?: number
  writeYourOwnAndFillInTheBlankQuestions?: number
  pctWriteYourOwnAndFillInTheBlankQuestions?: number
  onlyFillInTheBlankQuestions?: number
  pctOnlyFillInTheBlankQuestions?: number
  updatedAt: string
}

export interface V2FeedbackStats {
  feedbackTotal?: number
  howEasyCounts: Partial<Record<HowEasy, number>>
  howEasyPct: Partial<Record<HowEasy, number>>
  gettingSupportCounts: Partial<Record<GettingSupport, number>>
  gettingSupportPct: Partial<Record<GettingSupport, number>>
  helpsFeelSupportedCounts: Partial<Record<YesNo, number>>
  helpsFeelSupportedPct: Partial<Record<YesNo, number>>
  lessContactNeededCounts: Partial<Record<YesNo, number>>
  lessContactNeededPct: Partial<Record<YesNo, number>>
  improvementsCounts: Partial<Record<Improvement, number>>
  improvementsPct: Partial<Record<Improvement, number>>
}

export interface ProviderInfo {
  providerCode: string
  providerDescription: string
  pctSignedUpOfTotal: number
}

// Feedback maps may be absent, e.g. for periods before a question was introduced
export type V2StatsWithFeedback = V2Stats & Partial<V2FeedbackStats>

export type V2ProviderStats = V2Stats & ProviderInfo

export interface V2StatsResponse {
  total: V2StatsWithFeedback
  providers: V2ProviderStats[]
}

type Month = '01' | '02' | '03' | '04' | '05' | '06' | '07' | '08' | '09' | '10' | '11' | '12'

type Year = `${number}${number}${number}${number}`

export type YearMonth = `${Year}-${Month}`
