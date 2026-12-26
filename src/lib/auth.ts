import { useEffect, useState } from "react";
import { supabase } from "./supabase";

export function useSession(): { loading: boolean; hasSession: boolean } {
  const [state, setState] = useState({ loading: true, hasSession: false });

  useEffect(() => {
    let active = true;

    supabase.auth
      .getSession()
      .then(({ data }) => {
        if (active) {
          setState({ loading: false, hasSession: Boolean(data.session) });
        }
      })
      .catch(() => {
        if (active) {
          setState({ loading: false, hasSession: false });
        }
      });

    const { data: subscription } = supabase.auth.onAuthStateChange(
      (_event, session) => {
        setState({ loading: false, hasSession: Boolean(session) });
      },
    );

    return () => {
      active = false;
      subscription.subscription.unsubscribe();
    };
  }, []);

  return state;
}
