import axios from "axios";
import { useCallback, useEffect, useState } from "react";
import { ListOption, readOwnListOptions } from "../domain/lists/selection";

/** Shared list picker data. Never retain another account's lists after logout/switch. */
export function useOwnLists(userId: number | undefined) {
  const [revision, setRevision] = useState(0);
  const [state, setState] = useState<{ userId: number; lists: ListOption[] }>();
  const refetch = useCallback(() => setRevision(value => value + 1), []);
  useEffect(() => {
    if (!userId || !Number.isSafeInteger(userId) || userId < 1) {
      setState(undefined);
      return;
    }
    const controller = new AbortController();
    void axios.get<unknown>(`${import.meta.env.REACT_APP_API_URL}/lists/getByUserId/${userId}?paginate=false`,
      { signal: controller.signal, timeout: 10000 })
      .then(({data}) => {
        if (!controller.signal.aborted) setState({ userId, lists: readOwnListOptions(data) });
      })
      .catch(() => { if (!controller.signal.aborted) setState({userId,lists:[]}); });
    return () => controller.abort();
  }, [userId, revision]);
  return { lists: state?.userId === userId ? state?.lists ?? [] : [], refetch };
}
