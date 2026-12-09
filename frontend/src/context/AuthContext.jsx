import { useCallback, useEffect, useMemo, useState } from "react";
import API from "../api/axios";
import { AuthContext, clearSession, saveSession, TOKEN_KEY } from "./authSession";

function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(
    () => Boolean(localStorage.getItem(TOKEN_KEY) || localStorage.getItem("token"))
  );
  const [error, setError] = useState("");

  useEffect(() => {
    const token = localStorage.getItem(TOKEN_KEY) || localStorage.getItem("token");
    if (!token) return undefined;

    let active = true;
    API.get("/auth/me")
      .then(({ data }) => {
        if (active) {
          setUser(saveSession(token, data.user));
          setError("");
        }
      })
      .catch((requestError) => {
        if (!active) return;
        clearSession();
        setUser(null);
        setError(
          requestError.response?.status === 401
            ? ""
            : requestError.response?.data?.message || "Unable to verify your session."
        );
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, []);

  const signIn = useCallback(async (credentials) => {
    setError("");
    const { data } = await API.post("/auth/login", credentials);
    const nextUser = saveSession(data.token, data.user);
    setUser(nextUser);
    return nextUser;
  }, []);

  const signUp = useCallback(async (details) => {
    setError("");
    const { data } = await API.post("/auth/signup", details);
    const nextUser = saveSession(data.token, data.user);
    setUser(nextUser);
    return nextUser;
  }, []);

  const updateProfile = useCallback(async (details) => {
    const { data } = await API.patch("/auth/profile", details);
    const token = localStorage.getItem(TOKEN_KEY);
    const nextUser = saveSession(token, data.user);
    setUser(nextUser);
    return nextUser;
  }, []);

  const signOut = useCallback(() => {
    clearSession();
    setUser(null);
    setError("");
  }, []);

  const value = useMemo(
    () => ({ user, loading, error, signIn, signUp, signOut, updateProfile }),
    [user, loading, error, signIn, signUp, signOut, updateProfile]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export default AuthProvider;
