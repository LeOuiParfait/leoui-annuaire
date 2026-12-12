import { AdminArticlesRepository } from './repositories/admin-articles.repository';
import { ArticlesAdminService } from './services/articles-admin.service';

let service: ArticlesAdminService | null = null;
export function getArticlesAdminService(): ArticlesAdminService {
  return (service ??= new ArticlesAdminService({ repo: new AdminArticlesRepository() }));
}
