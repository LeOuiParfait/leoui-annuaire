import { AdminVerificationRepository } from './repositories/admin-verification.repository';
import { CloudinaryPrivateFileStore } from './repositories/cloudinary-private.file-store';
import { EmailVerificationNotifier } from './repositories/email-verification.notifier';
import { VendorVerificationService } from './services/vendor-verification.service';

let service: VendorVerificationService | null = null;
export function getVendorVerificationService(): VendorVerificationService {
  return (service ??= new VendorVerificationService({
    repo: new AdminVerificationRepository(),
    notifier: new EmailVerificationNotifier(),
    files: new CloudinaryPrivateFileStore(),
  }));
}
