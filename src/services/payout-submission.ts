import { storage } from "@/lib/storage";
import { createOperationId } from "@/utils/operation-id";
import { financeApi, sameFinanceScope } from "@/api/endpoints/finance";
import { createPayoutSubmissionService } from "./payout-submission-core";
export type { Submission } from "./payout-submission-core";
export const { readSubmission, prepareSubmission, submitSavedPayout } =
  createPayoutSubmissionService({
    storage,
    createKey: createOperationId,
    sameScope: sameFinanceScope,
    submit: financeApi.submit,
    detail: financeApi.detail,
  });
