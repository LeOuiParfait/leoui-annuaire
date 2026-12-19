import { AdminReviewModerationRepository } from './repositories/admin-review-moderation.repository';
import { EmailReviewModerationNotifier } from './repositories/email-review-moderation.notifier';
import { ReviewModerationService } from './services/review-moderation.service';

let service: ReviewModerationService | null = null;
export function getReviewModerationService(): ReviewModerationService {
  return (service ??= new ReviewModerationService({ repo: new AdminReviewModerationRepository(), notifier: new EmailReviewModerationNotifier() }));
}
