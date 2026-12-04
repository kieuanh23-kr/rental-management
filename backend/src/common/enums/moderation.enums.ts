
export enum ModerationSubmissionType {
  NEW = 'NEW',
  EDITED = 'EDITED',
  REJECTED_REVIEW = 'REJECTED_REVIEW',
  RESTRICTED_REVIEW = 'RESTRICTED_REVIEW',
}

export enum ModerationAction {
  SUBMIT = 'SUBMIT',
  RESUBMIT = 'RESUBMIT',
  APPROVE = 'APPROVE',
  REJECT = 'REJECT',
  RESTRICT = 'RESTRICT',
}

export enum RestrictionSource {
  DIRECT = 'DIRECT',
  REPORT = 'REPORT',
}
