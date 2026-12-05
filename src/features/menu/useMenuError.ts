import { useCallback } from 'react';
import { apiErrorCode } from '../../api/client';
import { useAuth } from '../../hooks/useAuth';
import { describeMenuError } from './presentation';

export function useMenuError() {
  const { endSession } = useAuth();
  return useCallback(
    (error: unknown) => {
      const code = apiErrorCode(error);
      const message = describeMenuError(error);
      if (
        code === 'UNAUTHORIZED' ||
        code === 'ACCOUNT_LOCKED' ||
        code === 'FORBIDDEN'
      )
        endSession(message);
      return message;
    },
    [endSession],
  );
}
