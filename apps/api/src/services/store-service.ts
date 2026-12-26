import type { ApiSources } from '@scorns/shared/api';
import type { StoreRepository } from '../repositories/store-repository';
import { AppError } from '../utils/errors';

export function createStoreService(repository: StoreRepository): NonNullable<ApiSources['store']> {
  const branch = async (preferred?: string | null) => {
    const id = preferred ?? (await repository.defaultBranchId());
    if (!id) throw new AppError('NOT_FOUND', 404, 'No store is set up');
    return id;
  };
  return {
    read: async () => repository.read(await branch()),
    async save(actor, input) {
      const branchId = await branch(actor.branchId);
      await repository.save(branchId, input, actor.id);
      return repository.read(branchId);
    },
  };
}
