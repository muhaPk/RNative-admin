import { useState, useCallback } from "react";
import { useAxios } from "./useAxiosWeb";
import { LoadDataParams, TGenericGet } from "../shared/types/request";

export const useGenericGetWeb = (): TGenericGet => {
  const [loading, setLoading] = useState(false);
  const [refreshing, setRefreshing] = useState(false);

  const [error, setError] = useState<string | null>(null);
  const [resData, setResData] = useState<any>();
  const { get } = useAxios();

  const loadData = useCallback(async (options: LoadDataParams) => {
    const {
      api,
      isExternal,
      params,
      method,
      isRefreshing,
      headers,
      dataCallback,
      loader,
    } = options;

    if (!isRefreshing) {
      setResData(null);
    }

    await get({
      api,
      params,
      isExternal,
      loader: isRefreshing ? setRefreshing : loader ? loader : setLoading,
      errorHandler: (err: unknown) =>
        setError(
          typeof err === 'string'
            ? err
            : (err as { message?: string })?.message || 'Failed to load data',
        ),
      successHandler: (res: any) => {
        if (dataCallback) {
          dataCallback(res);
        } else {
          setResData(res);
        }
      },
      methodName: method,
      headers,
    });
  }, [get]);

  return { loading, refreshing, error, data: resData, loadData };
};
