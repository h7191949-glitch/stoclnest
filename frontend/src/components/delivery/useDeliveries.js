import { useCallback, useEffect, useState } from "react";
import API from "../../api/axios";

function useDeliveries() {
  const [deliveries, setDeliveries] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const refresh = useCallback(async () => {
    const { data } = await API.get("/delivery/mine");
    setDeliveries(data.deliveries || []);
  }, []);

  useEffect(() => {
    let active = true;
    const controller = new AbortController();
    API.get("/delivery/mine", { signal: controller.signal })
      .then(({ data }) => {
        if (active) setDeliveries(data.deliveries || []);
      })
      .catch((requestError) => {
        if (active) setError(requestError.response?.data?.message || "Could not load assigned deliveries.");
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
      controller.abort();
    };
  }, []);

  return { deliveries, loading, error, refresh };
}

export default useDeliveries;
